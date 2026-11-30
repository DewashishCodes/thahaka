// PRD §6 Step 8: the voice-edit grammar. Regex first (no key needed), in Roman and Devanagari.
// Web Speech in hi-IN returns a mix: "जोक 3 का नाम ऑटो वाला रखो", "Joke 3 ka naam auto wala rakho",
// "five aur six ek hi joke hai". Both scripts are mapped word by word onto one Roman vocabulary, while the
// spoken words are kept for arguments (titles, notes, corrections), so a Devanagari title stays Devanagari.

import { COMMANDS } from './config';
import { asciiDigits, ordinalToNumber, wordToNumber } from './numbers';
import { S } from './strings';
import type { JokeTag } from './types';

export type Command =
  | { intent: 'rename'; joke: number; title: string }
  | { intent: 'merge'; a: number; b: number }
  | { intent: 'tag'; joke: number; tag: JokeTag }
  | { intent: 'note'; joke: number; note: string }
  | { intent: 'confirmLaugh'; joke: number; real: boolean }
  | { intent: 'fixWord'; word: string }
  | { intent: 'replay' }
  | { intent: 'delete'; joke: number };

export type Intent = Command['intent'];
export const INTENTS: Intent[] = ['rename', 'merge', 'tag', 'note', 'confirmLaugh', 'fixWord', 'replay', 'delete'];

export interface CommandContext {
  /** Joke currently playing or last tapped, for "is joke ko keep tag karo". */
  currentJoke?: number;
}

/** Single words (either script, common spellings) -> canonical Roman word. */
const WORD_MAP: Record<string, string> = {
  jok: 'joke', jokes: 'joke', जोक: 'joke', जोक्स: 'joke', chutkula: 'joke', चुटकुला: 'joke',
  nam: 'naam', name: 'naam', नाम: 'naam', title: 'naam', टाइटल: 'naam',
  rakh: 'rakho', rakhdo: 'rakho', रखो: 'rakho', रख: 'rakho', rakhna: 'rakho',
  का: 'ka', की: 'ki', के: 'ke', को: 'ko', पे: 'pe', पर: 'par', है: 'hai', हैं: 'hai',
  or: 'aur', and: 'aur', और: 'aur', '&': 'aur', n: 'aur',
  मर्ज: 'merge', marj: 'merge', milao: 'merge', मिलाओ: 'merge', jodo: 'merge', जोड़ो: 'merge', combine: 'merge',
  टैग: 'tag', taig: 'tag',
  kar: 'karo', kardo: 'karo', करो: 'karo', कर: 'karo', kijiye: 'karo', करिए: 'karo',
  नोट: 'note', notes: 'note',
  लाफ: 'laugh', लाफ़: 'laugh', laughter: 'laugh', laf: 'laugh', hansi: 'laugh', हंसी: 'laugh', हँसी: 'laugh', laughs: 'laugh',
  waala: 'wala', vala: 'wala', वाला: 'wala', wali: 'wala', वाली: 'wala', wale: 'wala', वाले: 'wala',
  रियल: 'real', asli: 'real', असली: 'real', sach: 'real', सच: 'real', sacha: 'real', sachcha: 'real', genuine: 'real',
  फेक: 'fake', फ़ेक: 'fake', nakli: 'fake', नकली: 'fake', jhootha: 'fake', jhuta: 'fake', झूठा: 'fake', false: 'fake',
  था: 'tha', थी: 'tha', thi: 'tha', was: 'tha',
  डीब्रीफ: 'debrief', डिब्रीफ: 'debrief', debriefing: 'debrief', summary: 'debrief', समरी: 'debrief',
  dobaara: 'dobara', दोबारा: 'dobara', again: 'dobara', fir: 'phir', फिर: 'phir',
  सुनाओ: 'sunao', suna: 'sunao', sunaao: 'sunao', bolo: 'sunao', बोलो: 'sunao', play: 'sunao', chalao: 'sunao', चलाओ: 'sunao',
  रिप्ले: 'replay', repeat: 'replay',
  हटाओ: 'hatao', hata: 'hatao', hataao: 'hatao', nikalo: 'hatao', nikaalo: 'hatao', निकालो: 'hatao', delete: 'hatao', डिलीट: 'hatao',
  remove: 'hatao', रिमूव: 'hatao',
  गलत: 'galat', ग़लत: 'galat', wrong: 'galat',
  बोला: 'bola', kaha: 'bola', कहा: 'bola', bole: 'bola', said: 'bola',
  रीनेम: 'rename', रिनेम: 'rename', naamkaran: 'rename',
  रीराइट: 'rewrite', रिराइट: 'rewrite', 're-write': 'rewrite', कीप: 'keep', rakhna_hai: 'keep', कट: 'cut', न्यू: 'new', naya: 'new', नया: 'new',
  सही: 'sahi', correct: 'sahi', इस: 'is', ये: 'ye', yeh: 'ye', this: 'ye', ek: 'ek', एक: 'ek', ही: 'hi', hee: 'hi',
  number: 'number', नंबर: 'number', mark: 'tag', label: 'tag',
};

