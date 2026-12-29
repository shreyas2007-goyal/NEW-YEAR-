import type { ApiRequest, ApiResponse } from '../../_lib/http.js';
import { getQueryParam, sendJson } from '../../_lib/http.js';
import { hashToken } from '../../_lib/crypto.js';
import { deleteLetterRecord, findLetterByTokenHash } from '../../_lib/store.js';
import { isValidTokenFormat } from '../../_lib/validation.js';

const NO_CACHE = { 'Cache-Control': 'no-store, max-age=0', Pragma: 'no-cache' };

/**
 * Returns ONLY non-sensitive lock-screen metadata for a letter token.
 * NEVER returns receiverName, senderName, memory, message, closingMessage, or photos.
 * Automatically deletes expired or post-read burned letters.
 */
export default async function handler(req: ApiRequest, res: ApiResponse) {
  if (req.method !== 'GET') {
    return sendJson(res, 405, { error: 'Method not allowed.' }, NO_CACHE);
  }

  const token = getQueryParam(req, 'token');
  if (!isValidTokenFormat(token)) {
    return sendJson(res, 404, { exists: false, error: 'Letter not found.' }, NO_CACHE);
  }

  const tokenHash = hashToken(token);
  const record = await findLetterByTokenHash(tokenHash);
  if (!record) {
    return sendJson(
      res,
      404,
      { exists: false, error: 'This private link is invalid or has already been deleted.' },
      NO_CACHE
    );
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
      {
        exists: false,
        expired: true,
        burned: burnExpired,
        error: 'This private letter has expired and been permanently deleted.',
      },
      NO_CACHE
    );
  }

  const singleUse = letter.burnAfterRead !== false;
  if (singleUse && secret.claimedAt) {
    return sendJson(
      res,
      410,
      {
        exists: false,
        expired: true,
        burned: true,
        error: 'This private letter has already been opened and locked so nobody else can view it.',
      },
      NO_CACHE
    );
  }

  return sendJson(
    res,
    200,
    {
      exists: true,
      expired: false,
      burned: false,
      requiresPin: secret.requiresPin,
      burnAfterRead: singleUse,
      sealCode: letter.sealCode,
      themeId: letter.themeId,
      category: letter.category,
      createdAt: letter.createdAt,
      expiresAt: letter.expiresAt,
    },
    NO_CACHE
  );
}
