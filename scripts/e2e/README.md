# Browser E2E checks

Headless Chrome driven over the DevTools protocol (`harness.mjs`, no dependencies) with a **fake microphone fed from generated WAV files**, so recording, banners, auto-stop and analysis can be tested deterministically. Provider calls are faked inside the browser (CDP Fetch interception), so no API keys are needed.

Setup (once):
```
powershell -File scripts/e2e/gen-speech.ps1   # synthetic speech.wav + haha.wav (Windows voice)
node scripts/e2e/compose.mjs                  # composite.wav: room, speech, "ha ha", claps, speech
```
(Run `compose.mjs` from `scripts/e2e/`.) Then build and start the app with no keys on :3000 (`npm run build && npm start`) and run any test, e.g. `node scripts/e2e/t1-record.mjs`. Each prints PASS/FAIL lines. Set `CHROME` to use a different Chrome binary.

| Test | Covers |
|---|---|
| t1-record | room check, countdown, meter, clipping banner, chunks saved, playback |
| t2-recover | refresh mid-set → recovery prompt → recovered audio → analysed |
| t3-autostop | too-far banner, 90 s auto-stop (~2 min) |
| t4-denied | mic denied explainer, demo still reachable |
| t5-lab / t7-lab-controls | Lab analysis, sliders, merge gap, label import → precision/recall |
| t6-autoanalyse | record → YAMNet frames per segment (speech vs room) |
| t8-fallback | model blocked → energy-only detector (`BLOCK_MODEL=1`) |
| t9-transcript | mocked provider: 429 retry, untranscribed chunk, script toggle, seek; `NOKEY=1` for key-not-set |
| t10-compare | Lab → Compare providers with mocked keys |
| t11-report | demo report with no keys (`DEMO_ONLY=1`), then the full pipeline with mocked transcript + LLM |
| t12-demo-export / t13-demo-seed | export → `build:demo` → seed and play the demo bundle |
| t15-offline | set saved offline → "Processing when online" → analysed on the online event; crowd 5 → low confidence |
| t14-voice | voice setup, spoken debrief, every voice edit, confirm, undo, help line, Devanagari, word fix (typed path, no keys) |

t6 writes `t6.wav`, which t9–t12 reuse, so run it first.
On Linux, run as root with `CHROME=/opt/pw-browsers/chromium-1243/chrome-linux64/chrome NO_SANDBOX=1`.