/** Multi-word phrases -> one canonical token (checked before single words). */
const PHRASES: [string[], string][] = [
  [['rakh', 'do'], 'rakho'], [['रख', 'दो'], 'rakho'], [['kar', 'do'], 'karo'], [['कर', 'दो'], 'karo'],
  [['hata', 'do'], 'hatao'], [['हटा', 'दो'], 'hatao'], [['nikal', 'do'], 'hatao'],
  [['phir', 'se'], 'dobara'], [['fir', 'se'], 'dobara'], [['फिर', 'से'], 'dobara'], [['one', 'more', 'time'], 'dobara'],
  [['ek', 'hi'], 'ekhi'], [['एक', 'ही'], 'ekhi'], [['same'], 'ekhi'],
];

interface Tok {
  n: string;
  r: string;
}

/** Splits, maps phrases and words, turns joke numbers into digits. Exported for tests. */
export function normalize(text: string, ctx: CommandContext = {}): Tok[] {
  const raw = asciiDigits(text)
    .replace(/[“”"'‘’!?।,.;:()]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
  let toks: Tok[] = [];
  for (let i = 0; i < raw.length; i++) {
    const phrase = PHRASES.find(([words]) => words.every((w, k) => raw[i + k]?.toLowerCase() === w));
    if (phrase) {
      toks.push({ n: phrase[1], r: raw.slice(i, i + phrase[0].length).join(' ') });
      i += phrase[0].length - 1;
      continue;
    }
    const lower = raw[i]!.toLowerCase();
    toks.push({ n: WORD_MAP[lower] ?? lower, r: raw[i]! });
  }

  // "joke number 3" -> "joke 3"; "teesra joke" / "3rd joke" -> "joke 3"; "is joke" -> "joke <current>"
  const out: Tok[] = [];
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i]!;
    const next = toks[i + 1];
    if (t.n === 'number' && out[out.length - 1]?.n === 'joke') continue;
    const ord = ordinalToNumber(t.n);
    if (ord !== undefined && next?.n === 'joke') {
      out.push({ n: 'joke', r: next.r }, { n: String(ord), r: t.r });
      i++;
      continue;
    }
    if ((t.n === 'is' || t.n === 'ye') && next?.n === 'joke' && ctx.currentJoke !== undefined) {
      out.push({ n: 'joke', r: next.r }, { n: String(ctx.currentJoke), r: t.r });
      i++;
      continue;
    }
    out.push(t);
  }
  toks = out;

  // Number words -> digits where a joke number is expected: after "joke", and around "aur" in "five aur six".
  return toks.map((t, i) => {
    const prev = toks[i - 1]?.n;
    const next = toks[i + 1]?.n;
    const n = wordToNumber(t.n) ?? ordinalToNumber(t.n);
    const jokeSlot = prev === 'joke' || prev === 'merge' || next === 'aur' || prev === 'aur';
    return n !== undefined && jokeSlot ? { n: String(n), r: t.r } : t;
  });
}

