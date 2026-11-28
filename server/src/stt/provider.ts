import { PROVIDERS } from '@thahaka/shared/config';
import type { SttProviderName } from '@thahaka/shared/types';

export type FetchFn = typeof fetch;

/** A provider call failed. retryAfterSec is set only when retrying makes sense (429, 5xx, timeout). */
export class ProviderError extends Error {
  constructor(
    public status: number,
    message: string,
    public retryAfterSec?: number,
  ) {
    super(message);
  }
}

export interface SttOptions {
  /** Vocabulary hint: venue, joke titles, fixed words (PRD §7.5). */
  vocab: string[];
}

export interface SttResult {
  text: string;
  /** True when the provider already returns Roman script (Sarvam translit mode). */
  roman: boolean;
}

export interface SttProvider {
  name: SttProviderName;
  keyEnv: string;
  transcribe(wav: Blob, opts: SttOptions, key: string, fetchFn?: FetchFn): Promise<SttResult>;
}

/** POSTs to a provider and returns parsed JSON, or throws ProviderError with retry info. */
export async function postJson<T>(fetchFn: FetchFn, url: string, init: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetchFn(url, { ...init, method: 'POST', signal: AbortSignal.timeout(PROVIDERS.requestTimeoutMs) });
  } catch (err) {
    // Network error or timeout: worth one more try.
    throw new ProviderError(504, `Request failed: ${(err as Error).message}`, PROVIDERS.defaultRetryAfterSec);
  }
  if (res.ok) return (await res.json()) as T;
  const body = (await res.text().catch(() => '')).slice(0, 300);
  const retryable = res.status === 429 || res.status >= 500;
  throw new ProviderError(res.status, `HTTP ${res.status}: ${body}`, retryable ? parseRetryAfter(res.headers.get('retry-after')) : undefined);
}

/** retry-after is seconds or an HTTP date; falls back to the default. */
export function parseRetryAfter(value: string | null): number {
  if (value) {
    const secs = Number(value);
    if (Number.isFinite(secs) && secs >= 0) return Math.ceil(secs);
    const date = Date.parse(value);
    if (Number.isFinite(date)) return Math.max(0, Math.ceil((date - Date.now()) / 1000));
  }
  return PROVIDERS.defaultRetryAfterSec;
}

export const hasDevanagari = (s: string) => /[ऀ-ॿ]/.test(s);
