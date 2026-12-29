import { APP_CONFIG } from './config.js';

export const VALID_CATEGORIES = [
  'deep-love',
  'letter-to-myself',
  'favourite-person',
  'unspoken-feelings',
  'new-beginning',
] as const;

export const VALID_STYLES = [
  'deep',
  'romantic',
  'emotional',
  'poetic',
  'simple',
  'playful',
  'motivational',
] as const;

export const VALID_THEMES = [
  'midnight-gold',
  'rose-romance',
  'vintage-paper',
  'minimal-white',
  'dreamy-night-sky',
] as const;

export const VALID_FRAMES = [
  'classic-polaroid',
  'romantic-pink',
  'vintage-film',
  'midnight-gold',
  'minimal-white',
  'scrapbook-collage',
  'film-strip',
  'heart-shaped',
  'floral-memory',
  'editorial',
  'retro-camera',
  'aesthetic-journal',
] as const;

export const VALID_PLACEMENTS = [
  'above',
  'between-1',
  'between-2',
  'end',
  'collage',
  'memories',
] as const;

export interface SanitizedPhotoInput {
  id: string;
  mediaId: string;
  frame: (typeof VALID_FRAMES)[number];
  placement: (typeof VALID_PLACEMENTS)[number];
  caption: string;
  dateLabel: string;
  description: string;
}

export interface SanitizedScrapbookInput {
  id: string;
  mediaId: string;
  frame: (typeof VALID_FRAMES)[number];
  caption: string;
  dateLabel: string;
  description: string;
  tiltDeg: number;
}

export interface CreateLetterInput {
  senderName: string;
  receiverName: string;
  category: (typeof VALID_CATEGORIES)[number];
  writingStyle: (typeof VALID_STYLES)[number];
  themeId: (typeof VALID_THEMES)[number];
  memory: string;
  paragraphs: string[];
  closingMessage: string;
  signature: string;
  musicTrackId: string;
  customAudioMediaId: string | null;
  customAudioTitle: string;
  voiceNoteMediaId: string | null;
  voicePreset: { voiceName?: string; rate?: number; pitch?: number } | null;
  photos: SanitizedPhotoInput[];
  scrapbook: SanitizedScrapbookInput[];
  pinCode: string | null;
  burnAfterRead: boolean;
  expiresInDays: number;
}

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.replace(/\0/g, '').trim().slice(0, maxLen);
}

function cleanId(value: unknown, maxLen = 64): string {
  const s = cleanText(value, maxLen);
  return /^[a-zA-Z0-9_-]+$/.test(s) ? s : '';
}

export function hasDangerousKeys(value: unknown, depth = 0): boolean {
  if (depth > 5 || !value || typeof value !== 'object') return false;
  if (Array.isArray(value)) {
    return value.some((item) => hasDangerousKeys(item, depth + 1));
  }
  const obj = value as Record<string, unknown>;
  for (const key of Object.keys(obj)) {
    if (key === '__proto__' || key === 'constructor' || key === 'prototype') {
      return true;
    }
    if (hasDangerousKeys(obj[key], depth + 1)) return true;
  }
  return false;
}

