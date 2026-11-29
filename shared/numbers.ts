// Spoken numbers 1–100 (PRD §6 Step 2): digits, English words, and Hindi words in Roman and Devanagari.
// Web Speech in hi-IN gives a mix of all three, e.g. "15 log", "pandrah log", "पंद्रह लोग", "fifteen people".

/** Hindi 1–100 in Roman script. Each entry lists the common spellings speech engines and people produce. */
const HINDI_ROMAN: string[][] = [
  ['ek'], ['do'], ['teen', 'tin'], ['char', 'chaar'], ['panch', 'paanch', 'panc'],
  ['chhah', 'chhe', 'chhah', 'chah', 'chheh', 'che'], ['saat', 'sat'], ['aath', 'ath'], ['nau'], ['das', 'dus'],
  ['gyarah', 'gyara', 'gyaarah', 'gyaara'], ['barah', 'baarah', 'bara', 'baara'], ['terah', 'tera'], ['chaudah', 'chauda', 'chodah'],
  ['pandrah', 'pandra', 'pundrah', 'pandhra'], ['solah', 'sola'], ['satrah', 'satra', 'sattrah'], ['atharah', 'athara', 'attharah', 'athaara'],
  ['unnis', 'unees', 'unnees', 'unis'], ['bees', 'bis'],
  ['ikkis', 'ikkees'], ['bais', 'baees', 'baais'], ['teis', 'teyees', 'teees'], ['chaubis', 'chaubees', 'chobis'], ['pachchis', 'pachis', 'pachees', 'pacchis'],
  ['chhabbis', 'chabbis', 'chhabbees'], ['sattais', 'sattaees', 'sataees'], ['atthais', 'athais', 'athaees', 'atthaees'], ['untis', 'untees'], ['tees', 'tis'],
  ['ikattis', 'iktees', 'ikatees', 'ikattees'], ['battis', 'battees'], ['taintis', 'tetees', 'taintees', 'tentees'], ['chauntis', 'chautees', 'chauntees'], ['paintis', 'paintees'],
  ['chhattis', 'chattis', 'chhattees'], ['saintis', 'saintees'], ['adtis', 'artees', 'adtees', 'artis'], ['untalis', 'untaalis', 'untalees'], ['chalis', 'chaalis', 'chalees', 'chaalees'],
  ['iktalis', 'iktalees', 'iktaalis'], ['bayalis', 'bayalees', 'bayaalis'], ['taintalis', 'tentalis', 'taitalees', 'taintalees'], ['chauvalis', 'chavalis', 'chawalees', 'chauwalis'], ['paintalis', 'paintalees', 'paintaalis'],
  ['chhiyalis', 'chiyalis', 'chhiyalees'], ['saintalis', 'saintalees'], ['adtalis', 'artalis', 'adtalees'], ['unchas', 'unchaas'], ['pachas', 'pachaas'],
  ['ikyavan', 'ikyawan'], ['bavan', 'baawan', 'bawan'], ['tirpan', 'tirepan'], ['chauvan', 'chauwan'], ['pachpan'],
  ['chhappan', 'chappan'], ['sattavan', 'sattawan'], ['atthavan', 'athawan', 'atthawan'], ['unsath', 'unsaath'], ['saath'],
  ['iksath', 'ikasath'], ['basath', 'baasath'], ['tirsath', 'tiresath'], ['chausath', 'chaunsath'], ['painsath'],
  ['chhiyasath', 'chiyasath'], ['sadsath', 'sarsath'], ['adsath', 'arsath'], ['unhattar'], ['sattar'],
  ['ikhattar'], ['bahattar'], ['tihattar'], ['chauhattar'], ['pachhattar', 'pachattar'],
  ['chhihattar', 'chihattar'], ['satattar', 'sathattar'], ['athattar', 'athhattar'], ['unasi', 'unnasi'], ['assi', 'assee'],
  ['ikyasi'], ['bayasi'], ['tirasi'], ['chaurasi'], ['pachasi'],
  ['chhiyasi'], ['sattasi'], ['athasi', 'atthasi'], ['navasi', 'nawasi'], ['nabbe'],
  ['ikyanve', 'ikyaanve'], ['banve', 'baanve'], ['tiranve', 'tiraanve'], ['chauranve'], ['pachanve', 'pachaanve'],
  ['chhiyanve'], ['sattanve'], ['atthanve', 'athanve'], ['ninyanve', 'ninanve'], ['sau'],
];

