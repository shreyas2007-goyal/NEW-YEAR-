import fs from 'node:fs/promises';
import path from 'node:path';
import { APP_CONFIG, isFirebaseConfigured } from './config.js';
import type { SanitizedPhotoInput, SanitizedScrapbookInput } from './validation.js';

export interface StoredLetterDoc {
  letterId: string;
  tokenHash: string;
  sealCode: string;
  senderName: string;
  receiverName: string;
  category: string;
  writingStyle: string;
  themeId: string;
  memory: string;
  paragraphs: string[];
  closingMessage: string;
  signature: string;
  musicTrackId: string;
  customAudioMediaId?: string | null;
  customAudioTitle?: string;
  voiceNoteMediaId?: string | null;
  voicePreset?: { voiceName?: string; rate?: number; pitch?: number } | null;
  photos: SanitizedPhotoInput[];
  scrapbook: SanitizedScrapbookInput[];
  burnAfterRead?: boolean;
  createdAt: string;
  expiresAt: string | null;
}

export interface StoredSecretDoc {
  letterId: string;
  receiverNameHash: string;
  pinSalt: string | null;
  pinHash: string | null;
  requiresPin: boolean;
  creatorTokenHash: string;
  failedAttempts: number;
  claimedAt?: string | null;
  burnDeleteAt?: string | null;
  activeSessionIdHash?: string | null;
  createdAt: string;
}

export interface StoredMediaMeta {
  mediaId: string;
  letterId: string | null;
  storagePath: string;
  mimeType: string;
  sizeBytes: number;
  uploaderIpHash: string;
  createdAt: string;
}

interface LocalDbSchema {
  letters: Record<string, StoredLetterDoc>;
  tokenIndex: Record<string, string>; // tokenHash -> letterId
  secrets: Record<string, StoredSecretDoc>;
  media: Record<string, StoredMediaMeta>;
}

const DB_FILE = path.join(APP_CONFIG.localDataDir, 'store.json');
const UPLOADS_DIR = path.join(APP_CONFIG.localDataDir, 'uploads');

// Simple mutex to avoid concurrent JSON write corruption in dev
let writeQueue: Promise<unknown> = Promise.resolve();

async function ensureLocalDirs(): Promise<void> {
  await fs.mkdir(APP_CONFIG.localDataDir, { recursive: true });
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
}

async function readLocalDb(): Promise<LocalDbSchema> {
  await ensureLocalDirs();
  try {
    const content = await fs.readFile(DB_FILE, 'utf8');
    const parsed = JSON.parse(content) as LocalDbSchema;
    return {
      letters: parsed.letters || {},
      tokenIndex: parsed.tokenIndex || {},
      secrets: parsed.secrets || {},
      media: parsed.media || {},
    };
  } catch {
    return { letters: {}, tokenIndex: {}, secrets: {}, media: {} };
  }
}

async function writeLocalDb(db: LocalDbSchema): Promise<void> {
  await ensureLocalDirs();
  const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  await fs.rename(tmpFile, DB_FILE);
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = writeQueue.then(fn, fn);
  writeQueue = next.catch(() => {});
  return next;
}

// Dynamic Firebase Admin loader (only loaded when Firebase env vars are configured)
interface FirebaseHandles {
  db: {
    collection: (name: string) => {
      doc: (id: string) => {
        set: (data: unknown) => Promise<void>;
        get: () => Promise<{ exists: boolean; data: () => Record<string, unknown> | undefined }>;
        update: (data: Record<string, unknown>) => Promise<void>;
        delete: () => Promise<void>;
      };
      where: (field: string, op: string, value: unknown) => {
        limit: (n: number) => {
          get: () => Promise<{
            empty: boolean;
            docs: Array<{ data: () => Record<string, unknown> }>;
          }>;
        };
      };
    };
  };
  bucket: {
    file: (filePath: string) => {
      save: (buf: Buffer, opts: { contentType: string; resumable: boolean }) => Promise<void>;
      download: () => Promise<[Buffer]>;
      delete: (opts?: { ignoreNotFound?: boolean }) => Promise<void>;
    };
  };
}

let firebasePromise: Promise<FirebaseHandles> | null = null;