export function validateCreateLetter(raw: unknown): { ok: true; data: CreateLetterInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return { ok: false, error: 'Invalid request payload.' };
  }
  if (hasDangerousKeys(raw)) {
    return { ok: false, error: 'Invalid property keys in request payload.' };
  }
  const obj = raw as Record<string, unknown>;

  const senderName = cleanText(obj.senderName, 60);
  const receiverName = cleanText(obj.receiverName, 60);
  if (senderName.length < 1) return { ok: false, error: 'Please enter a sender name.' };
  if (receiverName.length < 1) return { ok: false, error: 'Please enter the receiver name.' };

  const category = VALID_CATEGORIES.includes(obj.category as (typeof VALID_CATEGORIES)[number])
    ? (obj.category as (typeof VALID_CATEGORIES)[number])
    : 'deep-love';

  const writingStyle = VALID_STYLES.includes(obj.writingStyle as (typeof VALID_STYLES)[number])
    ? (obj.writingStyle as (typeof VALID_STYLES)[number])
    : 'deep';

  const themeId = VALID_THEMES.includes(obj.themeId as (typeof VALID_THEMES)[number])
    ? (obj.themeId as (typeof VALID_THEMES)[number])
    : 'midnight-gold';

  const memory = cleanText(obj.memory, 300);
  const closingMessage = cleanText(obj.closingMessage, 400);
  const signature = cleanText(obj.signature, 100);
  const musicTrackId = cleanText(obj.musicTrackId, 120).replace(/[^a-zA-Z0-9:_-]/g, '');
  const customAudioMediaId = cleanId(obj.customAudioMediaId) || null;
  const customAudioTitle = cleanText(obj.customAudioTitle, 100);
  const voiceNoteMediaId = cleanId(obj.voiceNoteMediaId) || null;

  let voicePreset: { voiceName?: string; rate?: number; pitch?: number } | null = null;
  if (obj.voicePreset && typeof obj.voicePreset === 'object') {
    const vp = obj.voicePreset as Record<string, unknown>;
    const vName = cleanText(vp.voiceName, 120);
    const rate = typeof vp.rate === 'number' && Number.isFinite(vp.rate) ? Math.max(0.75, Math.min(1.2, vp.rate)) : undefined;
    const pitch = typeof vp.pitch === 'number' && Number.isFinite(vp.pitch) ? Math.max(0.85, Math.min(1.15, vp.pitch)) : undefined;
    voicePreset = { voiceName: vName || undefined, rate, pitch };
  }

  const paragraphs = Array.isArray(obj.paragraphs)
    ? obj.paragraphs
        .map((p) => cleanText(p, 2500))
        .filter((p) => p.length > 0)
        .slice(0, 15)
    : [];

  const photos: SanitizedPhotoInput[] = [];
  if (Array.isArray(obj.photos)) {
    for (const item of obj.photos.slice(0, APP_CONFIG.maxPhotosPerLetter)) {
      if (!item || typeof item !== 'object') continue;
      const p = item as Record<string, unknown>;
      const mediaId = cleanId(p.mediaId);
      if (!mediaId) continue;
      const frame = VALID_FRAMES.includes(p.frame as (typeof VALID_FRAMES)[number])
        ? (p.frame as (typeof VALID_FRAMES)[number])
        : 'classic-polaroid';
      const placement = VALID_PLACEMENTS.includes(p.placement as (typeof VALID_PLACEMENTS)[number])
        ? (p.placement as (typeof VALID_PLACEMENTS)[number])
        : 'end';
      photos.push({
        id: cleanId(p.id) || `photo_${photos.length + 1}`,
        mediaId,
        frame,
        placement,
        caption: cleanText(p.caption, 140),
        dateLabel: cleanText(p.dateLabel, 40),
        description: cleanText(p.description, 240),
      });
    }
  }

  const scrapbook: SanitizedScrapbookInput[] = [];
  if (Array.isArray(obj.scrapbook)) {
    for (const item of obj.scrapbook.slice(0, APP_CONFIG.maxScrapbookPerLetter)) {
      if (!item || typeof item !== 'object') continue;
      const s = item as Record<string, unknown>;
      const mediaId = cleanId(s.mediaId);
      if (!mediaId) continue;
      const frame = VALID_FRAMES.includes(s.frame as (typeof VALID_FRAMES)[number])
        ? (s.frame as (typeof VALID_FRAMES)[number])
        : 'classic-polaroid';
      const tiltRaw = typeof s.tiltDeg === 'number' && Number.isFinite(s.tiltDeg) ? s.tiltDeg : 0;
      scrapbook.push({
        id: cleanId(s.id) || `sb_${scrapbook.length + 1}`,
        mediaId,
        frame,
        caption: cleanText(s.caption, 140),
        dateLabel: cleanText(s.dateLabel, 40),
        description: cleanText(s.description, 240),
        tiltDeg: Math.max(-8, Math.min(8, tiltRaw)),
      });
    }
  }

  let pinCode: string | null = null;
  if (obj.pinEnabled && typeof obj.pinCode === 'string' && obj.pinCode.trim().length > 0) {
    const trimmedPin = obj.pinCode.trim();
    if (!/^[a-zA-Z0-9]{4,10}$/.test(trimmedPin)) {
      return { ok: false, error: 'Optional PIN must be 4–10 letters or numbers.' };
    }
    pinCode = trimmedPin;
  }

  const allowedDays = [0, 7, 30, 90, 365];
  const rawDays = typeof obj.expiresInDays === 'number' ? obj.expiresInDays : 90;
  const expiresInDays = allowedDays.includes(rawDays) ? rawDays : 90;

  const hasContent =
    paragraphs.length > 0 ||
    closingMessage.length > 0 ||
    memory.length > 0 ||
    photos.length > 0 ||
    scrapbook.length > 0;
  if (!hasContent) {
    return {
      ok: false,
      error: 'Please add a message, pick a quick "Happy New Year" template, or attach at least one photograph.',
    };
  }

  const burnAfterRead = obj.burnAfterRead !== false;

  return {
    ok: true,
    data: {
      senderName,
      receiverName,
      category,
      writingStyle,
      themeId,
      memory,
      paragraphs,
      closingMessage,
      signature,
      musicTrackId,
      customAudioMediaId,
      customAudioTitle,
      voiceNoteMediaId,
      voicePreset,
      photos,
      scrapbook,
      pinCode,
      burnAfterRead,
      expiresInDays,
    },
  };
}

