import type { ApiRequest, ApiResponse } from '../../../_lib/http.js';
import { getQueryParam, sendJson } from '../../../_lib/http.js';
import { hashToken, safeEqualHex, verifyAccessToken } from '../../../_lib/crypto.js';
import { deleteLetterRecord, findLetterByTokenHash, getMediaMetaAndBytes } from '../../../_lib/store.js';
import { isValidMediaIdFormat, isValidTokenFormat } from '../../../_lib/validation.js';

export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed.' });
  }

  const token = getQueryParam(req, 'token');
  const mediaId = getQueryParam(req, 'mediaId');
  const accessToken =
    getQueryParam(req, 'access') ||
    (typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')
      ? req.headers.authorization.slice(7).trim()
      : undefined);

  if (!isValidTokenFormat(token) || !isValidMediaIdFormat(mediaId)) {
    return sendJson(res, 404, { error: 'Media not found.' });
  }

  const payload = verifyAccessToken(accessToken);
  const expectedTokenHash = hashToken(token);
  if (!payload || payload.tokenHash !== expectedTokenHash) {
    return sendJson(res, 401, { error: 'Verification required to view this private photograph.' });
  }

  const record = await findLetterByTokenHash(expectedTokenHash);
  if (!record || record.letter.letterId !== payload.letterId) {
    return sendJson(res, 404, { error: 'Letter not found.' });
  }

  // Enforce single-session binding & expiry on private media streaming
  if (record.secret.burnDeleteAt && new Date(record.secret.burnDeleteAt).getTime() < Date.now()) {
    await deleteLetterRecord(record.letter.letterId, expectedTokenHash);
    return sendJson(res, 410, { error: 'This private letter has expired and been deleted.' });
  }
  if (record.letter.burnAfterRead !== false && record.secret.activeSessionIdHash) {
    if (!payload.sid || !safeEqualHex(hashToken(payload.sid), record.secret.activeSessionIdHash)) {
      return sendJson(res, 403, { error: 'This private media is locked to the original reader session.' });
    }
  }

  const allowedIds = new Set(
    [
      ...record.letter.photos.map((p) => p.mediaId),
      ...record.letter.scrapbook.map((s) => s.mediaId),
      record.letter.customAudioMediaId || '',
      record.letter.voiceNoteMediaId || '',
    ].filter(Boolean)
  );
  if (!allowedIds.has(mediaId)) {
    return sendJson(res, 403, { error: 'Photograph does not belong to this letter.' });
  }

  const media = await getMediaMetaAndBytes(mediaId);
  if (!media) {
    return sendJson(res, 404, { error: 'Photograph file not found.' });
  }

  res.statusCode = 200;
  res.setHeader('Content-Type', media.meta.mimeType);
  res.setHeader('Content-Length', String(media.buffer.length));
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'no-store, private, max-age=0');
  res.setHeader('Pragma', 'no-cache');
  res.end(media.buffer);
}
