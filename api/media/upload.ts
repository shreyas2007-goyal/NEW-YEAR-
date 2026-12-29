import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { getClientIp, readJsonBody, sendJson } from '../_lib/http.js';
import { APP_CONFIG } from '../_lib/config.js';
import { generateId, hashIp } from '../_lib/crypto.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { saveMediaFile } from '../_lib/store.js';
import { detectAudioMimeFromBytes, detectImageMimeFromBytes } from '../_lib/validation.js';

const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'audio/mpeg': '.mp3',
  'audio/mp4': '.m4a',
  'audio/ogg': '.ogg',
  'audio/webm': '.webm',
  'audio/wav': '.wav',
};

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const ipHash = hashIp(getClientIp(req));
  const rate = checkRateLimit(`upload:${ipHash}`, 50, 15 * 60 * 1000);
  if (!rate.allowed) {
    return sendJson(
      res,
      429,
      { error: `Upload limit reached. Please retry in ${rate.retryAfterSec}s.` },
      { 'Retry-After': String(rate.retryAfterSec) }
    );
  }

  let body: { dataUrl?: unknown; fileName?: unknown };
  try {
    // Allow base64 overhead (~1.34x) for up to 12 MB audio clips
    body = await readJsonBody<{ dataUrl?: unknown; fileName?: unknown }>(req, 18 * 1024 * 1024);
  } catch (err) {
    const msg =
      err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE'
        ? 'File exceeds maximum upload size (12 MB for audio, 6 MB for photos).'
        : 'Invalid upload request.';
    return sendJson(res, 400, { error: msg });
  }

  if (typeof body.dataUrl !== 'string') {
    return sendJson(res, 400, { error: 'Missing media data.' });
  }

  // Strip optional codec suffix (e.g. audio/webm;codecs=opus)
  const match = body.dataUrl.match(
    /^data:((?:image\/(?:jpeg|png|webp))|(?:audio\/(?:mpeg|mp3|mp4|x-m4a|ogg|webm|wav|x-wav)))(?:;[^;,]+)*;base64,([A-Za-z0-9+/=\s]+)$/
  );
  if (!match) {
    return sendJson(res, 400, {
      error: 'Only JPG, PNG, WEBP images and MP3, M4A, WAV, OGG, WEBM audio files are accepted.',
    });
  }

  const rawDeclared = match[1];
  const base64Body = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(base64Body, 'base64');

  if (buffer.length < 16) {
    return sendJson(res, 400, { error: 'Uploaded file appears to be empty or corrupted.' });
  }

  const isAudioDeclared = rawDeclared.startsWith('audio/');
  if (!isAudioDeclared) {
    if (buffer.length > APP_CONFIG.maxPhotoBytes) {
      return sendJson(res, 413, { error: 'Each photograph must be 6 MB or smaller.' });
    }
    const realMime = detectImageMimeFromBytes(buffer);
    if (!realMime || realMime !== rawDeclared) {
      return sendJson(res, 400, {
        error: 'The uploaded file did not match a valid JPG, PNG, or WEBP image signature.',
      });
    }
    const mediaId = generateId('img');
    await saveMediaFile(
      {
        mediaId,
        letterId: null,
        storagePath: `private-letters/${mediaId}${EXT_BY_MIME[realMime]}`,
        mimeType: realMime,
        sizeBytes: buffer.length,
        uploaderIpHash: ipHash,
        createdAt: new Date().toISOString(),
      },
      buffer
    );
    return sendJson(res, 201, { mediaId, mimeType: realMime, sizeBytes: buffer.length });
  }

  if (buffer.length > APP_CONFIG.maxAudioBytes) {
    return sendJson(res, 413, { error: 'Each audio file must be 12 MB or smaller.' });
  }
  const realAudioMime = detectAudioMimeFromBytes(buffer);
  if (!realAudioMime) {
    return sendJson(res, 400, {
      error: 'The uploaded file did not match a valid MP3, M4A, WAV, OGG, or WEBM audio signature.',
    });
  }

  const mediaId = generateId('aud');
  await saveMediaFile(
    {
      mediaId,
      letterId: null,
      storagePath: `private-letters/${mediaId}${EXT_BY_MIME[realAudioMime]}`,
      mimeType: realAudioMime,
      sizeBytes: buffer.length,
      uploaderIpHash: ipHash,
      createdAt: new Date().toISOString(),
    },
    buffer
  );
  return sendJson(res, 201, { mediaId, mimeType: realAudioMime, sizeBytes: buffer.length });
}
