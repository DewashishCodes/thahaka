// UI and spoken strings. PRD §6 strings are copied exactly; the rest follow their tone.

/** Seconds -> "m:ss" (e.g. 75 -> "1:15"). */
export function mmss(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

export const S = {
  appName: 'Thahaka',
  appNameHi: 'ठहाका',

  // Step 1: Home
  recordSet: 'Record a set',
  demoSet: 'Demo set',
  sampleData: 'Sample data',
  pastSets: 'Past sets',
  noSetsYet: 'Abhi tak koi set nahi. Pehla set record karo!',
  keyNotSet: 'key not set',
  chipTranscription: 'Transcription',
  chipJokes: 'Jokes AI',
  chipVoice: 'Debrief voice',
  browserVoice: 'browser',

  // Step 2: Voice setup
  setupTitle: 'Aaj ka set',
  setupHint: '🎤 daba ke bolo: venue, area, kitne log, kaunsi language. Galti ho toh dobara bolo ("crowd bees hai") ya tap karke badlo.',
  setupMic: 'Venue, crowd batao',
  setupConfirmTail: 'Phone ko stage ki taraf rakho.',
  setupNotUnderstood: "Samjha nahi. Bolo jaise: 'Canvas, Bandra, 15 log, Hinglish'.",

  // Step 3: Room check
  roomOk: 'Room: OK',
  roomNoisy: 'Room: noisy',
  roomChecking: 'Room check… 10 seconds chup raho',
  skip: 'Skip',
  micOpening: 'Mic khol rahe hain…',

  // Step 4: Record
  start: 'START',
  stop: 'STOP',
  saving: 'Save ho raha hai…',
  phoneTooFar: 'Phone door hai, paas rakho.',
  tooLoud: 'Too loud, phone mic se door karo.',

  // §8 Mic permission denied
  micDeniedTitle: 'Mic ki permission chahiye',
  micDeniedBody: 'Set sunne ke liye Thahaka ko mic chahiye. Recording aapke browser mein hi save hoti hai.',
  micStepsDesktop: ['Address bar mein site icon (🔒 ya ⚙) dabao', 'Microphone → Allow', 'Page reload karo'],
  micStepsAndroid: ['Chrome ⋮ menu → Settings → Site settings → Microphone', 'Is site ko Allow karo', 'Wapas aao aur reload karo'],
  micNotFound: 'Koi mic nahi mila. Mic lagao ya headphones nikaalo, phir reload karo.',
  micUnsupported: 'Is browser mein recording nahi chalegi. Chrome use karo.',
  micOtherError: 'Mic nahi khula. Doosre apps mein mic band karo aur dobara try karo.',
  tryAgain: 'Dobara try karo',
  openDemo: 'Tab tak Demo set dekho',

  // Set page (Phase 1)
  setNotFound: 'Set nahi mila.',
  demoReportSoon: 'Full demo report coming in Phase 4',

  // Step 5: Analyse
  stepLaughs: 'Laughs dhoondh rahe hain…',
  stepTranscribe: 'Transcribe ho raha hai…',
  stepJokes: 'Jokes alag kar rahe hain…',
  stepDone: 'Done',
  transcriptUnavailable: 'Transcript unavailable (key not set)',

  // Step 6: Debrief
  replay: '▶ Replay',
  stopSpeaking: '■ Stop',
  browserVoiceNote: 'browser voice',
  noDeadZone: 'Koi dead zone nahi, badhiya.',

  // Step 7: Report
  strength: { Chuckle: 'Chuckle', Laugh: 'Laugh', Big: 'Big' },
  lowConfidence: 'Low confidence, small room',
  notApplicable: 'n/a',
  noJokes: 'Koi joke nahi mila: is set mein koi laugh detect nahi hua.',
  transcribeNow: 'Ab transcribe karo',
  badJokeOrBadRoom: 'Bad joke ya bad room?',
  roomRelativeHelp:
    'Room-relative = is joke ke laughs ÷ aaj raat ke median joke ke laughs. 1.0 matlab is room ke hisaab se average. ' +
    '1 se upar: joke ne room ko beat kiya. Score kam par room-relative 1 ke aas-paas? Toh room thanda tha, joke nahi. ' +
    'Kai raaton tak 1 se neeche? Toh joke pe kaam karo.',
  crowdWork: 'Crowd work',
  editSetInfo: '✎ Venue / crowd',
  uncertainLaughs: 'uncertain laughs',

  // Step 8: Voice edits
  commandNotUnderstood: "Samjha nahi. Bolo jaise: 'joke 3 ka naam … rakho'.",
  voiceNeedsChrome: 'Voice commands need Chrome',
  holdToTalk: 'Daba ke bolo',
  listening: 'Sun raha hoon…',
  typeInstead: 'Type karo',
  send: 'Bhejo',
  speechMicBlocked: 'Mic blocked hai. Address bar se mic Allow karo, ya type karo.',
  speechNetwork: 'Speech service tak nahi pahunch paaye. Type karke try karo.',
  speechNothingHeard: 'Kuch suna nahi. Button daba ke rakho aur bolo.',
  undo: 'Undo',
  undone: 'Undo ho gaya.',
  cancelled: 'Theek hai, kuch nahi badla.',
  yes: 'Haan',
  no: 'Nahi',
  yesOrNo: 'Haan ya nahi?',
  whichOne: 'Kaunsa matlab tha?',
  voiceHelpTitle: 'Voice commands ?',
  wordFix: '✎ Word fix',

  // Step 9: Across nights
  verdictStrong: 'Strong joke',
  verdictWeak: 'Weak joke',
  verdictRoom: 'Room-dependent',

  // §8 failure handling
  processingWhenOnline: 'Processing when online',
  offlineSaved: 'Set phone mein save hai. Internet aate hi analysis apne aap shuru hoga.',
  someUntranscribed: (n: number) => `${n} hisse transcribe nahi ho paaye.`,
  retryTranscribe: 'Dobara transcribe karo',
  recoverPrompt: 'Last set recover karein?',
  recoverYes: 'Haan, recover karo',
  recoverNo: 'Nahi, delete karo',
} as const;

/** Step 1 chip, e.g. "Transcription: Bodhan ✓" or "Transcription: key not set". */
export function chip(label: string, provider: string | null): string {
  return `${label}: ${provider ? `${provider} ✓` : S.keyNotSet}`;
}

/** Step 2, e.g. "Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho." Missing fields are skipped. */
export function setupConfirm(venue?: string, crowdSize?: number, languages: string[] = []): string {
  const parts = [venue, crowdSize ? `${crowdSize} log` : undefined, languages.join(', ') || undefined];
  const head = parts.filter(Boolean).join(', ');
  return head ? `${head}. ${S.setupConfirmTail}` : S.setupConfirmTail;
}

/** Step 6 dead-zone line. */
export function deadZoneLine(zone: { start: number; duration: number } | null): string {
  return zone ? `Dead zone ${mmss(zone.start)} pe, ${Math.round(zone.duration)} seconds bina laugh.` : S.noDeadZone;
}

/** Step 6 debrief template. */
export function debrief(p: {
  jokes: number;
  lpm: number;
  bestTitle: string;
  bestDur: number;
  deadZone: { start: number; duration: number } | null;
}): string {
  return `${p.jokes} jokes, ${p.lpm.toFixed(1)} laughs per minute. Sabse bada laugh: ${p.bestTitle}, ${Math.round(p.bestDur)} seconds. ${deadZoneLine(p.deadZone)}`;
}

/** Step 8 destructive-action confirmations. */
export const confirmMerge = (a: number, b: number) => `Joke ${a} aur ${b} merge karun? Haan ya nahi?`;
export const confirmDelete = (n: number) => `Joke ${n} hata dun? Haan ya nahi?`;

/** §7.3 fallback title when there is no transcript. */
export const untitledJoke = (n: number, startSec: number) => `Joke ${n} (${mmss(startSec)})`;
