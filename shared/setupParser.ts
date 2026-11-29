// PRD §6 Step 2: voice setup. "Canvas Laugh Club, Bandra, around pandrah log, Hinglish set."
// -> { venue: "Canvas Laugh Club", area: "Bandra", crowdSize: 15, languages: ["Hinglish"] }.
// Web Speech often drops punctuation, so commas help but are never required.

import { SETUP } from './config';
import { asciiDigits, findNumbers } from './numbers';

export interface SetupInfo {
  venue?: string;
  area?: string;
  crowdSize?: number;
  languages?: string[];
}

/** Spoken language names (Roman and Devanagari) -> display name. */
const LANGUAGES: Record<string, string> = {
  hinglish: 'Hinglish', हिंग्लिश: 'Hinglish',
  hindi: 'Hindi', हिंदी: 'Hindi', हिन्दी: 'Hindi',
  english: 'English', इंग्लिश: 'English', अंग्रेज़ी: 'English', अंग्रेजी: 'English', angrezi: 'English',
  marathi: 'Marathi', मराठी: 'Marathi',
  kannada: 'Kannada', कन्नड़: 'Kannada',
  tamil: 'Tamil', तमिल: 'Tamil',
  telugu: 'Telugu', तेलुगु: 'Telugu',
  bengali: 'Bengali', bangla: 'Bengali', बंगाली: 'Bengali',
  gujarati: 'Gujarati', गुजराती: 'Gujarati',
  punjabi: 'Punjabi', पंजाबी: 'Punjabi',
  malayalam: 'Malayalam',
};

/** Words after a number that make it a crowd size. */
const CROWD_AFTER = new Set(['log', 'logon', 'logo', 'people', 'janta', 'audience', 'bande', 'crowd', 'लोग', 'लोगों', 'पब्लिक', 'public']);
/** Words before a number that make it a crowd size. */
const CROWD_BEFORE = new Set(['crowd', 'audience', 'janta', 'क्राउड', 'ऑडियंस']);

/** Areas and cities where open mics happen. A match becomes `area` even without commas. */
const AREAS = [
  'Bandra', 'Andheri', 'Juhu', 'Powai', 'Colaba', 'Lower Parel', 'Khar', 'Versova', 'Dadar', 'Thane', 'Malad', 'Goregaon', 'Borivali',
  'Vile Parle', 'Worli', 'Churchgate', 'Fort', 'Navi Mumbai', 'Vashi', 'Koramangala', 'Indiranagar', 'HSR Layout', 'HSR', 'Whitefield',
  'Jayanagar', 'JP Nagar', 'MG Road', 'Church Street', 'Hauz Khas', 'Saket', 'Connaught Place', 'CP', 'Gurgaon', 'Gurugram', 'Noida',
  'Rajouri Garden', 'Lajpat Nagar', 'Koregaon Park', 'Baner', 'Kothrud', 'Viman Nagar', 'Aundh', 'FC Road', 'Hitech City',
  'Jubilee Hills', 'Banjara Hills', 'Gachibowli', 'Mumbai', 'Bombay', 'Bengaluru', 'Bangalore', 'Pune', 'Delhi', 'Hyderabad',
  'Chennai', 'Kolkata', 'Ahmedabad', 'Jaipur', 'Indore', 'Lucknow', 'Chandigarh', 'Goa', 'Nagpur', 'Bhopal', 'Kochi',
];

/** Filler words dropped from venue/area text. */
const FILLER = new Set([
  'around', 'about', 'approx', 'approximately', 'lagbhag', 'kareeb', 'karib', 'roughly', 'hai', 'hain', 'tha', 'the', 'aaj', 'today',
  'set', 'mein', 'me', 'mai', 'main', 'at', 'in', 'is', 'and', 'aur', 'venue', 'area', 'jagah', 'ka', 'ki', 'ke', 'se', 'mera', 'my',
  'um', 'uh', 'umm', 'hmm', 'toh', 'so', 'ok', 'okay', 'haan', 'kuch', 'nahi', 'nahin', 'pata', 'kya', 'bhi', 'hello', 'hi', 'test', 'testing', 'mic', 'check', 'लगभग', 'करीब', 'है', 'में', 'सेट', 'और', 'का', 'की',
]);