const TAGS = COMMANDS.tags.join('|');
const J = '(?:joke )?(\\d+)';
const OF = '(?:(?:ka|ki|ke|ko|pe|par|on|for|wala) )*';

type Rule = { re: RegExp; make: (m: RegExpExecArray, raw: (group: number) => string) => Command | null };

/** Grammar rules, tried in order on the normalized text. A rule returning null didn't match after all. */
const RULES: Rule[] = [
  // rename
  { re: new RegExp(`^${J} ${OF}naam (.+?) (?:rakho|karo|hai|do)$`), make: (m, raw) => ({ intent: 'rename', joke: +m[1]!, title: raw(2) }) },
  { re: new RegExp(`^${J} ${OF}(.+?) naam (?:rakho|karo|do)$`), make: (m, raw) => ({ intent: 'rename', joke: +m[1]!, title: raw(2) }) },
  { re: new RegExp(`^rename ${J} (?:to|as|ko) (.+)$`), make: (m, raw) => ({ intent: 'rename', joke: +m[1]!, title: raw(2) }) },
  { re: new RegExp(`^${J} (?:ko )?rename (?:karo )?(?:to |as )?(.+?)(?: karo)?$`), make: (m, raw) => ({ intent: 'rename', joke: +m[1]!, title: raw(2) }) },
  // merge
  { re: new RegExp(`^${J} aur ${J} (?:ekhi joke(?: hai)?|ek joke(?: hai)?|merge(?: karo)?|ko merge karo)$`), make: (m) => ({ intent: 'merge', a: +m[1]!, b: +m[2]! }) },
  { re: new RegExp(`^merge (?:karo )?${J} (?:aur |with |to )?${J}(?: karo)?$`), make: (m) => ({ intent: 'merge', a: +m[1]!, b: +m[2]! }) },
  // tag
  { re: new RegExp(`^joke (\\d+) ${OF}(${TAGS}) tag(?: karo| lagao)?$`), make: (m) => ({ intent: 'tag', joke: +m[1]!, tag: m[2] as JokeTag }) },
  { re: new RegExp(`^joke (\\d+) ${OF}tag (?:as |karo |lagao )?(${TAGS})(?: karo| lagao)?$`), make: (m) => ({ intent: 'tag', joke: +m[1]!, tag: m[2] as JokeTag }) },
  { re: new RegExp(`^tag ${J} (?:as |with |ko )?(${TAGS})$`), make: (m) => ({ intent: 'tag', joke: +m[1]!, tag: m[2] as JokeTag }) },
  // note
  { re: new RegExp(`^joke (\\d+) ${OF}note(?: (?:likho|karo|add karo|lagao))?(?: ki| that)? (.+)$`), make: (m, raw) => ({ intent: 'note', joke: +m[1]!, note: raw(2) }) },
  { re: new RegExp(`^(?:add )?note ${OF}${J}(?: ki| that)? (.+)$`), make: (m, raw) => ({ intent: 'note', joke: +m[1]!, note: raw(2) }) },
  // confirmLaugh
  { re: new RegExp(`^joke (\\d+) ${OF}laugh(?: wala)? (?:ekdum |sach mein |bilkul )?(real|fake|galat|sahi)(?: tha| hai| tha na)?$`), make: (m) => ({ intent: 'confirmLaugh', joke: +m[1]!, real: m[2] === 'real' || m[2] === 'sahi' }) },
  { re: new RegExp(`^(?:the )?laugh (?:in|on|for|of|after) ${J} (?:tha |is |hai )?(real|fake)$`), make: (m) => ({ intent: 'confirmLaugh', joke: +m[1]!, real: m[2] === 'real' }) },
  // replay
  { re: /^(?:debrief )?dobara (?:debrief )?sunao$/, make: () => ({ intent: 'replay' }) },
  { re: /^(?:sunao|replay)(?: the)? debrief(?: dobara)?$/, make: () => ({ intent: 'replay' }) },
  { re: /^(?:debrief (?:sunao|replay|dobara)|replay(?: (?:the )?debrief)?|debrief)$/, make: () => ({ intent: 'replay' }) },
  // delete
  { re: new RegExp(`^${J} (?:ko )?hatao(?: karo)?$`), make: (m) => ({ intent: 'delete', joke: +m[1]! }) },
  { re: new RegExp(`^hatao (?:karo )?joke (\\d+)$`), make: (m) => ({ intent: 'delete', joke: +m[1]! }) },
  // fixWord (with a word selected in the transcript)
  { re: /^galat (?:hai |tha )?(?:sahi )?(?:word )?(.+?)(?: bola(?: tha| hai)?| hai)?$/, make: (_m, raw) => ({ intent: 'fixWord', word: raw(1) }) },
  { re: /^sahi (?:word )?(?:hai |is |to |tha )?(.+?)(?: hai)?$/, make: (_m, raw) => ({ intent: 'fixWord', word: raw(1) }) },
  { re: /^(.+?) bola(?: tha| hai)?$/, make: (_m, raw) => ({ intent: 'fixWord', word: raw(1) }) },
  { re: /^(?:it|that|this)(?: word)? (?:should be|is|was) (.+)$/, make: (_m, raw) => ({ intent: 'fixWord', word: raw(1) }) },
  { re: /^(?:the )?(?:right |correct )?word is (.+)$/, make: (_m, raw) => ({ intent: 'fixWord', word: raw(1) }) },
  { re: /^(?:change|fix|sahi) (?:it|that|this)(?: word)? (?:to|into) (.+)$/, make: (_m, raw) => ({ intent: 'fixWord', word: raw(1) }) },
];

