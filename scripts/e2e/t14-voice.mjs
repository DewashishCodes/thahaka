// Phase 5: voice setup, spoken debrief and voice edits, driven through the text fallback (headless Chrome has no
// working speech recognition). Speech output is captured by stubbing speechSynthesis. Run with no keys.
import path from 'node:path';
import { here, launch, makeWav, sleep } from './harness.mjs';

const wav = path.join(here, 't14.wav');
makeWav(wav, [{ sec: 2, kind: 'silence' }]);
const b = await launch({ wav, port: 9346, profile: path.join(here, 'profile-t14') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);

// Capture everything the app says out loud.
await b.cdp('Page.addScriptToEvaluateOnNewDocument', {
  source: `localStorage.setItem('thahaka.locale', 'hinglish'); window.__said = []; if (window.speechSynthesis) window.speechSynthesis.speak = (u) => { window.__said.push(u.text); setTimeout(() => u.onend && u.onend(), 10); };`,
});

const say = async (text) => {
  await b.eval(`(() => {
    const kb = document.querySelector('button[aria-label="Type karo"]');
    if (kb && kb.getAttribute('aria-pressed') !== 'true') kb.click();
    return true;
  })()`);
  await sleep(100);
  await b.eval(`(() => {
    const input = [...document.querySelectorAll('form input')].pop();
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, ${JSON.stringify(text)});
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.form.requestSubmit();
    return true;
  })()`);
  await sleep(600);
};
const said = () => b.eval('window.__said.join(" | ")');
const titles = () => b.eval(`[...document.querySelectorAll('article[data-joke] h3')].map(h => h.innerText)`);
const page = () => b.text();

try {
  // Voice setup on Home
  await b.goto('http://localhost:3000/');
  await b.waitFor(`document.body.innerText.includes('Aaj ka set')`);
  await say('Canvas Laugh Club, Bandra, around pandrah log, Hinglish set.');
  check('setup confirmation spoken', (await said()).replaceAll(' | ', ' ').includes('Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho.'), await said());
  await say('crowd bees hai');
  check('correction "crowd bees hai" -> 20', (await said()).includes('Canvas, 20 log, Hinglish.'));
  await say('kuch nahi');
  check('nothing understood -> PRD help line', (await page()).includes("Samjha nahi. Bolo jaise: 'Canvas, Bandra, 15 log, Hinglish'."));

  // Report: debrief and voice edits on the demo set
  await b.goto('http://localhost:3000/set/demo');
  await b.waitFor(`document.querySelectorAll('article[data-joke]').length > 0`);
  const before = await titles();
  console.log('  jokes:', JSON.stringify(before));
  await b.eval(`window.__said = []`);
  await b.click('▶ Replay');
  await sleep(500);
  check('Replay speaks the debrief (browser voice, no keys)', /\d+ jokes, [\d.]+ laughs per minute\./.test(await said()), await said());

  await say('Joke 3 ka naam auto wala rakho');
  check('rename', (await titles())[2]?.includes('auto wala'));
  check('undo toast shown', (await page()).includes('Undo'));
  await b.click('Undo');
  await sleep(500);
  check('undo restores the title', (await titles())[2] === before[2]);

  await say('Joke 2 ko rewrite tag karo');
  check('tag', (await page()).includes('#rewrite'));
  await say('Joke 2 note: second line cut karna hai');
  check('note', (await page()).includes('second line cut karna hai'));
  await say('Joke 4 wala laugh real tha');
  check('confirm laugh', /Joke 4: \d+ laugh confirm/.test(await page()));

  await say('Four aur five ek hi joke hai');
  check('merge asks first', (await page()).includes('Joke 4 aur 5 merge karun? Haan ya nahi?') && (await said()).includes('merge karun'));
  await say('haan');
  check('merge on "haan"', (await titles()).length === before.length - 1);
  await b.click('Undo');
  await sleep(500);
  check('undo merge', (await titles()).length === before.length);

  await say('Joke 5 hatao');
  check('delete asks first', (await page()).includes('Joke 5 hata dun? Haan ya nahi?'));
  await say('nahi');
  check('"nahi" cancels', (await titles()).length === before.length && (await page()).includes('kuch nahi badla'));

  await b.eval(`window.__said = []`);
  await say('Debrief dobara sunao');
  check('replay by voice', /laughs per minute/.test(await said()));

  await say('Kuch bhi random');
  check('help line on no match', (await page()).includes("Samjha nahi. Bolo jaise: 'joke 3 ka naam … rakho'."));

  await say('जोक 3 का नाम ऑटो वाला रखो');
  check('Devanagari rename', (await titles())[2]?.includes('ऑटो वाला'));

  // Word fix: select a word in the transcript, then say the correction
  await b.click('Fix a word');
  await sleep(200);
  const word = await b.eval(`(() => { const w = document.querySelector('section[aria-label=Transcript] li button'); w.click(); return w.innerText; })()`);
  await sleep(200);
  await say('galat hai, chai-wala bola tha');
  check('fix word', (await page()).includes(`“${word}” → “chai-wala”`), word);
  check('help sheet present', (await page()).toLowerCase().includes('voice commands'));
} catch (e) {
  console.log('FAIL  ' + e.message);
  console.log((await b.text().catch(() => '')).slice(0, 800));
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug/.test(l)).join('\n'));
  b.close();
}