/**
 * Verifies real binary magic bytes so attackers cannot spoof MIME headers
 * (e.g., uploading HTML/SVG/JS masquerading as image/png).
 */
export function detectImageMimeFromBytes(buffer: Buffer): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  if (buffer.length < 12) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }
  // WEBP: "RIFF" ???? "WEBP"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

/**
 * Verifies binary magic bytes for both images and audio clips so attackers
 * cannot spoof Content-Type headers.
 */
export function detectAudioMimeFromBytes(
  buffer: Buffer
): 'audio/mpeg' | 'audio/mp4' | 'audio/ogg' | 'audio/webm' | 'audio/wav' | null {
  if (buffer.length < 12) return null;
  // MP3: "ID3" or frame sync 0xFF 0xFB/0xF3/0xF2/0xE0..FF
  if (
    buffer.subarray(0, 3).toString('ascii') === 'ID3' ||
    (buffer[0] === 0xff && (buffer[1] & 0xe0) === 0xe0)
  ) {
    return 'audio/mpeg';
  }
  // WAV: "RIFF" ???? "WAVE"
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    return 'audio/wav';
  }
  // OGG: "OggS"
  if (buffer.subarray(0, 4).toString('ascii') === 'OggS') {
    return 'audio/ogg';
  }
  // WebM / Matroska: 1A 45 DF A3
  if (
    buffer[0] === 0x1a &&
    buffer[1] === 0x45 &&
    buffer[2] === 0xdf &&
    buffer[3] === 0xa3
  ) {
    return 'audio/webm';
  }
  // MP4 / M4A: "ftyp" at byte offset 4
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') {
    return 'audio/mp4';
  }
  return null;
}

export function isValidTokenFormat(token: string | undefined): token is string {
  return typeof token === 'string' && /^[A-Za-z0-9_-]{12,64}$/.test(token);
}

export function isValidMediaIdFormat(mediaId: string | undefined): mediaId is string {
  return typeof mediaId === 'string' && /^[A-Za-z0-9_-]{6,64}$/.test(mediaId);
}
