// Web-standard request/response helpers shared by the Express server (Docker) and the Cloudflare Worker.

/** Environment variables (process.env under Node, bindings under Workers). */
export type Env = Record<string, string | undefined>;

export function json(status: number, body: unknown, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
}

/** Parses a JSON body up to `limit` bytes; null when missing, too large or not JSON. */
export async function readJson(req: Request, limit: number): Promise<unknown | null> {
  const text = await req.text().catch(() => '');
  if (!text || text.length > limit) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
