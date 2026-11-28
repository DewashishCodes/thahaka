import path from 'node:path';
import { here, launch, sleep } from './harness.mjs';
const b = await launch({ wav: path.join(here, 't6.wav'), port: 9343, profile: path.join(here, 'profile-t11') });
const check = (name, ok, extra = '') => console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  — ' + extra : ''}`);
const text = () => b.text();
try {
  // A) Demo report with no keys
  await b.goto('http://localhost:3000/set/demo');
  await b.waitFor(`!!document.querySelector('section[aria-label=Summary]')`, 10000);
  const summary = await b.eval(`document.querySelector('section[aria-label=Summary]').innerText.split(String.fromCharCode(10)).join(' ')`);
  console.log('  demo summary:', summary);
  check('demo: summary bar (jokes, LPM, dead zones, best)', /Jokes 5/.test(summary) && /Laughs\/min 0?\.?\d/.test(summary) && /Dead zones 3/.test(summary) && /Mummy ko lagta hai/.test(summary));
  check('demo: 5 joke cards', (await b.eval(`document.querySelectorAll('article[data-joke]').length`)) === 5);
  const card3 = await b.eval(`document.querySelector('article[data-joke="3"]').innerText.split(String.fromCharCode(10)).join(' ')`);
  console.log('  card 3:', card3);
  check('demo: card has strength, score, room-relative', /Big/.test(card3) && /Score 12\.6/.test(card3) && /Room-relative \d/.test(card3));
  check('demo: uncertain laugh flagged on joke 4', /uncertain/.test(await b.eval(`document.querySelector('article[data-joke="4"]').innerText`)));
  check('demo: transcript with dead-zone marking', await b.eval(`document.querySelectorAll('section[aria-label=Transcript] button.border-dead').length > 0`));
  await b.eval(`document.querySelector('article[data-joke="1"] button[aria-label="Bad joke ya bad room?"]').click()`);
  await sleep(200);
  check('demo: "Bad joke ya bad room?" explainer opens', /median joke/.test(await b.eval(`document.querySelector('[role=note]')?.innerText ?? ''`)));

  if (process.env.DEMO_ONLY) throw Object.assign(new Error('demo only'), { skip: true });
  // B) Recorded set: model blocked -> energy laughs; mocked transcript + LLM split
  let segCalls = 0;
  await b.block(['*/models/yamnet/*']);
  await b.intercept(['*/api/health*', '*/api/transcribe*', '*/api/segment*'], async (req) => {
    if (req.url.includes('/api/health')) return { status: 200, body: { stt: { bodhan: true, sarvam: false, groq: true }, llm: true, tts: false, sttDefault: 'bodhan' } };
    if (req.url.includes('/api/transcribe')) return { status: 200, body: { text: 'yeh joke ka punchline hai ekdum mast', provider: 'bodhan', ms: 50 } };
    segCalls++;
    const body = JSON.parse(req.postData ?? '{}');
    // Merge everything into one AI joke with a Hinglish title.
    return { status: 200, body: { model: 'mock', jokes: [{ title: 'Pura set ek joke', start: 0, end: Math.max(...body.laughs.map((l) => l.end)), punchlineSegmentIndex: body.segments[0]?.index ?? -1, laughIds: body.laughs.map((l) => l.id), isCrowdWork: false }] } };
  });
  await b.goto('http://localhost:3000/record');
  const tRoom = Date.now();
  await b.waitFor(`document.body.innerText.includes('START')`, 30000);
  console.log(`  room check took ${((Date.now() - tRoom) / 1000).toFixed(1)} s`);
  await b.click('START');
  await b.waitFor(`document.body.innerText.includes('RECORDING')`, 6000);
  await sleep(40000);
  await b.click('STOP');
  await b.waitFor(`location.pathname.startsWith('/set/')`, 10000);
  await b.waitFor(`!!document.querySelector('[aria-label="Analysis progress"]')`, 5000);
  check('progress screen with steps', /Laughs dhoondh rahe hain/.test(await text()) && /Jokes alag kar rahe hain/.test(await text()));
  await b.waitFor(`!!document.querySelector('section[aria-label=Summary]')`, 90000);
  const prog = await b.eval(`document.querySelector('[aria-label="Analysis progress"]').innerText.split(String.fromCharCode(10)).join(' | ')`);
  console.log('  steps:', prog);
  check('all steps ticked, AI split used', (prog.match(/✓/g) ?? []).length === 4 && /AI split/.test(prog));
  check('LLM called once', segCalls === 1, `${segCalls} calls`);
  const cards = await b.eval(`[...document.querySelectorAll('article[data-joke]')].map(a => a.innerText.split(String.fromCharCode(10)).join(' '))`);
  console.log('  cards:', JSON.stringify(cards));
  check('AI joke title on the card', cards.some((c) => c.includes('Pura set ek joke')));
  check('energy-only laughs show as uncertain + low confidence', cards.some((c) => /uncertain/.test(c)) && /Low confidence, small room/.test(await text()));
} catch (e) {
  if (!e.skip) {
    console.log('FAIL  ' + e.message);
    console.log((await text().catch(() => '')).slice(0, 900));
  }
} finally {
  console.log('--- console ---\n' + b.logs.filter((l) => !/^debug|YAMNet unavailable|at /.test(l)).join('\n'));
  b.close();
}