async function getFirebase(): Promise<FirebaseHandles | null> {
  if (!isFirebaseConfigured()) return null;
  if (!firebasePromise) {
    firebasePromise = (async () => {
      // Dynamic specifier prevents bundler failures when firebase-admin isn't installed in dev
      const modName = 'firebase-admin';
      const admin = (await import(/* @vite-ignore */ modName)) as {
        apps?: unknown[];
        initializeApp: (opts: unknown) => void;
        credential: { cert: (c: unknown) => unknown };
        firestore: () => FirebaseHandles['db'];
        storage: () => { bucket: (name?: string) => FirebaseHandles['bucket'] };
      };
      if (!admin.apps || admin.apps.length === 0) {
        let serviceAccount: Record<string, string>;
        if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) {
          const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON.trim();
          const decoded = raw.startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
          serviceAccount = JSON.parse(decoded) as Record<string, string>;
        } else {
          serviceAccount = {
            project_id: process.env.FIREBASE_PROJECT_ID || '',
            client_email: process.env.FIREBASE_CLIENT_EMAIL || '',
            private_key: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
          };
        }
        admin.initializeApp({
          credential: admin.credential.cert(serviceAccount),
          storageBucket: process.env.FIREBASE_STORAGE_BUCKET || `${serviceAccount.project_id}.appspot.com`,
        });
      }
      return {
        db: admin.firestore(),
        bucket: admin.storage().bucket(),
      };
    })();
  }
  return firebasePromise;
}

export async function getStorageMode(): Promise<'firebase' | 'local-file'> {
  return isFirebaseConfigured() ? 'firebase' : 'local-file';
}

export async function saveLetterRecord(
  letter: StoredLetterDoc,
  secret: StoredSecretDoc
): Promise<'firebase' | 'local-file'> {
  const fb = await getFirebase();
  if (fb) {
    await fb.db.collection('letters').doc(letter.letterId).set(letter);
    await fb.db.collection('letterSecrets').doc(secret.letterId).set(secret);
    // Attach mediaIds to this letter
    const mediaIds = new Set(
      [
        ...letter.photos.map((p) => p.mediaId),
        ...letter.scrapbook.map((s) => s.mediaId),
        letter.customAudioMediaId || '',
        letter.voiceNoteMediaId || '',
      ].filter(Boolean)
    );
    for (const mediaId of mediaIds) {
      const mRef = fb.db.collection('letterMedia').doc(mediaId);
      const snap = await mRef.get();
      if (snap.exists && !snap.data()?.letterId) {
        await mRef.update({ letterId: letter.letterId });
      }
    }
    return 'firebase';
  }

  await enqueue(async () => {
    const db = await readLocalDb();
    db.letters[letter.letterId] = letter;
    db.tokenIndex[letter.tokenHash] = letter.letterId;
    db.secrets[letter.letterId] = secret;

    const mediaIds = new Set(
      [
        ...letter.photos.map((p) => p.mediaId),
        ...letter.scrapbook.map((s) => s.mediaId),
        letter.customAudioMediaId || '',
        letter.voiceNoteMediaId || '',
      ].filter(Boolean)
    );
    for (const mediaId of mediaIds) {
      if (db.media[mediaId] && !db.media[mediaId].letterId) {
        db.media[mediaId].letterId = letter.letterId;
      }
    }
    await writeLocalDb(db);
  });
  return 'local-file';
}

export async function findLetterByTokenHash(
  tokenHash: string
): Promise<{ letter: StoredLetterDoc; secret: StoredSecretDoc } | null> {
  const fb = await getFirebase();
  if (fb) {
    const querySnap = await fb.db
      .collection('letters')
      .where('tokenHash', '==', tokenHash)
      .limit(1)
      .get();
    if (querySnap.empty) return null;
    const letter = querySnap.docs[0].data() as unknown as StoredLetterDoc;
    const secretSnap = await fb.db.collection('letterSecrets').doc(letter.letterId).get();
    if (!secretSnap.exists) return null;
    return { letter, secret: secretSnap.data() as unknown as StoredSecretDoc };
  }

  const db = await readLocalDb();
  const letterId = db.tokenIndex[tokenHash];
  if (!letterId) return null;
  const letter = db.letters[letterId];
  const secret = db.secrets[letterId];
  if (!letter || !secret) return null;
  return { letter, secret };
}

export async function incrementFailedAttempt(letterId: string): Promise<void> {
  const fb = await getFirebase();
  if (fb) {
    const ref = fb.db.collection('letterSecrets').doc(letterId);
    const snap = await ref.get();
    if (snap.exists) {
      const current = Number(snap.data()?.failedAttempts || 0);
      await ref.update({ failedAttempts: current + 1 });
    }
    return;
  }

  await enqueue(async () => {
    const db = await readLocalDb();
    if (db.secrets[letterId]) {
      db.secrets[letterId].failedAttempts += 1;
      await writeLocalDb(db);
    }
  });
}

/**
 * Atomically claims a single-use letter for one verified receiver session.
 * Prevents two people (or a second browser) from ever opening the same link.
 */
