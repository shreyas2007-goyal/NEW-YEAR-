import fs from 'node:fs/promises';
import path from 'node:path';
import { APP_CONFIG, getPostgresUrl, isFirebaseConfigured, isPostgresConfigured } from './config.js';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';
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

// Lazy Neon Postgres client + one-time schema initialization
let sqlClient: NeonQueryFunction<false, false> | null = null;
let schemaReadyPromise: Promise<void> | null = null;

async function getPg(): Promise<NeonQueryFunction<false, false> | null> {
  if (!isPostgresConfigured()) return null;
  if (!sqlClient) {
    sqlClient = neon(getPostgresUrl());
  }
  if (!schemaReadyPromise) {
    const sql = sqlClient;
    schemaReadyPromise = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS letters (
          letter_id TEXT PRIMARY KEY,
          token_hash TEXT UNIQUE NOT NULL,
          seal_code TEXT NOT NULL,
          sender_name TEXT NOT NULL,
          receiver_name TEXT NOT NULL,
          category TEXT NOT NULL,
          writing_style TEXT NOT NULL,
          theme_id TEXT NOT NULL,
          memory TEXT NOT NULL DEFAULT '',
          paragraphs JSONB NOT NULL DEFAULT '[]'::jsonb,
          closing_message TEXT NOT NULL DEFAULT '',
          signature TEXT NOT NULL DEFAULT '',
          music_track_id TEXT NOT NULL DEFAULT '',
          custom_audio_media_id TEXT,
          custom_audio_title TEXT,
          voice_note_media_id TEXT,
          voice_preset JSONB,
          photos JSONB NOT NULL DEFAULT '[]'::jsonb,
          scrapbook JSONB NOT NULL DEFAULT '[]'::jsonb,
          burn_after_read BOOLEAN NOT NULL DEFAULT TRUE,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          expires_at TIMESTAMPTZ
        )
      `;
      await sql`
        CREATE INDEX IF NOT EXISTS idx_letters_token_hash ON letters (token_hash)
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS letter_secrets (
          letter_id TEXT PRIMARY KEY REFERENCES letters(letter_id) ON DELETE CASCADE,
          receiver_name_hash TEXT NOT NULL,
          pin_salt TEXT,
          pin_hash TEXT,
          requires_pin BOOLEAN NOT NULL DEFAULT FALSE,
          creator_token_hash TEXT NOT NULL,
          failed_attempts INTEGER NOT NULL DEFAULT 0,
          claimed_at TIMESTAMPTZ,
          burn_delete_at TIMESTAMPTZ,
          active_session_id_hash TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
      await sql`
        CREATE TABLE IF NOT EXISTS letter_media (
          media_id TEXT PRIMARY KEY,
          letter_id TEXT,
          storage_path TEXT NOT NULL,
          mime_type TEXT NOT NULL,
          size_bytes INTEGER NOT NULL,
          uploader_ip_hash TEXT NOT NULL,
          content BYTEA NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        )
      `;
    })().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  await schemaReadyPromise;
  return sqlClient;
}

function toIsoOrNull(val: unknown): string | null {
  if (!val) return null;
  if (val instanceof Date) return val.toISOString();
  const s = String(val);
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function parseJsonField<T>(val: unknown, fallback: T): T {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val) as T;
    } catch {
      return fallback;
    }
  }
  return val as T;
}

export async function getStorageMode(): Promise<'postgres' | 'firebase' | 'local-file'> {
  if (isPostgresConfigured()) return 'postgres';
  return isFirebaseConfigured() ? 'firebase' : 'local-file';
}