/**
 * Parses a spoken command with the regex grammar. Returns every distinct reading (usually 0 or 1). More than one
 * means it is ambiguous and the UI shows two buttons (PRD Step 8).
 */
export function parseCommand(text: string, ctx: CommandContext = {}): Command[] {
  const toks = normalize(text, ctx);
  if (!toks.length) return [];
  const norm = toks.map((t) => t.n).join(' ');
  const starts: number[] = [];
  toks.reduce((pos, t) => (starts.push(pos), pos + t.n.length + 1), 0);

  const found: Command[] = [];
  for (const rule of RULES) {
    const m = new RegExp(rule.re.source, 'd').exec(norm);
    if (!m) continue;
    // The words as spoken for a capture group (keeps case and script).
    const raw = (g: number) => {
      const [s, e] = m.indices?.[g] ?? [0, 0];
      return toks
        .filter((_, i) => starts[i]! >= s && starts[i]! < e)
        .map((t) => t.r)
        .join(' ')
        .trim();
    };
    const cmd = rule.make(m, raw);
    if (!cmd || !valid(cmd)) continue;
    if (!found.some((f) => JSON.stringify(f) === JSON.stringify(cmd))) found.push(cmd);
    // fixWord rules are a last resort: only when nothing else matched.
  }
  const others = found.filter((c) => c.intent !== 'fixWord');
  return others.length ? others : found.slice(0, 1);
}

function valid(c: Command): boolean {
  switch (c.intent) {
    case 'rename':
      return c.joke > 0 && c.title.length > 0;
    case 'merge':
      return c.a > 0 && c.b > 0 && c.a !== c.b;
    case 'note':
      return c.joke > 0 && c.note.length > 0;
    case 'fixWord':
      return c.word.length > 0 && c.word.split(/\s+/).length <= 4;
    case 'replay':
      return true;
    default:
      return c.joke > 0;
  }
}

