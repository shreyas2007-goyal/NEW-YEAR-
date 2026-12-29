import type { ApiRequest, ApiResponse } from '../_lib/http.js';
import { getClientIp, getOrigin, readJsonBody, sendJson } from '../_lib/http.js';
import {
  generateId,
  generateOpaqueToken,
  generateSealCode,
  hashIp,
  hashNormalizedName,
  hashPin,
  hashToken,
} from '../_lib/crypto.js';
import { checkRateLimit } from '../_lib/rateLimit.js';
import { getMediaMeta, saveLetterRecord } from '../_lib/store.js';
import { validateCreateLetter } from '../_lib/validation.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const ipHash = hashIp(getClientIp(req));
  const maxCreatesPerHour = Number(
    process.env.RATE_LIMIT_CREATE_MAX || (process.env.NODE_ENV === 'production' ? 25 : 250)
  );
  const limit = checkRateLimit(`create:${ipHash}`, maxCreatesPerHour, 60 * 60 * 1000);
  if (!limit.allowed) {
    return sendJson(
      res,
      429,
      { error: `Too many letters created recently. Please wait ${limit.retryAfterSec}s.` },
      { 'Retry-After': String(limit.retryAfterSec) }
    );
  }

  let body: unknown;
  try {
    body = await readJsonBody(req, 512 * 1024);
  } catch (err) {
    const msg = err instanceof Error && err.message === 'PAYLOAD_TOO_LARGE'
      ? 'Request payload is too large.'
      : 'Invalid JSON request body.';
    return sendJson(res, 400, { error: msg });
  }

  const validated = validateCreateLetter(body);
  if (!validated.ok) {
    return sendJson(res, 400, { error: validated.error });
  }

  const input = validated.data;

  // Verify every referenced mediaId actually exists and isn't already bound to another letter
  const referencedMediaIds = new Set(
    [
      ...input.photos.map((p) => p.mediaId),
      ...input.scrapbook.map((s) => s.mediaId),
      input.customAudioMediaId || '',
      input.voiceNoteMediaId || '',
    ].filter(Boolean)
  );
  for (const mediaId of referencedMediaIds) {
    const meta = await getMediaMeta(mediaId);
    if (!meta) {
      return sendJson(res, 400, { error: 'One or more uploaded photos could not be found. Please re-upload them.' });
    }
    if (meta.letterId) {
      return sendJson(res, 403, { error: 'Media item is already attached to another letter.' });
    }
    if (meta.uploaderIpHash !== ipHash) {
      return sendJson(res, 403, { error: 'Photo upload session mismatch. Please re-upload your photos.' });
    }
  }

  const letterId = generateId('ltr');
  const token = generateOpaqueToken(18); // 24-char URL-safe opaque token
  const tokenHash = hashToken(token);
  const creatorToken = generateOpaqueToken(20);
  const creatorTokenHash = hashToken(creatorToken);
  const sealCode = generateSealCode();

  const createdAtDate = new Date();
  const expiresAt =
    input.expiresInDays > 0
      ? new Date(createdAtDate.getTime() + input.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
      : null;

  const pinRecord = input.pinCode ? hashPin(input.pinCode) : null;

  const storageMode = await saveLetterRecord(
    {
      letterId,
      tokenHash,
      sealCode,
      senderName: input.senderName,
      receiverName: input.receiverName,
      category: input.category,
      writingStyle: input.writingStyle,
      themeId: input.themeId,
      memory: input.memory,
      paragraphs: input.paragraphs,
      closingMessage: input.closingMessage,
      signature: input.signature || input.senderName,
      musicTrackId: input.musicTrackId,
      customAudioMediaId: input.customAudioMediaId,
      customAudioTitle: input.customAudioTitle,
      voiceNoteMediaId: input.voiceNoteMediaId,
      voicePreset: input.voicePreset,
      photos: input.photos,
      scrapbook: input.scrapbook,
      burnAfterRead: input.burnAfterRead,
      createdAt: createdAtDate.toISOString(),
      expiresAt,
    },
    {
      letterId,
      receiverNameHash: hashNormalizedName(input.receiverName),
      pinSalt: pinRecord ? pinRecord.salt : null,
      pinHash: pinRecord ? pinRecord.hash : null,
      requiresPin: Boolean(pinRecord),
      creatorTokenHash,
      failedAttempts: 0,
      claimedAt: null,
      burnDeleteAt: null,
      activeSessionIdHash: null,
      createdAt: createdAtDate.toISOString(),
    }
  );

  const configuredBase = process.env.VITE_PUBLIC_APP_URL?.trim();
  const baseUrl = (configuredBase || getOrigin(req)).replace(/\/+$/, '');
  const shareUrl = `${baseUrl}/l/${token}`;

  return sendJson(res, 201, {
    letterId,
    token,
    creatorToken,
    sealCode,
    shareUrl,
    expiresAt,
    burnAfterRead: input.burnAfterRead,
    storageMode,
  });
}
