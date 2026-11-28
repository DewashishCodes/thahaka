import type { ChunkPlan } from './chunker';
import { PROVIDERS, USD_TO_INR } from './config';
import type { SttProviderName } from './types';

/** Estimated ₹ for the chunks actually sent (skipped chunks are free). Groq bills each request as at least 10 s. */
export function estimateSttInr(provider: SttProviderName, plans: ChunkPlan[]): number {
  const sent = plans.filter((p) => !p.skip).map((p) => p.end - p.start);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  if (provider === 'groq') {
    const g = PROVIDERS.groq;
    return (sum(sent.map((s) => Math.max(s, g.minBilledSec))) / 3600) * g.usdPerHour * USD_TO_INR;
  }
  return (sum(sent) / 60) * PROVIDERS[provider].inrPerMin;
}
