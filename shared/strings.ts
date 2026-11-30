// UI and spoken strings in three languages. English is the default; Hinglish keeps the PRD §6 strings exactly;
// Hindi is Devanagari. Voice commands are understood in every language (shared/commands.ts), whatever is shown.

export type Locale = 'en' | 'hi' | 'hinglish';
export const LOCALES: { id: Locale; label: string }[] = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी' },
  { id: 'hinglish', label: 'Hinglish' },
];

/** Seconds -> "m:ss" (e.g. 75 -> "1:15"). */
export function mmss(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

type Zone = { start: number; duration: number } | null;

const EN = {
  appName: 'Thahaka',
  appNameHi: 'ठहाका',
  language: 'Language',
  /** BCP-47 tags: speech recognition, then preferred voices for speaking. */
  speechLang: 'en-IN',
  voiceLangs: ['en-IN', 'en-GB', 'en-US'],
  ttsLang: 'en' as 'en' | 'hi',

  // Home
  recordSet: 'Record a set',
  demoSet: 'Demo set',
  sampleData: 'Sample data',
  pastSets: 'Past sets',
  noSetsYet: 'No sets yet. Record your first one.',
  keyNotSet: 'key not set',
  chipTranscription: 'Transcription',
  chipJokes: 'Joke AI',
  chipVoice: 'Debrief voice',
  browserVoice: 'browser',
  untitledSet: 'Untitled set',
  heroTitle: 'Hear how your set really went.',
  heroBody: 'Record your set. Thahaka finds every laugh, splits the jokes, and tells you what landed and where the room went quiet.',

  // Voice setup
  setupTitle: "Tonight's set",
  setupHint: 'Tap the mic and say the venue, area, crowd size and language. Say it again to correct a field, or tap a field to edit.',
  setupMic: 'Tap and describe the set',
  setupPlaceholder: 'Canvas, Bandra, 15 people, Hinglish',
  fieldVenue: 'Venue',
  fieldArea: 'Area',
  fieldCrowd: 'Crowd',
  fieldLanguage: 'Language',
  heard: 'Heard',
  people: (n: number) => `${n} people`,
  setupConfirmTail: 'Point the phone at the stage.',
  setupNotUnderstood: "Didn't catch that. Try: 'Canvas, Bandra, 15 people, Hinglish'.",

  // Room check
  roomOk: 'Room: OK',
  roomNoisy: 'Room: noisy',
  roomChecking: 'Checking the room… stay quiet for 10 seconds',
  skip: 'Skip',
  ready: 'Ready?',
  micLevel: 'Mic level',
  baselineSkipped: 'Baseline: the first 10 seconds of the set',
  micOpening: 'Opening the mic…',

  // Record
  start: 'START',
  stop: 'STOP',
  recording: 'Recording',
  laughMeter: 'Laugh meter',
  laughMoments: 'laugh moments',
  elapsed: 'Elapsed time',
  getReady: 'Get ready',
  tapToFinish: 'Tap to finish the set',
  saving: 'Saving…',
  phoneTooFar: 'Phone is too far. Move it closer.',
  tooLoud: 'Too loud. Move the phone away from the speaker.',

  // Mic permission
  micDeniedTitle: 'Thahaka needs your microphone',
  micDeniedBody: 'To hear your set, Thahaka needs the mic. Recordings stay in your browser.',
  micStepsDesktop: ['Click the site icon (🔒 or ⚙) in the address bar', 'Microphone → Allow', 'Reload the page'],
  micStepsAndroid: ['Chrome ⋮ menu → Settings → Site settings → Microphone', 'Allow this site', 'Come back and reload'],
  micNotFound: 'No microphone found. Connect one, or unplug headphones, then reload.',
  micUnsupported: "Recording doesn't work in this browser. Please use Chrome.",
  micOtherError: "The mic didn't open. Close other apps using it and try again.",
  tryAgain: 'Try again',
  openDemo: 'Open the demo set meanwhile',

  // Set page
  setNotFound: 'Set not found.',
  analysisFailed: 'Analysis failed.',
  retry: 'Retry',
  exportDemo: 'Export for demo (consented sets only)',

  // Analysis progress
  stepLaughs: 'Finding laughs…',
  stepTranscribe: 'Transcribing…',
  stepJokes: 'Splitting into jokes…',
  stepDone: 'Done',
  transcriptUnavailable: 'Transcript unavailable (key not set)',
  transcriptFailed: 'Transcript unavailable',

  // Debrief
  debrief: 'Debrief',
  replay: '▶ Play debrief',
  stopSpeaking: '■ Stop',
  bodhanVoiceNote: 'Bodhan voice',
  browserVoiceNote: 'browser voice',
  noDeadZone: 'No dead zones. Nice.',
  deadZoneLine: (at: string, sec: number) => `Dead zone at ${at}, ${sec} seconds without a laugh.`,
  debriefHead: (jokes: number, lpm: string) => `${jokes} jokes, ${lpm} laughs per minute.`,
  debriefBest: (title: string, sec: number) => `Biggest laugh: ${title}, ${sec} seconds.`,

  // Report
  duration: 'Duration',
  jokes: 'Jokes',
  laughsPerMin: 'laughs / min',
  deadZones: 'dead zones',
  crowd: 'Crowd',
  bestJoke: 'Best joke',
  laugh: 'Laugh',
  score: 'Score',
  roomRelative: 'Room-relative',
  timeline: 'Laugh line',
  flatline: (sec: number) => `flatline · ${sec} s`,
  tapAPeak: 'Tap a peak or a joke to hear it.',
  strength: { Chuckle: 'Chuckle', Laugh: 'Laugh', Big: 'Big!' } as Record<'Chuckle' | 'Laugh' | 'Big', string>,
  lowConfidence: 'Low confidence, small room',
  notApplicable: 'n/a',
  noJokes: 'No jokes found: no laughs were detected in this set.',
  transcribeNow: 'Transcribe now',
  badJokeOrBadRoom: 'Bad joke or bad room?',
  roomRelativeHelp:
    "Room-relative = this joke's laughs ÷ tonight's median joke. 1.0 is average for this room. " +
    'Above 1: the joke beat the room. Low score but room-relative near 1? The room was cold, not the joke. ' +
    'Below 1 across several nights? Work on the joke.',
  crowdWork: 'Crowd work',
  editSetInfo: '✎ Venue / crowd',
  uncertainLaughs: 'unsure laughs',
  save: 'Save',
  cancel: 'Cancel',

  // Transcript
  transcript: 'Transcript',
  originalScript: 'Original script',
  roman: 'Roman',
  untranscribed: '(untranscribed)',
  wordFix: '✎ Fix a word',
  wordFixHint: 'Tap the wrong word, then hold the mic and say the right one.',
  wordPicked: (w: string) => `Selected “${w}”. Now say the right word, e.g. “it should be chai-wala”.`,

  // Voice edits
  commandNotUnderstood: "Didn't catch that. Try: 'rename joke 3 to …'.",
  voiceNeedsChrome: 'Voice commands need Chrome',
  holdToTalk: 'Tap to talk',
  listening: 'Listening…',
  tapToStop: 'Tap to stop',
  speakNow: 'Go ahead, I’m listening…',
  speechOther: 'Voice input stopped unexpectedly. Try again, or type instead.',
  typeInstead: 'Type instead',
  send: 'Send',
  commandPlaceholder: 'Rename joke 3 to Auto driver',
  thinking: 'thinking…',
  speechMicBlocked: 'The mic is blocked. Allow it from the address bar, or type instead.',
  speechNetwork: "Couldn't reach the speech service. Try typing instead.",
  speechNothingHeard: 'Nothing heard. Keep holding the button while you speak.',
  undo: 'Undo',
  undone: 'Undone.',
  cancelled: 'OK, nothing changed.',
  yes: 'Yes',
  no: 'No',
  yesOrNo: 'Yes or no?',
  whichOne: 'Which did you mean?',
  voiceHelpTitle: 'Voice commands',
  voiceHelpFoot: 'Hindi and Hinglish work too: “Joke 3 ka naam auto wala rakho”, “जोक 3 का नाम ऑटो वाला रखो”. “This joke” means the one playing.',
  voiceExamples: [
    ['Rename', 'Rename joke 3 to Bangalore traffic'],
    ['Merge', 'Merge 5 and 6'],
    ['Tag', 'Tag joke 7 as rewrite (rewrite / keep / cut / new)'],
    ['Note', 'Note for joke 2: cut the second line'],
    ['Laughs', 'The laugh in joke 4 was real / fake'],
    ['Fix a word', 'Tap ✎ Fix a word, tap the word, say “it should be chai-wala”'],
    ['Debrief', 'Replay the debrief'],
    ['Delete', 'Delete joke 9'],
    ['Yes / no', 'Merge and delete always ask first'],
  ] as [string, string][],
  confirmMerge: (a: number, b: number) => `Merge jokes ${a} and ${b}? Yes or no?`,
  confirmDelete: (n: number) => `Delete joke ${n}? Yes or no?`,
  describe: {
    rename: (n: number, t: string) => `Rename joke ${n}: ${t}`,
    merge: (a: number, b: number) => `Merge jokes ${a} and ${b}`,
    tag: (n: number, t: string) => `Joke ${n}: #${t}`,
    note: (n: number, t: string) => `Note on joke ${n}: ${t}`,
    confirmLaugh: (n: number, real: boolean) => `Joke ${n}: laugh was ${real ? 'real' : 'fake'}`,
    fixWord: (w: string) => `Correct word: ${w}`,
    replay: () => 'Replay the debrief',
    delete: (n: number) => `Delete joke ${n}`,
  },
  done: {
    renamed: (n: number, t: string) => `Joke ${n} is now “${t}”.`,
    tagged: (n: number, t: string) => `Tagged joke ${n} #${t}.`,
    noted: (n: number) => `Note saved on joke ${n}.`,
    laughs: (n: number, count: number, real: boolean) => `Joke ${n}: ${count} laugh${count === 1 ? '' : 's'} ${real ? 'confirmed' : 'rejected'}. Scores updated.`,
    merged: (a: number, b: number) => `Jokes ${a}–${b} are now one joke.`,
    deleted: (n: number) => `Deleted joke ${n}.`,
    fixed: (from: string, to: string) => `“${from}” → “${to}”. Added to the vocabulary.`,
    replay: 'Replaying the debrief.',
  },
  err: {
    noJoke: (n: number) => `There's no joke ${n}.`,
    noLaughs: (n: number) => `Joke ${n} has no laughs.`,
    pickWord: 'First tap ✎ Fix a word, then tap the wrong word.',
    noLine: "Couldn't find that line.",
    noWord: "Couldn't find that word.",
    failed: (m: string) => `That didn't work: ${m}`,
  },

  // Across nights
  verdictStrong: 'Strong joke',
  verdictWeak: 'Weak joke',
  verdictRoom: 'Room-dependent',

  // Failure handling
  processingWhenOnline: 'Processing when online',
  offlineSaved: "The set is saved on this phone. Analysis starts as soon as you're back online.",
  someUntranscribed: (n: number) => `${n} part${n === 1 ? '' : 's'} couldn't be transcribed.`,
  retryTranscribe: 'Transcribe again',
  recoverPrompt: 'Recover your last set?',
  recoverYes: 'Yes, recover it',
  recoverNo: 'No, delete it',
};

export type Strings = typeof EN;

const HINGLISH: Strings = {
  ...EN,
  speechLang: 'hi-IN',
  voiceLangs: ['hi-IN', 'en-IN'],
  ttsLang: 'hi',
  noSetsYet: 'Abhi tak koi set nahi. Pehla set record karo!',
  chipJokes: 'Jokes AI',
  heroTitle: 'Set kaisa gaya, sach mein suno.',
  heroBody: 'Set record karo. Thahaka har laugh pakadta hai, jokes alag karta hai, aur batata hai kya chala aur kahan room thanda tha.',
  setupTitle: 'Aaj ka set',
  setupHint: 'Mic tap karke bolo: venue, area, kitne log, kaunsi language. Galti ho toh dobara bolo ("crowd bees hai") ya tap karke badlo.',
  setupMic: 'Venue, crowd batao',
  setupPlaceholder: 'Canvas, Bandra, 15 log, Hinglish',
  heard: 'Suna',
  people: (n) => `${n} log`,
  setupConfirmTail: 'Phone ko stage ki taraf rakho.',
  setupNotUnderstood: "Samjha nahi. Bolo jaise: 'Canvas, Bandra, 15 log, Hinglish'.",
  roomChecking: 'Room check… 10 seconds chup raho',
  ready: 'Ready?',
  baselineSkipped: 'Baseline: set ke pehle 10 seconds',
  micOpening: 'Mic khol rahe hain…',
  saving: 'Save ho raha hai…',
  getReady: 'Ready ho jao',
  tapToFinish: 'Set khatam? Tap karo',
  laughMoments: 'laugh moments',
  phoneTooFar: 'Phone door hai, paas rakho.',
  tooLoud: 'Too loud, phone mic se door karo.',
  micDeniedTitle: 'Mic ki permission chahiye',
  micDeniedBody: 'Set sunne ke liye Thahaka ko mic chahiye. Recording aapke browser mein hi save hoti hai.',
  micStepsDesktop: ['Address bar mein site icon (🔒 ya ⚙) dabao', 'Microphone → Allow', 'Page reload karo'],
  micStepsAndroid: ['Chrome ⋮ menu → Settings → Site settings → Microphone', 'Is site ko Allow karo', 'Wapas aao aur reload karo'],
  micNotFound: 'Koi mic nahi mila. Mic lagao ya headphones nikaalo, phir reload karo.',
  micUnsupported: 'Is browser mein recording nahi chalegi. Chrome use karo.',
  micOtherError: 'Mic nahi khula. Doosre apps mein mic band karo aur dobara try karo.',
  tryAgain: 'Dobara try karo',
  openDemo: 'Tab tak Demo set dekho',
  setNotFound: 'Set nahi mila.',
  stepLaughs: 'Laughs dhoondh rahe hain…',
  stepTranscribe: 'Transcribe ho raha hai…',
  stepJokes: 'Jokes alag kar rahe hain…',
  replay: '▶ Replay',
  noDeadZone: 'Koi dead zone nahi, badhiya.',
  deadZoneLine: (at, sec) => `Dead zone ${at} pe, ${sec} seconds bina laugh.`,
  debriefBest: (title, sec) => `Sabse bada laugh: ${title}, ${sec} seconds.`,
  strength: { Chuckle: 'Chuckle', Laugh: 'Laugh', Big: 'Big' },
  noJokes: 'Koi joke nahi mila: is set mein koi laugh detect nahi hua.',
  transcribeNow: 'Ab transcribe karo',
  badJokeOrBadRoom: 'Bad joke ya bad room?',
  roomRelativeHelp:
    'Room-relative = is joke ke laughs ÷ aaj raat ke median joke ke laughs. 1.0 matlab is room ke hisaab se average. ' +
    '1 se upar: joke ne room ko beat kiya. Score kam par room-relative 1 ke aas-paas? Toh room thanda tha, joke nahi. ' +
    'Kai raaton tak 1 se neeche? Toh joke pe kaam karo.',
  wordFixHint: 'Galat word pe tap karo, phir mic pe bolo: “galat hai, … bola tha”.',
  wordPicked: (w) => `Word chuna: “${w}”. Ab bolo: “galat hai, … bola tha”.`,
  commandNotUnderstood: "Samjha nahi. Bolo jaise: 'joke 3 ka naam … rakho'.",
  holdToTalk: 'Tap karke bolo',
  listening: 'Sun raha hoon…',
  tapToStop: 'Rokne ke liye tap',
  speakNow: 'Bolo, sun raha hoon…',
  typeInstead: 'Type karo',
  send: 'Bhejo',
  commandPlaceholder: 'Joke 3 ka naam auto wala rakho',
  thinking: 'samajh rahe hain…',
  speechMicBlocked: 'Mic blocked hai. Address bar se mic Allow karo, ya type karo.',
  speechNetwork: 'Speech service tak nahi pahunch paaye. Type karke try karo.',
  speechNothingHeard: 'Kuch suna nahi. Button daba ke rakho aur bolo.',
  undone: 'Undo ho gaya.',
  cancelled: 'Theek hai, kuch nahi badla.',
  yes: 'Haan',
  no: 'Nahi',
  yesOrNo: 'Haan ya nahi?',
  whichOne: 'Kaunsa matlab tha?',
  voiceHelpFoot: 'Hindi (देवनागरी) aur English bhi chalega. “Is joke” = jo joke abhi chal raha hai.',
  voiceExamples: [
    ['Naam badlo', 'Joke 3 ka naam Bangalore traffic rakho'],
    ['Merge', 'Five aur six ek hi joke hai'],
    ['Tag', 'Joke 7 ko rewrite tag karo (rewrite / keep / cut / new)'],
    ['Note', 'Joke 2 note: second line cut karna hai'],
    ['Laugh check', 'Joke 4 wala laugh real tha / fake tha'],
    ['Word fix', '✎ Fix a word → word pe tap → “Galat hai, chai-wala bola tha”'],
    ['Debrief', 'Debrief dobara sunao'],
    ['Delete', 'Joke 9 hatao'],
    ['Haan / nahi', 'Merge aur delete se pehle poochenge'],
  ],
  confirmMerge: (a, b) => `Joke ${a} aur ${b} merge karun? Haan ya nahi?`,
  confirmDelete: (n) => `Joke ${n} hata dun? Haan ya nahi?`,
  describe: {
    rename: (n, t) => `Joke ${n} ka naam: ${t}`,
    merge: (a, b) => `Joke ${a} aur ${b} merge`,
    tag: (n, t) => `Joke ${n}: #${t}`,
    note: (n, t) => `Joke ${n} note: ${t}`,
    confirmLaugh: (n, real) => `Joke ${n} ka laugh ${real ? 'real' : 'fake'}`,
    fixWord: (w) => `Sahi word: ${w}`,
    replay: () => 'Debrief dobara',
    delete: (n) => `Joke ${n} delete`,
  },
  done: {
    renamed: (n, t) => `Joke ${n} ka naam ab “${t}”.`,
    tagged: (n, t) => `Joke ${n} pe #${t} lag gaya.`,
    noted: (n) => `Joke ${n} pe note save hua.`,
    laughs: (n, count, real) => `Joke ${n}: ${count} laugh ${real ? 'confirm' : 'reject'} kiye. Score update hua.`,
    merged: (a, b) => `Joke ${a} se ${b} ab ek joke hai.`,
    deleted: (n) => `Joke ${n} hata diya.`,
    fixed: (from, to) => `“${from}” → “${to}”. Vocabulary mein add hua.`,
    replay: 'Debrief dobara.',
  },
  err: {
    noJoke: (n) => `Joke ${n} nahi mila.`,
    noLaughs: (n) => `Joke ${n} mein koi laugh nahi hai.`,
    pickWord: 'Pehle “✎ Fix a word” dabao aur galat word pe tap karo.',
    noLine: 'Woh line nahi mili.',
    noWord: 'Woh word nahi mila.',
    failed: (m) => `Nahi ho paaya: ${m}`,
  },
  offlineSaved: 'Set phone mein save hai. Internet aate hi analysis apne aap shuru hoga.',
  someUntranscribed: (n) => `${n} hisse transcribe nahi ho paaye.`,
  retryTranscribe: 'Dobara transcribe karo',
  recoverPrompt: 'Last set recover karein?',
  recoverYes: 'Haan, recover karo',
  recoverNo: 'Nahi, delete karo',
};

const HI: Strings = {
  ...EN,
  language: 'भाषा',
  speechLang: 'hi-IN',
  voiceLangs: ['hi-IN', 'en-IN'],
  ttsLang: 'hi',
  recordSet: 'सेट रिकॉर्ड करें',
  demoSet: 'डेमो सेट',
  sampleData: 'नमूना डेटा',
  pastSets: 'पिछले सेट',
  noSetsYet: 'अभी तक कोई सेट नहीं। पहला सेट रिकॉर्ड करें।',
  keyNotSet: 'key नहीं है',
  chipTranscription: 'ट्रांसक्रिप्शन',
  chipJokes: 'जोक AI',
  chipVoice: 'डीब्रीफ़ आवाज़',
  untitledSet: 'बिना नाम का सेट',
  heroTitle: 'जानिए आपका सेट असल में कैसा गया।',
  heroBody: 'सेट रिकॉर्ड करें। Thahaka हर हँसी पकड़ता है, जोक्स अलग करता है, और बताता है क्या चला और कहाँ सन्नाटा था।',
  setupTitle: 'आज का सेट',
  setupHint: 'माइक टैप करके बोलें: जगह, इलाका, कितने लोग, कौन-सी भाषा। ग़लती हो तो दोबारा बोलें या टैप करके बदलें।',
  setupMic: 'टैप करके सेट के बारे में बोलें',
  setupPlaceholder: 'Canvas, Bandra, 15 लोग, Hinglish',
  fieldVenue: 'जगह',
  fieldArea: 'इलाका',
  fieldCrowd: 'लोग',
  fieldLanguage: 'भाषा',
  heard: 'सुना',
  people: (n) => `${n} लोग`,
  setupConfirmTail: 'फ़ोन को स्टेज की तरफ़ रखें।',
  setupNotUnderstood: "समझ नहीं आया। ऐसे बोलें: 'Canvas, Bandra, 15 लोग, Hinglish'।",
  roomOk: 'कमरा: ठीक',
  roomNoisy: 'कमरा: शोर',
  roomChecking: 'कमरे की जाँच… 10 सेकंड शांत रहें',
  skip: 'छोड़ें',
  ready: 'तैयार?',
  micLevel: 'माइक लेवल',
  baselineSkipped: 'बेसलाइन: सेट के पहले 10 सेकंड',
  micOpening: 'माइक खुल रहा है…',
  recording: 'रिकॉर्डिंग',
  laughMeter: 'हँसी मीटर',
  laughMoments: 'हँसी के पल',
  elapsed: 'बीता समय',
  getReady: 'तैयार हो जाइए',
  tapToFinish: 'सेट ख़त्म करने के लिए टैप करें',
  saving: 'सेव हो रहा है…',
  phoneTooFar: 'फ़ोन दूर है, पास रखें।',
  tooLoud: 'आवाज़ बहुत तेज़ है, फ़ोन स्पीकर से दूर रखें।',
  micDeniedTitle: 'Thahaka को माइक चाहिए',
  micDeniedBody: 'सेट सुनने के लिए माइक की अनुमति दें। रिकॉर्डिंग आपके ब्राउज़र में ही रहती है।',
  micStepsDesktop: ['एड्रेस बार में साइट आइकन (🔒 या ⚙) दबाएँ', 'Microphone → Allow', 'पेज रीलोड करें'],
  micStepsAndroid: ['Chrome ⋮ मेन्यू → Settings → Site settings → Microphone', 'इस साइट को Allow करें', 'वापस आकर रीलोड करें'],
  micNotFound: 'कोई माइक नहीं मिला। माइक लगाएँ या हेडफ़ोन निकालें, फिर रीलोड करें।',
  micUnsupported: 'इस ब्राउज़र में रिकॉर्डिंग नहीं चलेगी। Chrome इस्तेमाल करें।',
  micOtherError: 'माइक नहीं खुला। दूसरे ऐप्स में माइक बंद करके दोबारा कोशिश करें।',
  tryAgain: 'दोबारा कोशिश करें',
  openDemo: 'तब तक डेमो सेट देखें',
  setNotFound: 'सेट नहीं मिला।',
  analysisFailed: 'विश्लेषण नहीं हो पाया।',
  retry: 'दोबारा',
  stepLaughs: 'हँसी ढूँढ रहे हैं…',
  stepTranscribe: 'ट्रांसक्राइब हो रहा है…',
  stepJokes: 'जोक्स अलग कर रहे हैं…',
  stepDone: 'हो गया',
  transcriptUnavailable: 'ट्रांसक्रिप्ट उपलब्ध नहीं (key नहीं है)',
  transcriptFailed: 'ट्रांसक्रिप्ट उपलब्ध नहीं',
  debrief: 'डीब्रीफ़',
  replay: '▶ डीब्रीफ़ सुनें',
  stopSpeaking: '■ रोकें',
  browserVoiceNote: 'ब्राउज़र की आवाज़',
  noDeadZone: 'कोई डेड ज़ोन नहीं, बढ़िया।',
  deadZoneLine: (at, sec) => `डेड ज़ोन ${at} पर, ${sec} सेकंड बिना हँसी के।`,
  debriefHead: (jokes, lpm) => `${jokes} जोक्स, ${lpm} हँसी प्रति मिनट।`,
  debriefBest: (title, sec) => `सबसे बड़ी हँसी: ${title}, ${sec} सेकंड।`,
  duration: 'अवधि',
  jokes: 'जोक्स',
  laughsPerMin: 'हँसी / मिनट',
  deadZones: 'डेड ज़ोन',
  crowd: 'लोग',
  bestJoke: 'सबसे अच्छा जोक',
  laugh: 'हँसी',
  score: 'स्कोर',
  roomRelative: 'कमरे के हिसाब से',
  timeline: 'हँसी की रेखा',
  flatline: (sec) => `सन्नाटा · ${sec} से.`,
  tapAPeak: 'सुनने के लिए किसी चोटी या जोक पर टैप करें।',
  strength: { Chuckle: 'मुस्कान', Laugh: 'हँसी', Big: 'ठहाका!' },
  lowConfidence: 'कम भरोसा, छोटा कमरा',
  noJokes: 'कोई जोक नहीं मिला: इस सेट में कोई हँसी नहीं मिली।',
  transcribeNow: 'अभी ट्रांसक्राइब करें',
  badJokeOrBadRoom: 'जोक ख़राब या कमरा?',
  roomRelativeHelp:
    'कमरे के हिसाब से = इस जोक की हँसी ÷ आज रात के औसत (मीडियन) जोक की हँसी। 1.0 मतलब इस कमरे के लिए औसत। ' +
    '1 से ऊपर: जोक ने कमरे को पीछे छोड़ा। स्कोर कम पर यह 1 के आसपास? तो कमरा ठंडा था, जोक नहीं। ' +
    'कई रातों तक 1 से नीचे? तो जोक पर काम करें।',
  crowdWork: 'क्राउड वर्क',
  editSetInfo: '✎ जगह / लोग',
  uncertainLaughs: 'अनिश्चित हँसी',
  save: 'सेव',
  cancel: 'रद्द करें',
  transcript: 'ट्रांसक्रिप्ट',
  originalScript: 'मूल लिपि',
  roman: 'रोमन',
  untranscribed: '(ट्रांसक्राइब नहीं हुआ)',
  wordFix: '✎ शब्द सुधारें',
  wordFixHint: 'ग़लत शब्द पर टैप करें, फिर माइक दबाकर सही शब्द बोलें।',
  wordPicked: (w) => `चुना: “${w}”। अब सही शब्द बोलें, जैसे “ग़लत है, चायवाला बोला था”।`,
  commandNotUnderstood: "समझ नहीं आया। ऐसे बोलें: 'जोक 3 का नाम … रखो'।",
  voiceNeedsChrome: 'वॉइस कमांड के लिए Chrome चाहिए',
  holdToTalk: 'टैप करके बोलें',
  listening: 'सुन रहे हैं…',
  tapToStop: 'रोकने के लिए टैप',
  speakNow: 'बोलिए, हम सुन रहे हैं…',
  speechOther: 'वॉइस इनपुट रुक गया। दोबारा कोशिश करें या टाइप करें।',
  typeInstead: 'टाइप करें',
  send: 'भेजें',
  commandPlaceholder: 'जोक 3 का नाम ऑटो वाला रखो',
  thinking: 'समझ रहे हैं…',
  speechMicBlocked: 'माइक ब्लॉक है। एड्रेस बार से Allow करें, या टाइप करें।',
  speechNetwork: 'स्पीच सर्विस तक नहीं पहुँच पाए। टाइप करके देखें।',
  speechNothingHeard: 'कुछ सुनाई नहीं दिया। बोलते समय बटन दबाए रखें।',
  undo: 'वापस लें',
  undone: 'वापस ले लिया।',
  cancelled: 'ठीक है, कुछ नहीं बदला।',
  yes: 'हाँ',
  no: 'नहीं',
  yesOrNo: 'हाँ या नहीं?',
  whichOne: 'आपका मतलब कौन-सा था?',
  voiceHelpTitle: 'वॉइस कमांड',
  voiceHelpFoot: 'English और Hinglish भी चलेगा। “इस जोक” = जो जोक अभी चल रहा है।',
  voiceExamples: [
    ['नाम बदलें', 'जोक 3 का नाम बैंगलोर ट्रैफ़िक रखो'],
    ['मर्ज', 'पांच और छह एक ही जोक है'],
    ['टैग', 'जोक 7 को रीराइट टैग करो'],
    ['नोट', 'जोक 2 नोट दूसरी लाइन काटनी है'],
    ['हँसी', 'जोक 4 वाला लाफ रियल था / फेक था'],
    ['शब्द सुधार', '✎ शब्द सुधारें → शब्द पर टैप → “ग़लत है, चायवाला बोला था”'],
    ['डीब्रीफ़', 'डीब्रीफ़ दोबारा सुनाओ'],
    ['हटाएँ', 'जोक 9 हटाओ'],
    ['हाँ / नहीं', 'मर्ज और हटाने से पहले पूछेंगे'],
  ],
  confirmMerge: (a, b) => `जोक ${a} और ${b} मर्ज करें? हाँ या नहीं?`,
  confirmDelete: (n) => `जोक ${n} हटाएँ? हाँ या नहीं?`,
  describe: {
    rename: (n, t) => `जोक ${n} का नाम: ${t}`,
    merge: (a, b) => `जोक ${a} और ${b} मर्ज`,
    tag: (n, t) => `जोक ${n}: #${t}`,
    note: (n, t) => `जोक ${n} नोट: ${t}`,
    confirmLaugh: (n, real) => `जोक ${n} की हँसी ${real ? 'असली' : 'नकली'}`,
    fixWord: (w) => `सही शब्द: ${w}`,
    replay: () => 'डीब्रीफ़ दोबारा',
    delete: (n) => `जोक ${n} हटाएँ`,
  },
  done: {
    renamed: (n, t) => `जोक ${n} का नाम अब “${t}”।`,
    tagged: (n, t) => `जोक ${n} पर #${t} लगा।`,
    noted: (n) => `जोक ${n} पर नोट सेव हुआ।`,
    laughs: (n, count, real) => `जोक ${n}: ${count} हँसी ${real ? 'पक्की' : 'रद्द'} की। स्कोर अपडेट हुआ।`,
    merged: (a, b) => `जोक ${a} से ${b} अब एक जोक है।`,
    deleted: (n) => `जोक ${n} हटा दिया।`,
    fixed: (from, to) => `“${from}” → “${to}”। शब्दावली में जोड़ा।`,
    replay: 'डीब्रीफ़ दोबारा।',
  },
  err: {
    noJoke: (n) => `जोक ${n} नहीं मिला।`,
    noLaughs: (n) => `जोक ${n} में कोई हँसी नहीं है।`,
    pickWord: 'पहले “✎ शब्द सुधारें” दबाएँ और ग़लत शब्द पर टैप करें।',
    noLine: 'वह लाइन नहीं मिली।',
    noWord: 'वह शब्द नहीं मिला।',
    failed: (m) => `नहीं हो पाया: ${m}`,
  },
  verdictStrong: 'दमदार जोक',
  verdictWeak: 'कमज़ोर जोक',
  verdictRoom: 'कमरे पर निर्भर',
  processingWhenOnline: 'इंटरनेट आने पर विश्लेषण होगा',
  offlineSaved: 'सेट इस फ़ोन में सेव है। इंटरनेट आते ही विश्लेषण अपने आप शुरू होगा।',
  someUntranscribed: (n) => `${n} हिस्से ट्रांसक्राइब नहीं हो पाए।`,
  retryTranscribe: 'दोबारा ट्रांसक्राइब करें',
  recoverPrompt: 'पिछला सेट वापस लाएँ?',
  recoverYes: 'हाँ, वापस लाएँ',
  recoverNo: 'नहीं, हटा दें',
};

const DICTS: Record<Locale, Strings> = { en: EN, hi: HI, hinglish: HINGLISH };

/** The current strings. A live binding: after setLocale(), every importer sees the new language. */
export let S: Strings = EN;
export let locale: Locale = 'en';

export function setLocale(l: Locale): void {
  locale = DICTS[l] ? l : 'en';
  S = DICTS[locale];
}

/** Strings for a given language without switching (tests, previews). */
export const stringsFor = (l: Locale): Strings => DICTS[l];

/** Provider chip, e.g. "Transcription: Bodhan ✓" or "Transcription: key not set". */
export function chip(label: string, provider: string | null): string {
  return `${label}: ${provider ? `${provider} ✓` : S.keyNotSet}`;
}

/** Setup confirmation, e.g. "Canvas, 15 people, Hinglish. Point the phone at the stage." Missing fields are skipped. */
export function setupConfirm(venue?: string, crowdSize?: number, languages: string[] = []): string {
  const parts = [venue, crowdSize ? S.people(crowdSize) : undefined, languages.join(', ') || undefined];
  const head = parts.filter(Boolean).join(', ');
  return head ? `${head}. ${S.setupConfirmTail}` : S.setupConfirmTail;
}

/** Debrief dead-zone sentence. */
export function deadZoneLine(zone: Zone): string {
  return zone ? S.deadZoneLine(mmss(zone.start), Math.round(zone.duration)) : S.noDeadZone;
}

/** The spoken debrief (PRD Step 6). With no best joke, that sentence is left out. */
export function debrief(p: { jokes: number; lpm: number; bestTitle: string | null; bestDur: number; deadZone: Zone }): string {
  return [S.debriefHead(p.jokes, p.lpm.toFixed(1)), p.bestTitle ? S.debriefBest(p.bestTitle, Math.round(p.bestDur)) : '', deadZoneLine(p.deadZone)]
    .filter(Boolean)
    .join(' ');
}

export const confirmMerge = (a: number, b: number) => S.confirmMerge(a, b);
export const confirmDelete = (n: number) => S.confirmDelete(n);

/** §7.3 fallback title when there is no transcript. Stored data, so it stays language-neutral. */
export const untitledJoke = (n: number, startSec: number) => `Joke ${n} (${mmss(startSec)})`;
