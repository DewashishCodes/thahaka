// Cloudflare Worker entry (deploy/cloudflare branch). Static files (client/dist) come from Workers Static Assets with
// SPA fallback; only /api/* runs here (wrangler.jsonc: run_worker_first). Keys are Worker secrets, never in the bundle.
import { handleApi } from './api';
import type { Env } from './http';

interface AssetsBinding {
  fetch(request: Request): Promise<Response>;
}
type WorkerEnv = Env & { ASSETS?: AssetsBinding };

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/api/')) {
      const vars: Env = {};
      for (const [k, v] of Object.entries(env)) if (typeof v === 'string') vars[k] = v;
      return handleApi(request, vars);
    }
    return env.ASSETS ? env.ASSETS.fetch(request) : new Response('Not found', { status: 404 });
  },
};
