import type { Plugin, Connect } from 'vite';
import type { IncomingMessage, ServerResponse } from 'node:http';
import healthHandler from '../api/health.js';
import lettersIndexHandler from '../api/letters/index.js';
import letterMetaHandler from '../api/letters/[token]/meta.js';
import letterVerifyHandler from '../api/letters/[token]/verify.js';
import letterOwnerHandler from '../api/letters/[token]/owner.js';
import letterBurnHandler from '../api/letters/[token]/burn.js';
import letterMediaHandler from '../api/letters/[token]/media/[mediaId].js';
import mediaUploadHandler from '../api/media/upload.js';
import type { ApiRequest, ApiResponse } from '../api/_lib/http.js';

function attachApiMiddleware(middlewares: Connect.Server) {
  middlewares.use(async (req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) => {
    const rawUrl = req.url || '/';
    if (!rawUrl.startsWith('/api/')) {
      return next();
    }

    const parsedUrl = new URL(rawUrl, 'http://localhost');
    const pathname = parsedUrl.pathname.replace(/\/+$/, '');
    const apiReq = req as ApiRequest;
    const query: Record<string, string> = {};
    parsedUrl.searchParams.forEach((v, k) => {
      query[k] = v;
    });

    try {
      if (pathname === '/api/health') {
        apiReq.query = query;
        await healthHandler(apiReq, res as ApiResponse);
        return;
      }

      if (pathname === '/api/media/upload') {
        apiReq.query = query;
        await mediaUploadHandler(apiReq, res as ApiResponse);
        return;
      }

      if (pathname === '/api/letters') {
        apiReq.query = query;
        await lettersIndexHandler(apiReq, res as ApiResponse);
        return;
      }

      const metaMatch = pathname.match(/^\/api\/letters\/([^/]+)\/meta$/);
      if (metaMatch) {
        apiReq.query = { ...query, token: decodeURIComponent(metaMatch[1]) };
        await letterMetaHandler(apiReq, res as ApiResponse);
        return;
      }

      const verifyMatch = pathname.match(/^\/api\/letters\/([^/]+)\/verify$/);
      if (verifyMatch) {
        apiReq.query = { ...query, token: decodeURIComponent(verifyMatch[1]) };
        await letterVerifyHandler(apiReq, res as ApiResponse);
        return;
      }

      const ownerMatch = pathname.match(/^\/api\/letters\/([^/]+)\/owner$/);
      if (ownerMatch) {
        apiReq.query = { ...query, token: decodeURIComponent(ownerMatch[1]) };
        await letterOwnerHandler(apiReq, res as ApiResponse);
        return;
      }

      const burnMatch = pathname.match(/^\/api\/letters\/([^/]+)\/burn$/);
      if (burnMatch) {
        apiReq.query = { ...query, token: decodeURIComponent(burnMatch[1]) };
        await letterBurnHandler(apiReq, res as ApiResponse);
        return;
      }

      const mediaMatch = pathname.match(/^\/api\/letters\/([^/]+)\/media\/([^/]+)$/);
      if (mediaMatch) {
        apiReq.query = {
          ...query,
          token: decodeURIComponent(mediaMatch[1]),
          mediaId: decodeURIComponent(mediaMatch[2]),
        };
        await letterMediaHandler(apiReq, res as ApiResponse);
        return;
      }

      res.statusCode = 404;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'API route not found.' }));
    } catch (err) {
      console.error('[viteApiPlugin] error:', err);
      res.statusCode = 500;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(JSON.stringify({ error: 'Internal server error.' }));
    }
  });
}

export function viteApiPlugin(): Plugin {
  return {
    name: 'letter-2027-api-middleware',
    configureServer(server) {
      attachApiMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachApiMiddleware(server.middlewares);
    },
  };
}