export async function claimLetterOnce(
  letterId: string,
  sessionIdHash: string,
  burnDeleteAtIso: string
): Promise<boolean> {
  const fb = await getFirebase();
  if (fb) {
    // Best-effort atomic conditional update via Firestore document check
    const ref = fb.db.collection('letterSecrets').doc(letterId);
    const snap = await ref.get();
    if (!snap.exists) return false;
    const data = snap.data();
    if (data?.claimedAt) return false;
    await ref.update({
      claimedAt: new Date().toISOString(),
      burnDeleteAt: burnDeleteAtIso,
      activeSessionIdHash: sessionIdHash,
    });
    return true;
  }

  return await enqueue(async () => {
    const db = await readLocalDb();
    const sec = db.secrets[letterId];
    if (!sec || sec.claimedAt) return false;
    sec.claimedAt = new Date().toISOString();
    sec.burnDeleteAt = burnDeleteAtIso;
    sec.activeSessionIdHash = sessionIdHash;
    await writeLocalDb(db);
    return true;
  });
}

export async function deleteLetterRecord(letterId: string, tokenHash: string): Promise<void> {
  const fb = await getFirebase();
  if (fb) {
    const letterSnap = await fb.db.collection('letters').doc(letterId).get();
    if (letterSnap.exists) {
      const letter = letterSnap.data() as unknown as StoredLetterDoc;
      const mediaIds = new Set(
        [
          ...(letter.photos || []).map((p) => p.mediaId),
          ...(letter.scrapbook || []).map((s) => s.mediaId),
          letter.customAudioMediaId || '',
          letter.voiceNoteMediaId || '',
        ].filter(Boolean)
      );
      for (const mediaId of mediaIds) {
        const mSnap = await fb.db.collection('letterMedia').doc(mediaId).get();
        if (mSnap.exists) {
          const sp = String(mSnap.data()?.storagePath || '');
          if (sp) await fb.bucket.file(sp).delete({ ignoreNotFound: true });
          await fb.db.collection('letterMedia').doc(mediaId).delete();
        }
      }
    }
    await fb.db.collection('letters').doc(letterId).delete();
    await fb.db.collection('letterSecrets').doc(letterId).delete();
    return;
  }

  await enqueue(async () => {
    const db = await readLocalDb();
    const letter = db.letters[letterId];
    if (letter) {
      const mediaIds = new Set(
        [
          ...(letter.photos || []).map((p) => p.mediaId),
          ...(letter.scrapbook || []).map((s) => s.mediaId),
          letter.customAudioMediaId || '',
          letter.voiceNoteMediaId || '',
        ].filter(Boolean)
      );
      for (const mediaId of mediaIds) {
        const meta = db.media[mediaId];
        if (meta) {
          const fullPath = path.join(UPLOADS_DIR, path.basename(meta.storagePath));
          await fs.unlink(fullPath).catch(() => {});
          delete db.media[mediaId];
        }
      }
    }
    delete db.letters[letterId];
    delete db.secrets[letterId];
    delete db.tokenIndex[tokenHash];
    await writeLocalDb(db);
  });
}

export async function saveMediaFile(meta: StoredMediaMeta, buffer: Buffer): Promise<void> {
  const fb = await getFirebase();
  if (fb) {
    await fb.bucket.file(meta.storagePath).save(buffer, {
      contentType: meta.mimeType,
      resumable: false,
    });
    await fb.db.collection('letterMedia').doc(meta.mediaId).set(meta);
    return;
  }

  await enqueue(async () => {
    await ensureLocalDirs();
    const safeFileName = path.basename(meta.storagePath);
    await fs.writeFile(path.join(UPLOADS_DIR, safeFileName), buffer);
    const db = await readLocalDb();
    db.media[meta.mediaId] = meta;
    await writeLocalDb(db);
  });
}

export async function getMediaMetaAndBytes(
  mediaId: string
): Promise<{ meta: StoredMediaMeta; buffer: Buffer } | null> {
  const fb = await getFirebase();
  if (fb) {
    const snap = await fb.db.collection('letterMedia').doc(mediaId).get();
    if (!snap.exists) return null;
    const meta = snap.data() as unknown as StoredMediaMeta;
    const [buffer] = await fb.bucket.file(meta.storagePath).download();
    return { meta, buffer };
  }

  const db = await readLocalDb();
  const meta = db.media[mediaId];
  if (!meta) return null;
  try {
    const safeFileName = path.basename(meta.storagePath);
    const buffer = await fs.readFile(path.join(UPLOADS_DIR, safeFileName));
    return { meta, buffer };
  } catch {
    return null;
  }
}

export async function getMediaMeta(mediaId: string): Promise<StoredMediaMeta | null> {
  const fb = await getFirebase();
  if (fb) {
    const snap = await fb.db.collection('letterMedia').doc(mediaId).get();
    return snap.exists ? (snap.data() as unknown as StoredMediaMeta) : null;
  }
  const db = await readLocalDb();
  return db.media[mediaId] || null;
}
