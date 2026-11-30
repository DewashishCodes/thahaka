// Data model from PRD §10 (stored in Dexie). Times are seconds from set start.
// `ComedySet` is the PRD's `Set`, renamed so it doesn't shadow the built-in Set.

export type SetStatus = 'recording' | 'pending' | 'analysing' | 'ready' | 'error';
export type SttProviderName = 'bodhan' | 'sarvam' | 'groq';
export type Strength = 'Chuckle' | 'Laugh' | 'Big';
export type JokeTag = 'rewrite' | 'keep' | 'cut' | 'new';

export interface ComedySet {
  id: string;
  /** Epoch ms. */
  createdAt: number;
  venue?: string;
  area?: string;
  crowdSize?: number;
  languages: string[];
  durationSec: number;
  roomBaselineDb: number;
  status: SetStatus;
  sttProvider?: SttProviderName;
  isDemo: boolean;
}

/** Raw MediaRecorder chunk. */
export interface Chunk {
  setId: string;
  seq: number;
  blob: Blob;
}

export interface Laugh {
  id: string;
  setId: string;
  start: number;
  end: number;
  peakDbAboveRoom: number;
  meanScore: number;
  kind: 'laugh' | 'applause';
  uncertain: boolean;
  /** null = not reviewed, true = confirmed real, false = rejected. */
  confirmed: boolean | null;
}

export interface Segment {
  id: string;
  setId: string;
  start: number;
  end: number;
  text: string;
  textRoman?: string;
  status: 'ok' | 'untranscribed' | 'skipped';
}

export interface Joke {
  id: string;
  setId: string;
  index: number;
  title: string;
  start: number;
  end: number;
  setupText: string;
  punchlineText: string;
  laughIds: string[];
  score: number;
  /** null when the night's median is 0 ("n/a"). */
  roomRelative: number | null;
  strength: Strength;
  isCrowdWork: boolean;
  tags: JokeTag[];
  notes: string[];
  matchKey: string;
}

/** Per-set laugh analysis output, kept so the Lab and later phases (chunking) don't rerun the model. */
export interface Analysis {
  setId: string;
  detector: 'yamnet' | 'energy';
  /** TF.js backend used (webgl, cpu); empty for energy-only. */
  backend: string;
  /** Baseline used for the dB gate. */
  baselineDb: number;
  durationSec: number;
  hopSec: number;
  /** One per hop: laugh/applause/speech scores and frame dBFS. */
  frames: { laugh: number; applause: number; speech: number; db: number }[];
  /** Max |sample| per 1/peaksPerSec seconds, for drawing the waveform. */
  peaks: number[];
  peaksPerSec: number;
  analysedAt: number;
  /** Wall-clock analysis time, ms. */
  tookMs: number;
}

export interface Vocab {
  term: string;
  /** Epoch ms. */
  addedAt: number;
}

/** Shape of client/public/demo/demo-set.json (PRD §13). */
export interface DemoBundle {
  /** Bump when the bundle changes so browsers re-seed it. */
  version: string;
  /** Shown on the demo card, e.g. "Sample data" or a performer credit. */
  label: string;
  /** Part of the label shown as a link, e.g. the performer's name to their channel. */
  labelLink?: { text: string; url: string };
  /** Path of the demo recording under client/public, e.g. /demo/demo-set.ogg. */
  audio?: string;
  /** Laugh analysis (frames + waveform peaks) so the demo draws a waveform. */
  analysis?: Omit<Analysis, 'setId'>;
  set: ComedySet;
  laughs: Laugh[];
  segments: Segment[];
  jokes: Joke[];
}

/** POST /api/transcribe success response. */
export interface TranscribeResponse {
  text: string;
  /** Roman-script text when `text` is Devanagari and transliteration ran. */
  textRoman?: string;
  provider: SttProviderName;
  ms: number;
}

/**
 * POST /api/transcribe error body. Retryable errors (429, provider 5xx, timeouts) carry a Retry-After header;
 * anything without one should not be retried.
 */
export interface TranscribeError {
  error: 'key_not_set' | 'bad_request' | 'rate_limited' | 'provider_error';
  provider?: SttProviderName;
  detail?: string;
}

/** GET /api/health response (PLAN Phase 0, task 3). */
export interface Health {
  stt: Record<SttProviderName, boolean>;
  llm: boolean;
  tts: boolean;
  sttDefault: SttProviderName;
}
