import type { LetterData, PublishedLetterMeta } from '../types';

/**
 * Stores a verified personal letter (plus its media Blobs) privately inside the
 * RECEIVER's own browser IndexedDB so that:
 * 1. The receiver can reopen their personal link unlimited times on their device (even offline).
 * 2. Once safely persisted on the receiver's device, the server copy can be permanently deleted
 *    so nothing stays saved on the sender's device or our database.
 */

const DB_NAME = 'letter2027_received_letters';
const STORE_NAME = 'letters';
const DB_VERSION = 1;

export interface SavedReceivedLetterRecord {
  token: string;
  meta: PublishedLetterMeta;
  nameHash: string;
  pinHash: string | null;
  pinSalt: string | null;
  letter: LetterData & {
    sealCode: string;
    createdAt: string;
    expiresAt: string | null;
  };
  mediaBlobs: Record<string, Blob>;
  savedAt: string;
}

function normalizeName(name: string): string {
  return name.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
}

export async function sha256HexClient(input: string): Promise<string | null> {
  try {
    if (typeof crypto === 'undefined' || !crypto.subtle) return null;
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

function randomHex(bytes = 12): string {
  const arr = new Uint8Array(bytes);
  crypto.getRandomValues(arr);
  return Array.from(arr)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'token' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function fetchBlobSafe(url: string): Promise<Blob | null> {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        if (attempt === 0 && res.status >= 500) {
          await new Promise((r) => setTimeout(r, 300));
          continue;
        }
        return null;
      }
      const blob = await res.blob();
      if (blob && blob.size > 0) return blob;
    } catch {
      if (attempt === 0) {
        await new Promise((r) => setTimeout(r, 300));
        continue;
      }
    }
  }
  return null;
}

