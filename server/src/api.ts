// The whole /api surface as one web-standard handler: used by the Express server (Docker) and the Cloudflare Worker.
import { handleCommand } from './command';
import { getHealth } from './health';
import { json, type Env } from './http';
import { handleSegment } from './segment';
import type { FetchFn } from './stt/provider';
import { handleTranscribe } from './transcribe';
import { handleTts } from './tts';

type Handler = (req: Request, env: Env, fetchFn?: FetchFn) => Promise<Response>;

export const POST_ROUTES: Record<string, Handler> = {
  '/api/transcribe': handleTranscribe,
  '/api/segment': handleSegment,
  '/api/command': handleCommand,
  '/api/tts': handleTts,
};

export async function handleApi(req: Request, env: Env, fetchFn: FetchFn = fetch): Promise<Response> {
  const { pathname } = new URL(req.url);
  if (pathname === '/api/health' && (req.method === 'GET' || req.method === 'HEAD')) return json(200, getHealth(env));
  const post = POST_ROUTES[pathname];
  if (post && req.method === 'POST') return post(req, env, fetchFn);
  return json(404, { error: 'not_found' });
}
