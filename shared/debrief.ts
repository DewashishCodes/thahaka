// PRD §6 Step 6: the spoken debrief, built from shared/metrics summarize().
import type { SetSummary } from './metrics';
import { debrief } from './strings';

/** The debrief text for a set. The dead zone named is the longest one. With no laughs, the best-laugh part is left out. */
export function debriefFor(summary: Pick<SetSummary, 'jokeCount' | 'laughsPerMinute' | 'best' | 'deadZones'>): string {
  const zone = summary.deadZones.reduce<SetSummary['deadZones'][number] | null>((a, z) => (!a || z.duration > a.duration ? z : a), null);
  const text = debrief({
    jokes: summary.jokeCount,
    lpm: summary.laughsPerMinute,
    bestTitle: summary.best?.title ?? '',
    bestDur: summary.best?.laughSec ?? 0,
    deadZone: zone,
  });
  return summary.best ? text : text.replace(/ Sabse bada laugh: , 0 seconds\./, '');
}

/** Splits text into sentences for TTS (Bodhan takes 1–2 sentences per request). Keeps "4.5" and "m:ss" intact. */
export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?।])\s+(?=\S)/u)
    .map((s) => s.trim())
    .filter(Boolean);
}
