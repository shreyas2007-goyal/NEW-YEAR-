import type { ApiRequest, ApiResponse } from '../../_lib/http.js';
import { getQueryParam, sendJson } from '../../_lib/http.js';
import { hashToken, safeEqualHex } from '../../_lib/crypto.js';
import { deleteLetterRecord, findLetterByTokenHash } from '../../_lib/store.js';
import { isValidTokenFormat } from '../../_lib/validation.js';

const NO_CACHE = { 'Cache-Control': 'no-store, max-age=0', Pragma: 'no-cache' };

export default async function handler(req: ApiRequest, res: ApiResponse) {
  const token = getQueryParam(req, 'token');
  if (!isValidTokenFormat(token)) {
    return sendJson(res, 404, { error: 'Letter not found.' }, NO_CACHE);
  }

  const creatorTokenHeader = req.headers['x-creator-token'];
  const creatorToken = typeof creatorTokenHeader === 'string' ? creatorTokenHeader.trim() : '';
  if (!creatorToken) {
    return sendJson(res, 401, { error: 'Creator authorization required.' }, NO_CACHE);
  }

  const tokenHash = hashToken(token);
  const record = await findLetterByTokenHash(tokenHash);
  if (!record) {
    return sendJson(res, 404, { error: 'Letter not found.' }, NO_CACHE);
  }

  if (!safeEqualHex(hashToken(creatorToken), record.secret.creatorTokenHash)) {
    return sendJson(res, 403, { error: 'Invalid creator token.' }, NO_CACHE);
  }

  if (req.method === 'DELETE') {
    await deleteLetterRecord(record.letter.letterId, tokenHash);
    return sendJson(res, 200, { deleted: true }, NO_CACHE);
  }

  if (req.method === 'GET') {
    return sendJson(
      res,
      200,
      {
        letterId: record.letter.letterId,
        sealCode: record.letter.sealCode,
        createdAt: record.letter.createdAt,
        expiresAt: record.letter.expiresAt,
        requiresPin: record.secret.requiresPin,
        failedAttempts: record.secret.failedAttempts,
        burned: Boolean(record.secret.claimedAt && record.letter.burnAfterRead !== false),
      },
      NO_CACHE
    );
  }

  return sendJson(res, 405, { error: 'Method not allowed.' }, NO_CACHE);
}
