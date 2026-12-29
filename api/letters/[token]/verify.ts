import type { ApiRequest, ApiResponse } from '../../_lib/http.js';
import { getClientIp, getQueryParam, readJsonBody, sendJson } from '../../_lib/http.js';
import { APP_CONFIG } from '../../_lib/config.js';
import {
  generateOpaqueToken,
  hashIp,
  hashNormalizedName,
  hashToken,
  safeEqualHex,
  signAccessToken,
  verifyPin,
} from '../../_lib/crypto.js';
import { checkRateLimit, resetRateLimit } from '../../_lib/rateLimit.js';
import {
  claimLetterOnce,
  deleteLetterRecord,
  findLetterByTokenHash,
  incrementFailedAttempt,
} from '../../_lib/store.js';
import { isValidTokenFormat } from '../../_lib/validation.js';

const NO_CACHE = { 'Cache-Control': 'no-store, max-age=0', Pragma: 'no-cache' };
const SINGLE_USE_READ_WINDOW_MS = 15 * 60 * 1000; // 15 min for the one unlocked reader to finish reading & streaming media

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const token = getQueryParam(req, 'token');
  if (!isValidTokenFormat(token)) {
    return sendJson(res, 404, { error: 'This letter could not be found.' });
  }

  const ipHash = hashIp(getClientIp(req));
  const tokenHash = hashToken(token);
  const rateScope = `verify:${tokenHash}:${ipHash}`;
  const rate = checkRateLimit(rateScope, APP_CONFIG.rateLimitMaxAttempts, APP_CONFIG.rateLimitWindowMs);

  // Secondary global per-letter rate limit defends against distributed PIN brute-forcing
  const globalLetterRate = checkRateLimit(`verify-global:${tokenHash}`, 30, APP_CONFIG.rateLimitWindowMs);

  if (!rate.allowed || !globalLetterRate.allowed) {
    const retryAfter = Math.max(rate.retryAfterSec, globalLetterRate.retryAfterSec);
    return sendJson(
      res,
      429,
      {
        error: `Too many tries for now. Please wait ${Math.ceil(retryAfter / 60)} minute(s) and try again.`,
        retryAfterSec: retryAfter,
      },
      { 'Retry-After': String(retryAfter) }
    );
  }

  let body: { name?: unknown; pin?: unknown };
  try {
    body = await readJsonBody<{ name?: unknown; pin?: unknown }>(req, 16 * 1024);
  } catch {
    return sendJson(res, 400, { error: 'Invalid verification request.' });
  }

  const enteredName = typeof body.name === 'string' ? body.name.trim().slice(0, 100) : '';
  const enteredPin = typeof body.pin === 'string' ? body.pin.trim().slice(0, 20) : '';

  if (!enteredName) {
    return sendJson(res, 400, { error: 'Please tell us your name to unlock this letter.' });
  }
  if (typeof body.name === 'string' && body.name.length > 100) {
    return sendJson(res, 400, { error: 'Entered name is too long.' });
  }
  if (typeof body.pin === 'string' && body.pin.length > 20) {
    return sendJson(res, 400, { error: 'Entered PIN is too long.' });
  }

  const record = await findLetterByTokenHash(tokenHash);
  if (!record) {
    return sendJson(res, 404, { error: 'This letter link is invalid or no longer available.' });
  }

  const { letter, secret } = record;
  const now = Date.now();
  const expired = Boolean(letter.expiresAt && new Date(letter.expiresAt).getTime() < now);
  const burnExpired = Boolean(secret.burnDeleteAt && new Date(secret.burnDeleteAt).getTime() < now);
  if (expired || burnExpired) {
    await deleteLetterRecord(letter.letterId, tokenHash);
    return sendJson(
      res,
      410,
      { error: 'This private link has expired and been permanently deleted.' },
      NO_CACHE
    );
  }

  const singleUse = letter.burnAfterRead !== false;
  if (singleUse && secret.claimedAt) {
    return sendJson(
      res,
      410,
      { error: 'This private link has already been opened and locked so nobody else can view it.' },
      NO_CACHE
    );
  }

  const enteredNameHash = hashNormalizedName(enteredName);
  const nameMatches = safeEqualHex(enteredNameHash, secret.receiverNameHash);

  let pinMatches = true;
  if (secret.requiresPin) {
    if (!enteredPin || !secret.pinSalt || !secret.pinHash) {
      pinMatches = false;
    } else {
      pinMatches = verifyPin(enteredPin, secret.pinSalt, secret.pinHash);
    }
  }

  if (!nameMatches || !pinMatches) {
    await incrementFailedAttempt(letter.letterId);
    const friendlyMsg = !nameMatches
      ? "That name doesn't match the name sealed on this envelope. Try the exact first name (or full name) the sender knows you by."
      : 'Your name matched, though the optional PIN did not. Please double-check it.';
    return sendJson(res, 403, {
      error: friendlyMsg,
      remainingAttempts: rate.remaining,
    });
  }

  // Successful verification resets rate limit window for this IP/letter
  resetRateLimit(rateScope);

  let sessionId: string | undefined;
  let burnDeleteAt: string | null = null;
  if (singleUse) {
    sessionId = generateOpaqueToken(16);
    burnDeleteAt = new Date(Date.now() + SINGLE_USE_READ_WINDOW_MS).toISOString();
    const claimed = await claimLetterOnce(letter.letterId, hashToken(sessionId), burnDeleteAt);
    if (!claimed) {
      return sendJson(
        res,
        410,
        { error: 'This private link was just opened on another device and is now permanently locked.' },
        NO_CACHE
      );
    }
  }

  const ttlSec = singleUse ? Math.floor(SINGLE_USE_READ_WINDOW_MS / 1000) : APP_CONFIG.accessTokenTtlSec;
  const accessToken = signAccessToken(
    {
      letterId: letter.letterId,
      tokenHash: letter.tokenHash,
      role: 'receiver',
      sid: sessionId,
    },
    ttlSec
  );

  // Convert private mediaIds into authorized private streaming URLs scoped by signed token
  const photos = letter.photos.map((p) => ({
    ...p,
    url: `/api/letters/${encodeURIComponent(token)}/media/${encodeURIComponent(p.mediaId)}?access=${encodeURIComponent(accessToken)}`,
  }));

  const scrapbook = letter.scrapbook.map((s) => ({
    ...s,
    url: `/api/letters/${encodeURIComponent(token)}/media/${encodeURIComponent(s.mediaId)}?access=${encodeURIComponent(accessToken)}`,
  }));

  const customAudioUrl = letter.customAudioMediaId
    ? `/api/letters/${encodeURIComponent(token)}/media/${encodeURIComponent(letter.customAudioMediaId)}?access=${encodeURIComponent(accessToken)}`
    : undefined;

  const voiceNoteUrl = letter.voiceNoteMediaId
    ? `/api/letters/${encodeURIComponent(token)}/media/${encodeURIComponent(letter.voiceNoteMediaId)}?access=${encodeURIComponent(accessToken)}`
    : undefined;

  return sendJson(
    res,
    200,
    {
      accessToken,
      expiresInSec: ttlSec,
      burnAfterRead: singleUse,
      burnDeleteAt,
      letter: {
      id: letter.letterId,
      sealCode: letter.sealCode,
      senderName: letter.senderName,
      receiverName: letter.receiverName,
      category: letter.category,
      writingStyle: letter.writingStyle,
      themeId: letter.themeId,
      memory: letter.memory,
      paragraphs: letter.paragraphs,
      closingMessage: letter.closingMessage,
      signature: letter.signature,
      musicTrackId: letter.musicTrackId,
      customAudioTitle: letter.customAudioTitle || undefined,
      customAudioUrl,
      voiceNoteUrl,
      voicePreset: letter.voicePreset || undefined,
      photos,
      scrapbook,
      createdAt: letter.createdAt,
        expiresAt: letter.expiresAt,
      },
    },
    NO_CACHE
  );
}