/** Devanagari words speech engines commonly emit for 1–20 and round numbers. */
const HINDI_DEVANAGARI: Record<string, number> = {
  एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, छे: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
  ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15, पन्द्रह: 15, सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, बीस: 20,
  पच्चीस: 25, तीस: 30, पैंतीस: 35, चालीस: 40, पैंतालीस: 45, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90, सौ: 100,
};

const ENGLISH_UNITS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const ENGLISH_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

const WORDS = new Map<string, number>();
HINDI_ROMAN.forEach((spellings, i) => spellings.forEach((w) => WORDS.set(w, i + 1)));
for (const [w, n] of Object.entries(HINDI_DEVANAGARI)) WORDS.set(w, n);
ENGLISH_UNITS.forEach((w, n) => n > 0 && WORDS.set(w, n));
ENGLISH_TENS.forEach((w, i) => w && WORDS.set(w, i * 10));
WORDS.set('hundred', 100);
WORDS.set('fourty', 40);

const DEVANAGARI_DIGITS = '०१२३४५६७८९';

/** Turns Devanagari digits into ASCII digits ("१५" -> "15"). */
export const asciiDigits = (s: string) => s.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));

/** One word (or digit string) -> its number, or undefined. "pandrah" -> 15, "twenty" -> 20, "१२" -> 12. */
export function wordToNumber(word: string): number | undefined {
  const w = asciiDigits(word.toLowerCase().trim());
  if (/^\d+$/.test(w)) return Number(w);
  return WORDS.get(w) ?? WORDS.get(w.replace(/-/g, ''));
}

/**
 * Finds numbers in a token list, joining English compounds ("twenty five" / "twenty-five" -> 25) and
 * "ek sau" / "one hundred" -> 100. Returns [tokenIndex, tokenCount, value] for each number found.
 */
export function findNumbers(tokens: string[]): { at: number; len: number; value: number }[] {
  const out: { at: number; len: number; value: number }[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]!.toLowerCase();
    const hyphen = /^([a-z]+)-([a-z]+)$/.exec(t);
    if (hyphen && ENGLISH_TENS.includes(hyphen[1]!) && ENGLISH_UNITS.indexOf(hyphen[2]!) > 0 && ENGLISH_UNITS.indexOf(hyphen[2]!) < 10) {
      out.push({ at: i, len: 1, value: ENGLISH_TENS.indexOf(hyphen[1]!) * 10 + ENGLISH_UNITS.indexOf(hyphen[2]!) });
      continue;
    }
    const n = wordToNumber(t);
    if (n === undefined) continue;
    const next = tokens[i + 1]?.toLowerCase();
    const nextN = next === undefined ? undefined : wordToNumber(next);
    if (ENGLISH_TENS.includes(t) && nextN !== undefined && nextN >= 1 && nextN <= 9 && ENGLISH_UNITS.includes(next!)) {
      out.push({ at: i, len: 2, value: n + nextN });
      i++;
    } else if ((t === 'ek' || t === 'one' || t === 'एक') && nextN === 100) {
      out.push({ at: i, len: 2, value: 100 });
      i++;
    } else out.push({ at: i, len: 1, value: n });
  }
  return out;
}

/** Every number word known (for building grammars). */
export const numberWords = (): string[] => [...WORDS.keys()];

/** Ordinals for "teesra joke", "3rd joke", "third joke". */
const ORDINALS: Record<string, number> = {
  pehla: 1, pehle: 1, pahla: 1, first: 1, पहला: 1, पहले: 1,
  doosra: 2, dusra: 2, doosre: 2, second: 2, दूसरा: 2, दूसरे: 2,
  teesra: 3, tisra: 3, teesre: 3, third: 3, तीसरा: 3, तीसरे: 3,
  chautha: 4, chauthe: 4, fourth: 4, चौथा: 4, चौथे: 4,
  paanchva: 5, panchva: 5, paanchvan: 5, fifth: 5, पांचवा: 5, पाँचवा: 5, पांचवां: 5,
  chhatha: 6, chhata: 6, sixth: 6, छठा: 6,
  saatva: 7, satva: 7, seventh: 7, सातवां: 7, सातवा: 7,
  aathva: 8, athva: 8, eighth: 8, आठवां: 8, आठवा: 8,
  nauva: 9, ninth: 9, नौवां: 9,
  dasva: 10, tenth: 10, दसवां: 10,
};

/** "teesra" -> 3, "3rd" -> 3, otherwise undefined. */
export function ordinalToNumber(word: string): number | undefined {
  const w = asciiDigits(word.toLowerCase());
  const m = /^(\d+)(?:st|nd|rd|th|वां|वा)$/.exec(w);
  return m ? Number(m[1]) : ORDINALS[w];
}
