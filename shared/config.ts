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
  /** Live laugh moments on the record screen (energy only, rough): meter at least this high for liveLaughMinSec. */
  liveLaughMeter: 0.55,
  liveLaughMinSec: 0.5,
  /** Quiet gap needed before the next live laugh moment counts. */
  liveLaughGapSec: 1,
  /** Seconds of history in the record screen's scrolling waveform. */
  liveWaveSec: 12,
  /** Laugh meter zones (0..1): chuckle, laugh (same as liveLaughMeter), big. Below the first is quiet. */
  meterZones: [0.3, 0.55, 0.8] as readonly number[],
  meterSegments: 24,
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

/** Report waveform: the set as an audio waveform, one bar per slice of time. */
export const WAVEFORM = {
  reportBars: 80,
  cardBars: 64,
  /** A laugh this long (or louder than peakDbClamp) draws at full height. */
  fullLaughSec: 4,
  minAmp: 0.05,
  /** Real peaks are scaled so this percentile of the set reaches full height (one spike shouldn't flatten the rest). */
  normPercentile: 0.98,
  /** ...and this percentile sits at the bottom, so heavily compressed audio doesn't draw as a solid wall. */
  floorPercentile: 0.1,
} as const;

/** Report playback: tapping a joke starts this long before its first laugh (never before the joke itself). */
export const PLAYBACK = {
  leadInSec: 8,
} as const;

/** §6 Step 6: spoken debrief */
export const DEBRIEF = {
  maxSecAfterStop: 60,
} as const;

/** §6 Step 2: voice setup */
export const SETUP = {
  crowdMin: 1,
  crowdMax: 100,
} as const;

/** §6 Step 8: voice edits */
export const COMMANDS = {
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

/**
 * §9: provider endpoints, models, limits and list prices. Verified against the live docs on 28 Nov 2026:
 * console.bodhan.ai/api-docs, docs.sarvam.ai (speech-to-text, pricing), console.groq.com/docs (speech-to-text, rate-limits).
 */
export const PROVIDERS = {
  bodhan: {
    sttUrl: 'https://api.bodhan.ai/v1/audio/transcriptions',
    transliterateUrl: 'https://api.bodhan.ai/transliterate',
    model: 'indic-transcribe',
    language: 'hi',
    maxSec: 30,
    /** PRD §9 (₹0.10/min, billed per second); not on the docs page. */
    inrPerMin: 0.1,
    /** TTS (verified in the docs 28 Nov 2026): JSON in, 24 kHz mono WAV out, 1–2 sentences per request. */
    ttsUrl: 'https://api.bodhan.ai/v1/audio/speech',
    ttsModel: 'indic-speak',
    ttsVoices: ['Kavya', 'Suhani', 'Amit'],
    ttsDefaultVoice: 'Kavya',
    ttsStyle: 'happy',
    ttsLang: 'hi',
    /** Longest text accepted by /api/tts (a sentence or two). */
    ttsMaxChars: 300,
  },
  sarvam: {
    sttUrl: 'https://api.sarvam.ai/speech-to-text',
    /** saaras:v3 is "legacy; use saaras:v4" per the docs. */
    model: 'saaras:v4',
    /** "translit" returns Latin/Roman script directly. */
    mode: 'translit',
    language: 'hi-IN',
    maxSec: 30,
    maxKeyterms: 50,
    maxKeytermChars: 64,
    inrPerMin: 0.49,
  },
  groq: {
    sttUrl: 'https://api.groq.com/openai/v1/audio/transcriptions',
    model: 'whisper-large-v3',
    /** Whisper prompt limit is 224 tokens; keep the hint well under that. */
    maxPromptChars: 600,
    maxBytes: 25 * 1024 * 1024,
    /** $0.111 per audio hour, each request billed as at least 10 s. */
    usdPerHour: 0.111,
    minBilledSec: 10,
  },
  /** Used when a 429/5xx has no retry-after header. */
  defaultRetryAfterSec: 2,
  /** Max upload to /api/transcribe: a 28 s 16 kHz PCM16 WAV is ~0.9 MB. */
  maxUploadBytes: 4 * 1024 * 1024,
  requestTimeoutMs: 30_000,
} as const;

/**
 * §7.3 LLM refinement (Groq chat). Verified 28 Nov 2026: the Llama ids are past their 16 Aug 2026 shutdown on
 * Groq's deprecations page; openai/gpt-oss-20b is production with JSON Object and JSON Schema modes.
 */
export const LLM = {
  chatUrl: 'https://api.groq.com/openai/v1/chat/completions',
  defaultModel: 'openai/gpt-oss-20b',
  maxCompletionTokens: 4096,
  /** Request size caps for /api/segment. */
  maxSegments: 400,
  maxLaughs: 300,
  maxTextChars: 2000,
} as const;

/** Rough INR per USD for cost estimates in the Lab. */
export const USD_TO_INR = 84;
