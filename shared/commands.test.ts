import { describe, expect, it } from 'vitest';
import { describeCommand, isDestructive, parseCommand, parseYesNo, type Command } from './commands';

const one = (text: string, ctx = {}) => {
  const out = parseCommand(text, ctx);
  expect(out, text).toHaveLength(1);
  return out[0]!;
};

describe('parseCommand: Roman', () => {
  it.each<[string, Command]>([
    ['Joke 3 ka naam auto wala rakho', { intent: 'rename', joke: 3, title: 'auto wala' }],
    ['Joke 3 ka naam Bangalore traffic rakho', { intent: 'rename', joke: 3, title: 'Bangalore traffic' }],
    ['rename joke 3 to Bangalore traffic', { intent: 'rename', joke: 3, title: 'Bangalore traffic' }],
    ['joke teen ka naam Mummy aur gym rakh do', { intent: 'rename', joke: 3, title: 'Mummy aur gym' }],
    ['joke 2 ko auto wala naam do', { intent: 'rename', joke: 2, title: 'auto wala' }],
    ['teesre joke ka title chai pe charcha rakho', { intent: 'rename', joke: 3, title: 'chai pe charcha' }],
    ['Five aur six ek hi joke hai', { intent: 'merge', a: 5, b: 6 }],
    ['merge 5 aur 6', { intent: 'merge', a: 5, b: 6 }],
    ['merge joke 5 and joke 6', { intent: 'merge', a: 5, b: 6 }],
    ['joke 5 aur 6 merge karo', { intent: 'merge', a: 5, b: 6 }],
    ['paanch aur chhe same joke hai', { intent: 'merge', a: 5, b: 6 }],
    ['Joke 7 ko rewrite tag karo', { intent: 'tag', joke: 7, tag: 'rewrite' }],
    ['Joke 2 ko rewrite tag karo', { intent: 'tag', joke: 2, tag: 'rewrite' }],
    ['tag joke 4 as keep', { intent: 'tag', joke: 4, tag: 'keep' }],
    ['joke 1 pe tag lagao cut', { intent: 'tag', joke: 1, tag: 'cut' }],
    ['joke 8 ko new tag karo', { intent: 'tag', joke: 8, tag: 'new' }],
    ['Joke 2 note: second line cut karna hai', { intent: 'note', joke: 2, note: 'second line cut karna hai' }],
    ['note for joke 4 act out bada karo', { intent: 'note', joke: 4, note: 'act out bada karo' }],
    ['joke 6 pe note likho ki pause lamba karo', { intent: 'note', joke: 6, note: 'pause lamba karo' }],
    ['Joke 4 wala laugh real tha', { intent: 'confirmLaugh', joke: 4, real: true }],
    ['joke 4 wala laugh fake tha', { intent: 'confirmLaugh', joke: 4, real: false }],
    ['joke 4 ka laugh asli tha', { intent: 'confirmLaugh', joke: 4, real: true }],
    ['joke chaar ki hansi nakli thi', { intent: 'confirmLaugh', joke: 4, real: false }],
    ['the laugh in joke 2 was real', { intent: 'confirmLaugh', joke: 2, real: true }],
    ['Debrief dobara sunao', { intent: 'replay' }],
    ['phir se sunao', { intent: 'replay' }],
    ['replay debrief', { intent: 'replay' }],
    ['Joke 9 hatao', { intent: 'delete', joke: 9 }],
    ['delete joke 9', { intent: 'delete', joke: 9 }],
    ['joke 9 ko hata do', { intent: 'delete', joke: 9 }],
    ['Galat hai, chai-wala bola tha', { intent: 'fixWord', word: 'chai-wala' }],
    ['chai-wala bola tha', { intent: 'fixWord', word: 'chai-wala' }],
    ['sahi word Bandra hai', { intent: 'fixWord', word: 'Bandra' }],
  ])('%s', (text, cmd) => expect(one(text)).toEqual(cmd));
});

