// Express adapters for the web-standard handlers (the Docker/Node server and the route tests use these).
import express, { Router, type Request as ExpressRequest } from 'express';
import { PROVIDERS } from '@thahaka/shared/config';
import { handleCommand } from './command';
import type { Env } from './http';
import { handleSegment } from './segment';
import type { FetchFn } from './stt/provider';
import { handleTranscribe } from './transcribe';
import { handleTts } from './tts';

type Handler = (req: Request, env: Env, fetchFn?: FetchFn) => Promise<Response>;

/** Express request -> web Request (raw body). */
export function toWebRequest(req: ExpressRequest): Request {
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) {
    if (typeof v === 'string') headers.set(k, v);
    else if (Array.isArray(v)) headers.set(k, v.join(', '));
  }
  const body = Buffer.isBuffer(req.body) && req.body.length ? new Uint8Array(req.body) : undefined;
  return new Request(`http://${req.headers.host ?? 'localhost'}${req.originalUrl}`, { method: req.method, headers, body });
}

export function adapt(path: string, handler: Handler, env: Env, fetchFn: FetchFn): Router {
  const router = Router();
  router.post(path, express.raw({ type: () => true, limit: PROVIDERS.maxUploadBytes + 64 * 1024 }), async (req, res, next) => {
    try {
      const response = await handler(toWebRequest(req), env, fetchFn);
      res.status(response.status);
      response.headers.forEach((value, key) => res.setHeader(key, value));
      res.send(Buffer.from(await response.arrayBuffer()));
    } catch (err) {
      next(err);
    }
  });
  return router;
}

export const transcribeRouter = (env: Env = process.env, fetchFn: FetchFn = fetch) =>
  adapt('/api/transcribe', handleTranscribe, env, fetchFn);
export const segmentRouter = (env: Env = process.env, fetchFn: FetchFn = fetch) => adapt('/api/segment', handleSegment, env, fetchFn);
export const commandRouter = (env: Env = process.env, fetchFn: FetchFn = fetch) => adapt('/api/command', handleCommand, env, fetchFn);
export const ttsRouter = (env: Env = process.env, fetchFn: FetchFn = fetch) => adapt('/api/tts', handleTts, env, fetchFn);
