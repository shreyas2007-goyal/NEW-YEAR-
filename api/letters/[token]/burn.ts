import type { ApiRequest, ApiResponse } from '../../_lib/http.js';
import { getQueryParam, sendJson } from '../../_lib/http.js';
import { hashToken, safeEqualHex, verifyAccessToken } from '../../_lib/crypto.js';
import { deleteLetterRecord, findLetterByTokenHash } from '../../_lib/store.js';
import { isValidTokenFormat } from '../../_lib/validation.js';

const NO_CACHE = { 'Cache-Control': 'no-store, max-age=0', Pragma: 'no-cache' };

/**
 * Allows the single verified receiver to permanently shred the letter and all
 * uploaded photos, scrapbook images, custom songs, and voice notes immediately.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'Method not allowed.' }, NO_CACHE);
  }

  const token = getQueryParam(req, 'token');
  if (!isValidTokenFormat(token)) {
    return sendJson(res, 404, { error: 'Letter not found.' }, NO_CACHE);
  }

  const accessToken =
    (typeof req.headers.authorization === 'string' && req.headers.authorization.startsWith('Bearer ')
      ? req.headers.authorization.slice(7).trim()
      : undefined) || getQueryParam(req, 'access');

  const payload = verifyAccessToken(accessToken);
  const expectedTokenHash = hashToken(token);
  if (!payload || payload.tokenHash !== expectedTokenHash || payload.role !== 'receiver') {
    return sendJson(res, 401, { error: 'Valid receiver session required.' }, NO_CACHE);
  }

  const record = await findLetterByTokenHash(expectedTokenHash);
  if (!record || record.letter.letterId !== payload.letterId) {
    return sendJson(res, 200, { deleted: true }, NO_CACHE);
  }

  if (record.secret.activeSessionIdHash) {
    if (!payload.sid || !safeEqualHex(hashToken(payload.sid), record.secret.activeSessionIdHash)) {
      return sendJson(res, 403, { error: 'Session mismatch.' }, NO_CACHE);
    }
  }

  await deleteLetterRecord(record.letter.letterId, expectedTokenHash);
  return sendJson(res, 200, { deleted: true }, NO_CACHE);
}