/** Generic venue suffixes dropped from the spoken confirmation ("Canvas Laugh Club" -> "Canvas"). */
const VENUE_SUFFIX = /\s+(laugh club|comedy club|comedy cafe|club|cafe|café|bar|pub|studio|social|lounge|theatre|theater)$/i;
export const shortVenue = (venue: string) => venue.replace(VENUE_SUFFIX, '').trim() || venue;

const tokenize = (s: string) =>
  asciiDigits(s)
    .replace(/[^\p{L}\p{M}\p{N}\s,.-]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
const clean = (w: string) => w.toLowerCase().replace(/[,.]/g, '');
const titleCase = (s: string) => s.replace(/(^|\s)([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase());

/**
 * Parses one utterance. Only fields that were heard are returned, so the result can be merged over an earlier
 * one as a correction ("crowd bees hai" only changes the crowd size).
 */
export function parseSetup(utterance: string): SetupInfo {
  const tokens = tokenize(utterance.trim());
  const used = new Array(tokens.length).fill(false) as boolean[];
  const out: SetupInfo = {};

  // Languages
  const languages: string[] = [];
  tokens.forEach((t, i) => {
    const lang = LANGUAGES[clean(t)];
    if (lang) {
      used[i] = true;
      if (!languages.includes(lang)) languages.push(lang);
    }
  });
  if (languages.length) out.languages = languages;

  // Crowd: "<n> log", "crowd <n>", "crowd hai <n>", "<n> ka crowd"
  const words = tokens.map(clean);
  for (const n of findNumbers(words)) {
    const after = words[n.at + n.len];
    const after2 = words[n.at + n.len + 1];
    const before = words[n.at - 1];
    const before2 = words[n.at - 2];
    const isCrowd =
      CROWD_AFTER.has(after ?? '') ||
      (after === 'ka' && CROWD_AFTER.has(after2 ?? '')) ||
      CROWD_BEFORE.has(before ?? '') ||
      (['hai', 'is', 'of', 'है'].includes(before ?? '') && CROWD_BEFORE.has(before2 ?? ''));
    if (!isCrowd || n.value < SETUP.crowdMin || n.value > SETUP.crowdMax) continue;
    out.crowdSize = n.value;
    for (let i = n.at - 2; i <= n.at + n.len + 1; i++) {
      if (i >= n.at && i < n.at + n.len) used[i] = true;
      else if (i >= 0 && i < tokens.length && (CROWD_AFTER.has(words[i]!) || CROWD_BEFORE.has(words[i]!) || words[i] === 'ka')) used[i] = true;
    }
    break;
  }

  // Explicit corrections: "venue X hai", "area Y"
  const rest = () => tokens.map((t, i) => (used[i] ? ',' : t)).join(' ');
  const explicit = /(?:^|\s)(venue|area|jagah)\s+([^,]+)/i.exec(rest());
  if (explicit) {
    const value = explicit[2]!.split(/\s+/).filter((w) => !FILLER.has(clean(w))).join(' ').replace(/[,.]/g, '').trim();
    if (value) {
      if (/venue/i.test(explicit[1]!)) out.venue = titleCase(value);
      else out.area = titleCase(value);
      return out;
    }
  }

  // Known area anywhere in the text
  const text = rest();
  for (const area of AREAS) {
    const m = new RegExp(`(^|[\\s,])${area.replace(/ /g, '\\s+')}(?=$|[\\s,.])`, 'i').exec(text);
    if (m) {
      out.area = area;
      const start = text.slice(0, m.index + m[1]!.length);
      const end = text.slice(m.index + m[0].length);
      return withVenue(out, `${start} , ${end}`);
    }
  }
  return withVenue(out, text);
}

/** The first comma-separated stretch of leftover words is the venue; a second stretch is the area. */
function withVenue(out: SetupInfo, text: string): SetupInfo {
  const parts = text
    .split(/[,.]/)
    .map((p) => p.split(/\s+/).filter((w) => w && !FILLER.has(clean(w)) && !/^\d+$/.test(w)).join(' '))
    .filter(Boolean);
  if (parts[0]) out.venue = titleCase(parts[0]);
  if (parts[1] && !out.area) out.area = titleCase(parts[1]);
  return out;
}

/** True when the utterance gave us nothing at all. */
export const isEmptySetup = (s: SetupInfo) => !s.venue && !s.area && !s.crowdSize && !s.languages?.length;

/** Merges a correction over the current setup. */
export const mergeSetup = (current: SetupInfo, next: SetupInfo): SetupInfo => ({ ...current, ...next });
