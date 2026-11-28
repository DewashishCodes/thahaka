// Every tunable number from docs/PRD.md lives here. PRD values are the defaults.
// Section references (§) point at the PRD.

/** §6 Step 3: room check */
export const ROOM = {
  checkSec: 10,
  /** Baseline below this is "Room: OK", otherwise "Room: noisy" (dBFS). */
  noisyBaselineDb: -40,
} as const;

/** §6 Step 4 and §8: recording */
export const RECORDER = {
  /** MediaRecorder timeslice; each chunk is written to IndexedDB. */
  chunkSec: 5,
  countdownSec: 3,
  /** Auto-stop after this long with no speech-level audio. */
  autoStopSilenceSec: 90,
  /** "Phone door hai": speech RMS < baseline + tooFarDbAbove during the first tooFarWindowSec. */
  tooFarWindowSec: 30,
  tooFarDbAbove: 6,
  /** "Too loud": more than clipFraction of samples at |x| > clipLevel over clipWindowSec. */
  clipLevel: 0.99,
  clipFraction: 0.01,
  clipWindowSec: 5,
  /** Too-far banner only checks after this many seconds, and looks back this far. */
  tooFarGraceSec: 5,
  tooFarLookbackSec: 5,
  /** Level sampling interval for meters, banners and auto-stop. */
  levelIntervalMs: 100,
  /** Live meter: dB above baseline that fills the bar, and EMA smoothing (0..1, higher = snappier). */
  meterRangeDb: 30,
  meterSmoothing: 0.3,
  /** Floor for dBFS of digital silence. */
  silenceFloorDb: -100,
} as const;

/** §7.1: laughter detection */
export const LAUGHS = {
  /** 'yamnet' | 'energy' (energy-only fallback, Phase 2). */
  detector: 'yamnet' as 'yamnet' | 'energy',
  sampleRate: 16_000,
  sliceSec: 30,
  sliceOverlapSec: 1,
  frameSec: 0.96,
  hopSec: 0.48,
  laughScoreMin: 0.6,
  uncertainScoreMin: 0.4,
  /** Laugh/uncertain frames must be at least this many dB above the room baseline. */
  dbAboveRoom: 6,
  applauseScoreMin: 0.5,
  mergeGapSec: 0.5,
  minEventSec: 0.5,
  /** Energy-only fallback: frames this far above the room count as (uncertain) laughter. */
  energyDbAbove: 12,
  laughClasses: ['Laughter', 'Giggle', 'Snicker', 'Belly laugh', 'Chuckle, chortle', 'Baby laughter'],
  applauseClasses: ['Applause', 'Cheering'],
  speechClass: 'Speech',
} as const;

/** §7.1: strength by duration (seconds). Big is > laughMaxSec or any applause. */
export const STRENGTH = {
  chuckleMaxSec: 1,
  laughMaxSec: 3,
} as const;

/** §7.2: chunking for transcription */
export const CHUNKS = {
  pauseSpeechMax: 0.3,
  pauseDbAbove: 3,
  pauseMinSec: 0.4,
  /** Under Bodhan's 30 s per-request limit. */
  maxSec: 28,
  /** Skip a chunk when more than this fraction is laughter or silence. */
  skipFraction: 0.7,
  concurrency: 2,
  maxRetries: 3,
  wavSampleRate: 16_000,
} as const;

/** §7.3: joke segmentation */
export const SEGMENTER = {
  /** Punchline = last segment ending within this many seconds before the laugh. */
  punchlineWindowSec: 2,
  /** Laughs closer than this with no speech between merge into one joke (tag laugh). */
  tagLaughGapSec: 4,
  titleWords: 4,
  llmTitleMinWords: 2,
  llmTitleMaxWords: 4,
} as const;

/** §7.4: metrics */
export const METRICS = {
  peakDbClamp: 20,
  peakDbDivisor: 10,
  deadZoneSec: 45,
  lowConfidenceCrowd: 8,
  lowConfidenceMinLaughs: 3,
} as const;

/** §6 Step 6: spoken debrief */
export const DEBRIEF = {
  maxSecAfterStop: 60,
  browserVoiceLangs: ['hi-IN', 'en-IN'],
} as const;

/** §6 Step 2: voice setup */
export const SETUP = {
  crowdMin: 1,
  crowdMax: 100,
} as const;

/** §6 Step 8: voice edits */
export const COMMANDS = {
  speechLang: 'hi-IN',
  /** Ambiguous if the LLM's top two options are within this confidence. */
  ambiguousDelta: 0.15,
  undoSec: 10,
  tags: ['rewrite', 'keep', 'cut', 'new'],
} as const;

/** §6 Step 9: across nights (stretch) */
export const NIGHTS = {
  trigramSimilarityMin: 0.8,
  strongMedianMin: 1.2,
  weakMedianMax: 0.6,
  weakMinRooms: 3,
} as const;

/** §9: provider limits */
export const PROVIDERS = {
  bodhanMaxSec: 30,
  groqMaxBytes: 25 * 1024 * 1024,
} as const;