describe('parseCommand: English (the English help sheet)', () => {
  it.each<[string, Command]>([
    ['Rename joke 3 to Bangalore traffic', { intent: 'rename', joke: 3, title: 'Bangalore traffic' }],
    ['Merge 5 and 6', { intent: 'merge', a: 5, b: 6 }],
    ['Tag joke 7 as rewrite', { intent: 'tag', joke: 7, tag: 'rewrite' }],
    ['Note for joke 2: cut the second line', { intent: 'note', joke: 2, note: 'cut the second line' }],
    ['The laugh in joke 4 was fake', { intent: 'confirmLaugh', joke: 4, real: false }],
    ['It should be chai-wala', { intent: 'fixWord', word: 'chai-wala' }],
    ['the word is Bandra', { intent: 'fixWord', word: 'Bandra' }],
    ['Replay the debrief', { intent: 'replay' }],
    ['Play the debrief', { intent: 'replay' }],
    ['Delete joke 9', { intent: 'delete', joke: 9 }],
  ])('%s', (text, cmd) => expect(one(text)).toEqual(cmd));
});

describe('parseCommand: Devanagari', () => {
  it.each<[string, Command]>([
    ['जोक 3 का नाम ऑटो वाला रखो', { intent: 'rename', joke: 3, title: 'ऑटो वाला' }],
    ['जोक ३ का नाम Bangalore traffic रखो', { intent: 'rename', joke: 3, title: 'Bangalore traffic' }],
    ['पांच और छह एक ही जोक है', { intent: 'merge', a: 5, b: 6 }],
    ['जोक 7 को रीराइट टैग करो', { intent: 'tag', joke: 7, tag: 'rewrite' }],
    ['जोक 2 नोट दूसरी लाइन काटनी है', { intent: 'note', joke: 2, note: 'दूसरी लाइन काटनी है' }],
    ['जोक 4 वाला लाफ रियल था', { intent: 'confirmLaugh', joke: 4, real: true }],
    ['जोक 4 वाला लाफ फेक था', { intent: 'confirmLaugh', joke: 4, real: false }],
    ['डिब्रीफ दोबारा सुनाओ', { intent: 'replay' }],
    ['जोक 9 हटाओ', { intent: 'delete', joke: 9 }],
    ['गलत है चायवाला बोला था', { intent: 'fixWord', word: 'चायवाला' }],
  ])('%s', (text, cmd) => expect(one(text)).toEqual(cmd));
});

describe('parseCommand: context and misses', () => {
  it('"is joke" uses the current joke', () => {
    expect(one('is joke ko keep tag karo', { currentJoke: 5 })).toEqual({ intent: 'tag', joke: 5, tag: 'keep' });
  });
  it.each(['Kuch bhi random', 'joke', 'naam rakho', '', 'merge 5 aur 5', 'aaj mausam accha hai'])('no match: %s', (t) =>
    expect(parseCommand(t)).toEqual([]),
  );
});

describe('parseYesNo', () => {
  it.each(['haan', 'Haan.', 'yes', 'ha', 'kar do', 'हाँ', 'haan kar do', 'ok'])('yes: %s', (t) => expect(parseYesNo(t)).toBe(true));
  it.each(['nahi', 'no', 'mat karo', 'नहीं', 'nahi rehne do', 'cancel'])('no: %s', (t) => expect(parseYesNo(t)).toBe(false));
  it('neither', () => expect(parseYesNo('pata nahi kya')).toBeNull());
});

describe('describeCommand', () => {
  it('labels commands and flags destructive ones', () => {
    expect(describeCommand({ intent: 'merge', a: 5, b: 6 })).toBe('Merge jokes 5 and 6');
    expect(isDestructive({ intent: 'delete', joke: 9 })).toBe(true);
    expect(isDestructive({ intent: 'tag', joke: 9, tag: 'keep' })).toBe(false);
  });
});