export async function saveLetterRecord(
  letter: StoredLetterDoc,
  secret: StoredSecretDoc
): Promise<'postgres' | 'firebase' | 'local-file'> {
  const pg = await getPg();
  if (pg) {
    await pg`
      INSERT INTO letters (
        letter_id, token_hash, seal_code, sender_name, receiver_name,
        category, writing_style, theme_id, memory, paragraphs,
        closing_message, signature, music_track_id,
        custom_audio_media_id, custom_audio_title, voice_note_media_id,
        voice_preset, photos, scrapbook, burn_after_read, created_at, expires_at
      ) VALUES (
        ${letter.letterId},
        ${letter.tokenHash},
        ${letter.sealCode},
        ${letter.senderName},
        ${letter.receiverName},
        ${letter.category},
        ${letter.writingStyle},
        ${letter.themeId},
        ${letter.memory},
        ${JSON.stringify(letter.paragraphs)}::jsonb,
        ${letter.closingMessage},
        ${letter.signature},
        ${letter.musicTrackId},
        ${letter.customAudioMediaId || null},
        ${letter.customAudioTitle || null},
        ${letter.voiceNoteMediaId || null},
        ${letter.voicePreset ? JSON.stringify(letter.voicePreset) : null}::jsonb,
        ${JSON.stringify(letter.photos)}::jsonb,
        ${JSON.stringify(letter.scrapbook)}::jsonb,
        ${letter.burnAfterRead !== false},
        ${letter.createdAt}::timestamptz,
        ${letter.expiresAt}::timestamptz
      )
    `;
    await pg`
      INSERT INTO letter_secrets (
        letter_id, receiver_name_hash, pin_salt, pin_hash,
        requires_pin, creator_token_hash, failed_attempts,
        claimed_at, burn_delete_at, active_session_id_hash, created_at
      ) VALUES (
        ${secret.letterId},
        ${secret.receiverNameHash},
        ${secret.pinSalt},
        ${secret.pinHash},
        ${secret.requiresPin},
        ${secret.creatorTokenHash},
        ${secret.failedAttempts},
        ${secret.claimedAt || null}::timestamptz,
        ${secret.burnDeleteAt || null}::timestamptz,
        ${secret.activeSessionIdHash || null},
        ${secret.createdAt}::timestamptz
      )
    `;
    const mediaIds = Array.from(
      new Set(
        [
          ...letter.photos.map((p) => p.mediaId),
          ...letter.scrapbook.map((s) => s.mediaId),
          letter.customAudioMediaId || '',
          letter.voiceNoteMediaId || '',
        ].filter(Boolean)
      )
    );
    for (const mediaId of mediaIds) {
      await pg`
        UPDATE letter_media
        SET letter_id = ${letter.letterId}
        WHERE media_id = ${mediaId} AND letter_id IS NULL
      `;
    }
    return 'postgres';
  }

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
  const pg = await getPg();
  if (pg) {
    const rows = await pg`
      SELECT
        l.*,
        s.receiver_name_hash,
        s.pin_salt,
        s.pin_hash,
        s.requires_pin,
        s.creator_token_hash,
        s.failed_attempts,
        s.claimed_at,
        s.burn_delete_at,
        s.active_session_id_hash,
        s.created_at AS secret_created_at
      FROM letters l
      INNER JOIN letter_secrets s ON s.letter_id = l.letter_id
      WHERE l.token_hash = ${tokenHash}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const r = rows[0] as Record<string, unknown>;
    const letter: StoredLetterDoc = {
      letterId: String(r.letter_id),
      tokenHash: String(r.token_hash),
      sealCode: String(r.seal_code),
      senderName: String(r.sender_name),
      receiverName: String(r.receiver_name),
      category: String(r.category),
      writingStyle: String(r.writing_style),
      themeId: String(r.theme_id),
      memory: String(r.memory || ''),
      paragraphs: parseJsonField<string[]>(r.paragraphs, []),
      closingMessage: String(r.closing_message || ''),
      signature: String(r.signature || ''),
      musicTrackId: String(r.music_track_id || ''),
      customAudioMediaId: r.custom_audio_media_id ? String(r.custom_audio_media_id) : null,
      customAudioTitle: r.custom_audio_title ? String(r.custom_audio_title) : undefined,
      voiceNoteMediaId: r.voice_note_media_id ? String(r.voice_note_media_id) : null,
      voicePreset: parseJsonField<StoredLetterDoc['voicePreset']>(r.voice_preset, null),
      photos: parseJsonField<SanitizedPhotoInput[]>(r.photos, []),
      scrapbook: parseJsonField<SanitizedScrapbookInput[]>(r.scrapbook, []),
      burnAfterRead: r.burn_after_read !== false,
      createdAt: toIsoOrNull(r.created_at) || new Date().toISOString(),
      expiresAt: toIsoOrNull(r.expires_at),
    };
    const secret: StoredSecretDoc = {
      letterId: String(r.letter_id),
      receiverNameHash: String(r.receiver_name_hash),
      pinSalt: r.pin_salt ? String(r.pin_salt) : null,
      pinHash: r.pin_hash ? String(r.pin_hash) : null,
      requiresPin: Boolean(r.requires_pin),
      creatorTokenHash: String(r.creator_token_hash),
      failedAttempts: Number(r.failed_attempts || 0),
      claimedAt: toIsoOrNull(r.claimed_at),
      burnDeleteAt: toIsoOrNull(r.burn_delete_at),
      activeSessionIdHash: r.active_session_id_hash ? String(r.active_session_id_hash) : null,
      createdAt: toIsoOrNull(r.secret_created_at) || letter.createdAt,
    };
    return { letter, secret };
  }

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
  const pg = await getPg();
  if (pg) {
    await pg`
      UPDATE letter_secrets
      SET failed_attempts = failed_attempts + 1
      WHERE letter_id = ${letterId}
    `;
    return;
  }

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
  const pg = await getPg();
  if (pg) {
    const rows = await pg`
      UPDATE letter_secrets
      SET
        claimed_at = NOW(),
        burn_delete_at = ${burnDeleteAtIso}::timestamptz,
        active_session_id_hash = ${sessionIdHash}
      WHERE letter_id = ${letterId} AND claimed_at IS NULL
      RETURNING letter_id
    `;
    return rows.length > 0;
  }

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
  const pg = await getPg();
  if (pg) {
    await pg`DELETE FROM letter_media WHERE letter_id = ${letterId}`;
    await pg`DELETE FROM letters WHERE letter_id = ${letterId}`;
    return;
  }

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
  const pg = await getPg();
  if (pg) {
    await pg`
      INSERT INTO letter_media (
        media_id, letter_id, storage_path, mime_type, size_bytes, uploader_ip_hash, content, created_at
      ) VALUES (
        ${meta.mediaId},
        ${meta.letterId},
        ${meta.storagePath},
        ${meta.mimeType},
        ${meta.sizeBytes},
        ${meta.uploaderIpHash},
        decode(${buffer.toString('base64')}, 'base64'),
        ${meta.createdAt}::timestamptz
      )
    `;
    return;
  }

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
  const pg = await getPg();
  if (pg) {
    const rows = await pg`
      SELECT media_id, letter_id, storage_path, mime_type, size_bytes, uploader_ip_hash, created_at,
             encode(content, 'base64') AS content_b64
      FROM letter_media
      WHERE media_id = ${mediaId}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const r = rows[0] as Record<string, unknown>;
    const meta: StoredMediaMeta = {
      mediaId: String(r.media_id),
      letterId: r.letter_id ? String(r.letter_id) : null,
      storagePath: String(r.storage_path),
      mimeType: String(r.mime_type),
      sizeBytes: Number(r.size_bytes),
      uploaderIpHash: String(r.uploader_ip_hash),
      createdAt: toIsoOrNull(r.created_at) || new Date().toISOString(),
    };
    return { meta, buffer: Buffer.from(String(r.content_b64 || ''), 'base64') };
  }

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
  const pg = await getPg();
  if (pg) {
    const rows = await pg`
      SELECT media_id, letter_id, storage_path, mime_type, size_bytes, uploader_ip_hash, created_at
      FROM letter_media
      WHERE media_id = ${mediaId}
      LIMIT 1
    `;
    if (rows.length === 0) return null;
    const r = rows[0] as Record<string, unknown>;
    return {
      mediaId: String(r.media_id),
      letterId: r.letter_id ? String(r.letter_id) : null,
      storagePath: String(r.storage_path),
      mimeType: String(r.mime_type),
      sizeBytes: Number(r.size_bytes),
      uploaderIpHash: String(r.uploader_ip_hash),
      createdAt: toIsoOrNull(r.created_at) || new Date().toISOString(),
    };
  }

  const fb = await getFirebase();
  if (fb) {
    const snap = await fb.db.collection('letterMedia').doc(mediaId).get();
    return snap.exists ? (snap.data() as unknown as StoredMediaMeta) : null;
  }
  const db = await readLocalDb();
  return db.media[mediaId] || null;
}
