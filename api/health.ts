import type { ApiRequest, ApiResponse } from './_lib/http.js';
import { sendJson } from './_lib/http.js';
import { getStorageMode } from './_lib/store.js';

export default async function handler(_req: ApiRequest, res: ApiResponse) {
  const storageMode = await getStorageMode();
  return sendJson(res, 200, {
    ok: true,
    service: 'a-letter-to-2027',
    storageMode,
    timestamp: new Date().toISOString(),
  });
}
