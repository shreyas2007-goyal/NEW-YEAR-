import crypto from 'node:crypto';
import path from 'node:path';

export const APP_CONFIG = {
  maxUploadBytes: 12 * 1024 * 1024, // 12 MB max (6 MB photos, 12 MB optional voice/audio)
  maxPhotoBytes: 6 * 1024 * 1024,
  maxAudioBytes: 12 * 1024 * 1024,
  maxPhotosPerLetter: 8,
  maxScrapbookPerLetter: 5,
  allowedMimeTypes: [
    'image/jpeg',
    'image/png',
    'image/webp',
    'audio/mpeg',
    'audio/mp4',
    'audio/ogg',
    'audio/webm',
    'audio/wav',
  ] as const,
  accessTokenTtlSec: 2 * 60 * 60, // 2 hours
  rateLimitMaxAttempts: Number(process.env.RATE_LIMIT_MAX_ATTEMPTS || 8),
  rateLimitWindowMs: Number(process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000),
  localDataDir: process.env.LOCAL_DATA_DIR
    ? path.resolve(process.env.LOCAL_DATA_DIR)
    : process.env.VERCEL
      ? '/tmp/letter2027-data'
      : path.resolve(process.cwd(), '.data'),
};

// Ephemeral fallback secret for local development only if env var is omitted.
// In production, always configure LETTER_SESSION_SECRET and LETTER_HASH_SALT.
let devFallbackSecret: string | null = null;
let devFallbackSalt: string | null = null;

export function getSessionSecret(): string {
  if (process.env.LETTER_SESSION_SECRET && process.env.LETTER_SESSION_SECRET.length >= 16) {
    return process.env.LETTER_SESSION_SECRET;
  }
  if (!devFallbackSecret) {
    // Stable within process; derives deterministically only if local dev has no secret
    devFallbackSecret =
      process.env.NODE_ENV === 'production'
        ? crypto.randomBytes(32).toString('hex')
        : crypto.createHash('sha256').update(`letter2027-dev-${process.cwd()}`).digest('hex');
  }
  return devFallbackSecret;
}

export function getHashSalt(): string {
  if (process.env.LETTER_HASH_SALT && process.env.LETTER_HASH_SALT.length >= 8) {
    return process.env.LETTER_HASH_SALT;
  }
  if (!devFallbackSalt) {
    devFallbackSalt =
      process.env.NODE_ENV === 'production'
        ? crypto.randomBytes(24).toString('hex')
        : crypto.createHash('sha256').update(`letter2027-salt-${process.cwd()}`).digest('hex');
  }
  return devFallbackSalt;
}

export function isPostgresConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim());
}

export function getPostgresUrl(): string {
  return (process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim() || '');
}

export function isFirebaseConfigured(): boolean {
  if (process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim()) return true;
  return Boolean(
    process.env.FIREBASE_PROJECT_ID?.trim() &&
      process.env.FIREBASE_CLIENT_EMAIL?.trim() &&
      process.env.FIREBASE_PRIVATE_KEY?.trim()
  );
}