const YES = /^(haan|han|haa|ha|hā|yes|yeah|yep|yup|ok|okay|theek hai|thik hai|sure|confirm|kar do|karo|ji|ji haan|bilkul|हाँ|हां|हा|जी|जी हाँ|ठीक है|कर दो|करो|बिल्कुल)$/i;
const NO = /^(nahi|nahin|nai|na|no|nope|mat karo|mat|cancel|rehne do|rahne do|ruko|stop|नहीं|नही|ना|मत करो|मत|रहने दो|रुको)$/i;

/** PRD Step 8 confirmations: "haan / yes / ha / kar do" -> true; "nahi / no / mat karo" -> false; else null. */
export function parseYesNo(text: string): boolean | null {
  const t = text.trim().replace(/[.!?।,]/g, '').replace(/\s+/g, ' ');
  if (NO.test(t)) return false;
  if (YES.test(t)) return true;
  const first = t.split(' ')[0] ?? '';
  if (NO.test(first)) return false;
  if (YES.test(first)) return true;
  return null;
}

/** Short label for a command in the current language: used on toasts and the two-option buttons. */
export function describeCommand(c: Command): string {
  const d = S.describe;
  switch (c.intent) {
    case 'rename':
      return d.rename(c.joke, c.title);
    case 'merge':
      return d.merge(c.a, c.b);
    case 'tag':
      return d.tag(c.joke, c.tag);
    case 'note':
      return d.note(c.joke, c.note);
    case 'confirmLaugh':
      return d.confirmLaugh(c.joke, c.real);
    case 'fixWord':
      return d.fixWord(c.word);
    case 'replay':
      return d.replay();
    case 'delete':
      return d.delete(c.joke);
  }
}

/** Merge and delete always ask first (PRD Step 8). */
export const isDestructive = (c: Command) => c.intent === 'merge' || c.intent === 'delete';

/** Loose arguments, as the LLM returns them (POST /api/command). */
export interface CommandArgs {
  joke?: number;
  a?: number;
  b?: number;
  title?: string;
  tag?: string;
  note?: string;
  real?: boolean;
  word?: string;
}

/** Builds a checked Command from an intent and loose args, or null if the args don't fit the intent. */
export function toCommand(intent: string, args: CommandArgs = {}): Command | null {
  const n = (x: unknown) => (typeof x === 'number' && Number.isInteger(x) && x > 0 ? x : undefined);
  const s = (x: unknown) => (typeof x === 'string' && x.trim() ? x.trim() : undefined);
  let c: Command | null = null;
  switch (intent) {
    case 'rename':
      c = n(args.joke) && s(args.title) ? { intent, joke: n(args.joke)!, title: s(args.title)! } : null;
      break;
    case 'merge':
      c = n(args.a) && n(args.b) ? { intent, a: n(args.a)!, b: n(args.b)! } : null;
      break;
    case 'tag': {
      const tag = s(args.tag)?.toLowerCase();
      c = n(args.joke) && tag && (COMMANDS.tags as readonly string[]).includes(tag) ? { intent, joke: n(args.joke)!, tag: tag as JokeTag } : null;
      break;
    }
    case 'note':
      c = n(args.joke) && s(args.note) ? { intent, joke: n(args.joke)!, note: s(args.note)! } : null;
      break;
    case 'confirmLaugh':
      c = n(args.joke) && typeof args.real === 'boolean' ? { intent, joke: n(args.joke)!, real: args.real } : null;
      break;
    case 'fixWord':
      c = s(args.word) ? { intent, word: s(args.word)! } : null;
      break;
    case 'replay':
      c = { intent };
      break;
    case 'delete':
      c = n(args.joke) ? { intent, joke: n(args.joke)! } : null;
      break;
  }
  return c && valid(c) ? c : null;
}

/** POST /api/command response (PRD §10). */
export interface CommandResponse {
  intent: Intent | 'none';
  args: CommandArgs;
  confidence: number;
  alternatives: { intent: Intent | 'none'; args: CommandArgs; confidence: number }[];
  model?: string;
}