export async function loadReceivedLetterFromDevice(
  token: string
): Promise<SavedReceivedLetterRecord | null> {
  const db = await openDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(token);
      req.onsuccess = () => {
        const res = req.result as SavedReceivedLetterRecord | undefined;
        resolve(res && res.token === token && res.letter ? res : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function verifyLocalReceivedLetter(
  record: SavedReceivedLetterRecord,
  enteredName: string,
  enteredPin?: string
): Promise<{ ok: boolean; error?: string }> {
  const nameHash = await sha256HexClient(`name:${normalizeName(enteredName)}`);
  if (!nameHash || nameHash !== record.nameHash) {
    return {
      ok: false,
      error:
        "That name doesn't match the name sealed on this envelope. Try the exact first name (or full name) the sender knows you by.",
    };
  }
  if (record.meta.requiresPin && record.pinHash && record.pinSalt) {
    const pinCheck = await sha256HexClient(`pin:${record.pinSalt}:${(enteredPin || '').trim()}`);
    if (!pinCheck || pinCheck !== record.pinHash) {
      return {
        ok: false,
        error: 'Your name matched, though the optional PIN did not. Please double-check it.',
      };
    }
  }
  return { ok: true };
}

export function hydrateLocalLetterUrls(record: SavedReceivedLetterRecord): {
  letter: SavedReceivedLetterRecord['letter'];
  objectUrls: string[];
} {
  const objectUrls: string[] = [];
  const urlFor = (key: string, fallback = ''): string => {
    const blob = record.mediaBlobs[key];
    if (!blob) return fallback;
    const objUrl = URL.createObjectURL(blob);
    objectUrls.push(objUrl);
    return objUrl;
  };

  const photos = (record.letter.photos || []).map((p) => ({
    ...p,
    url: urlFor(`photo:${p.id}`, p.url),
  }));
  const scrapbook = (record.letter.scrapbook || []).map((s) => ({
    ...s,
    url: urlFor(`scrapbook:${s.id}`, s.url),
  }));
  const customAudioUrl = record.letter.customAudioUrl
    ? urlFor('customAudio', record.letter.customAudioUrl)
    : undefined;
  const voiceNoteUrl = record.letter.voiceNoteUrl
    ? urlFor('voiceNote', record.letter.voiceNoteUrl)
    : undefined;

  return {
    letter: {
      ...record.letter,
      photos,
      scrapbook,
      customAudioUrl,
      voiceNoteUrl,
    },
    objectUrls,
  };
}

/**
 * Downloads all private media Blobs while the server access token is still active,
 * then writes the full letter atomically into the receiver's IndexedDB.
 * Returns null if anything fails so the caller NEVER deletes the server copy early.
 */
export async function saveReceivedLetterToDevice(params: {
  token: string;
  meta: PublishedLetterMeta;
  letter: SavedReceivedLetterRecord['letter'];
  enteredName: string;
  enteredPin?: string;
}): Promise<SavedReceivedLetterRecord | null> {
  const db = await openDb();
  if (!db) return null;

  const nameHash = await sha256HexClient(`name:${normalizeName(params.enteredName)}`);
  if (!nameHash) return null;

  let pinSalt: string | null = null;
  let pinHash: string | null = null;
  if (params.meta.requiresPin && params.enteredPin) {
    pinSalt = randomHex(12);
    pinHash = await sha256HexClient(`pin:${pinSalt}:${params.enteredPin.trim()}`);
    if (!pinHash) return null;
  }

  const mediaBlobs: Record<string, Blob> = {};

  for (const p of params.letter.photos || []) {
    if (p.url && !p.url.startsWith('blob:') && !p.url.startsWith('data:')) {
      const blob = await fetchBlobSafe(p.url);
      if (!blob) return null;
      mediaBlobs[`photo:${p.id}`] = blob;
    }
  }
  for (const s of params.letter.scrapbook || []) {
    if (s.url && !s.url.startsWith('blob:') && !s.url.startsWith('data:')) {
      const blob = await fetchBlobSafe(s.url);
      if (!blob) return null;
      mediaBlobs[`scrapbook:${s.id}`] = blob;
    }
  }
  if (
    params.letter.customAudioUrl &&
    !params.letter.customAudioUrl.startsWith('blob:') &&
    !params.letter.customAudioUrl.startsWith('data:')
  ) {
    const blob = await fetchBlobSafe(params.letter.customAudioUrl);
    if (!blob) return null;
    mediaBlobs.customAudio = blob;
  }
  if (
    params.letter.voiceNoteUrl &&
    !params.letter.voiceNoteUrl.startsWith('blob:') &&
    !params.letter.voiceNoteUrl.startsWith('data:')
  ) {
    const blob = await fetchBlobSafe(params.letter.voiceNoteUrl);
    if (!blob) return null;
    mediaBlobs.voiceNote = blob;
  }

  // Strip ephemeral expiring signed server URLs before persisting locally
  const cleanLetter: SavedReceivedLetterRecord['letter'] = {
    ...params.letter,
    photos: (params.letter.photos || []).map((p) => ({
      ...p,
      url: mediaBlobs[`photo:${p.id}`] ? '' : p.url,
    })),
    scrapbook: (params.letter.scrapbook || []).map((s) => ({
      ...s,
      url: mediaBlobs[`scrapbook:${s.id}`] ? '' : s.url,
    })),
    customAudioUrl: mediaBlobs.customAudio ? 'local://customAudio' : params.letter.customAudioUrl,
    voiceNoteUrl: mediaBlobs.voiceNote ? 'local://voiceNote' : params.letter.voiceNoteUrl,
  };

  const record: SavedReceivedLetterRecord = {
    token: params.token,
    meta: {
      ...params.meta,
      burnAfterRead: false,
      expired: false,
      burned: false,
    },
    nameHash,
    pinSalt,
    pinHash,
    letter: cleanLetter,
    mediaBlobs,
    savedAt: new Date().toISOString(),
  };

  const persisted = await new Promise<boolean>((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put(record);
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => resolve(false);
      tx.onabort = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
  return persisted ? record : null;
}
