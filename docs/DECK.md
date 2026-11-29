# Thahaka: pitch deck text

> Text for the PDF deck (PRD §12: ≤ 30 pages, ≤ 10 MB, **all key points as text**). One `##` = one slide. Put the slide text on the slide as real text, not inside images, so it stays selectable. Suggested visuals are in *italics*. Screenshots are in `docs/screenshots/`.
>
> Numbers marked **(est.)** are our working assumptions, not measured market data. Keep the label on the slide or replace them with sourced figures.

---

## 1. Thahaka · ठहाका

**Your set, heard back.**
A voice-first coach for open-mic comedians. Record a set; Thahaka finds every laugh, splits the set into jokes, and tells you out loud what landed, where it went dead, and whether it was the joke or the room.

Scaler × Wispr Flow, "India Runs on Voice", Round 2 · Livelihoods and small business · Dewashish Lambore

*Visual: the logotype over a dim open-mic stage photo.*

## 2. The problem

- India's comedy scene runs on **hundreds of open mics a week** across Mumbai, Bengaluru, Pune, Delhi and Hyderabad, plus tier-2 cities.
- A new comic does **3–5 sets a week**, each **5–7 minutes**, to crowds of **5–40 people**, mostly in **Hinglish**.
- Their only feedback is a phone recording they rewatch for hours, or more often just their memory.
- Small, unpredictable rooms make **one bad night feel like a bad joke**. Good material gets cut, and weak material survives for months.
- Every comic who wants to go pro is building a small business, and right now they're running it with no data.

## 3. Why existing tools don't fit

- Generic transcription apps don't hear **laughter**, which is the only signal a comic cares about.
- They're tuned for clean English, not a **noisy café in Hinglish**, and their noise suppression erases the crowd.
- They make you type and tap. On stage, and in the 2 minutes after, a comic has **a phone in one hand and a mic in the other**.
- Nobody separates **"the joke is weak"** from **"the room was cold"**.

## 4. The solution

**Press record → perform → hear your debrief.**

1. **Voice setup:** "Canvas Laugh Club, Bandra, pandrah log, Hinglish set." → "Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho."
2. **Record:** a room check sets the noise baseline. Mic filters are off so laughs survive. Audio is saved every 5 s.
3. **Analyse:** laughs (on the phone), Hinglish transcript, joke split, scores.
4. **Spoken debrief within 60 s of STOP:** "5 jokes, 2.4 laughs per minute. Sabse bada laugh: Mummy ko lagta hai, 5 seconds. Dead zone 2:05 pe, 62 seconds bina laugh."
5. **Edit by voice:** "Joke 3 ka naam auto wala rakho", "Five aur six ek hi joke hai", "Joke 4 wala laugh fake tha".

*Visual: the three phone screenshots side by side.*

## 5. Voice is the interface, not a feature

- **Before the set:** setup by voice, in Hinglish, with Hindi number words ("pandrah log", "bees").
- **During the set:** the set itself is the input. The app listens to the comic **and the room**.
- **After the set:** the debrief is **spoken**, because the comic is walking off stage, not reading.
- **Editing:** 8 voice intents in **Roman and Devanagari** ("जोक 3 का नाम ऑटो वाला रखो"). Destructive edits always ask "Haan ya nahi?", and every edit can be undone for 10 s.
- Misheard? The comic gets two buttons for the two likeliest meanings, or a one-line example of what to say.

## 6. "Bad joke or bad room?"

- Each joke gets a **room-relative score**: its laughs ÷ the median joke's laughs that night.
- 1.0 means average for this room. Above 1 means it beat the room. A low score with a room-relative score near 1 means **the room was cold, not the joke**.
- Crowd under 8, or fewer than 3 laughs? Every score says **"Low confidence, small room"**. We'd rather be honest than precise.
- *(Next)* The same joke across nights: "Strong joke", "Weak joke" or "Room-dependent".

## 7. How it works

- **Laughs:** Google YAMNet runs **in the browser**, offline. A frame counts as a laugh only if its score is ≥ 0.6 **and** it is ≥ 6 dB above the room's own baseline. Unsure laughs (0.4–0.6) are drawn dotted and confirmed by voice.
- **Transcript:** chunks are cut at pauses and laugh starts (≤ 28 s). Mostly-laughter chunks are skipped. Bodhan `indic-transcribe` → Bodhan transliteration to **Roman, never translated**.
- **Jokes:** each laugh ends a joke; an LLM (Groq) refines the split and titles, checked with a schema and never allowed to invent a laugh.
- **Voice:** Chrome Web Speech (hi-IN) → regex grammar in both scripts → LLM fallback. Debrief via Bodhan TTS → browser voice fallback.
- **Privacy:** sets stay on the phone (IndexedDB). Keys stay on the server.

*Visual: the pipeline as one row of boxes: mic → YAMNet → chunker → STT → jokes → debrief.*

## 8. Users

**Primary: the open-mic comedian.**
- Age 18–35. Amateur to early-career.
- Hinglish, plus Marathi, Kannada, Tamil and Bengali words, with strong regional accents.
- An Android phone in Chrome, on a stool or a stand, in a noisy café or bar.
- 3–5 sets a week × 5–7 minutes.

**Secondary:** open-mic hosts (which comics to book back), and comedy coaches and writing groups (shared notes on the same joke).

## 9. The numbers

- Comics per city on the open-mic circuit: **~300–1,000 (est.)**, across 5 metros plus tier-2 cities.
- Sets per comic per week: **3–5**. Set length: **5–7 min**.
- Time a comic spends reviewing one recording today: **30–60 min (est.)**. Thahaka: **under 2 minutes**, mostly listening.
- **Our cost per 6-minute set:** at most ₹0.60 of Bodhan transcription (₹0.10/min), less in practice because laughter and silence aren't sent. Groq LLM calls fit in the free tier at prototype scale.
- At 4 sets a week, one comic costs us **< ₹10 a month (est.)**.

## 10. Dependencies and their risks

| Dependency | Used for | Cost | Availability risk | If it fails |
|---|---|---|---|---|
| Bodhan `indic-transcribe` | Hinglish transcript | ₹0.10/min; ₹10 free credit | Startup API; credits; 30 s request limit | Switch to Sarvam or Groq with one env var |
| Bodhan `indic-speak`, `/transliterate` | Debrief voice, Roman script | Per call | Keys can be scoped per model (we hit this: our key had STT only) | Browser voice; original script |
| Sarvam `saaras:v4` | Alternative STT | ₹0.49/min (list price) | Supported, **untested** | Bodhan or Groq |
| Groq (`whisper-large-v3`, `gpt-oss-20b`) | Fallback STT, joke split, voice commands | Free tier; $0.111/audio hour | Rate limits; models get retired (Llama ids shut down 16 Aug 2026) | Heuristic split; regex commands; model id in env |
| Chrome Web Speech | Voice input | Free | Chrome only; needs network | Text box + "Voice commands need Chrome" |
| YAMNet (TF.js, bundled) | Laughs | Free, offline | None at runtime | Energy-only detector |

**The app runs with zero keys:** the demo, laughs, heuristic jokes, scores, the browser-voice debrief and regex commands all work offline.

## 11. Launch plan

- **Weeks 1–2 (Dec):** 10 comics from 3 Mumbai and Pune open mics use it on real sets. We tune laugh thresholds on their hand-labelled recordings (target ≥ 80% recall and precision).
- **Weeks 3–6:** partner with **2–3 open-mic hosts**: a QR code at the sign-up sheet, and the host gets a room report per show.
- **Month 2:** joke history across nights ("Strong joke / Room-dependent"), more languages (Marathi, Kannada), and an installable Android PWA.
- **Month 3:** freemium. Free for 8 sets a month; **₹99/month** for unlimited sets, history and export. Hosts' room analytics in a paid tier.
- **Growth loop:** comics share their "biggest laugh" clip and score card on Instagram, tagged with the venue.

## 12. What's built (Round 2 prototype)

- Working end to end, by voice: setup → record → laughs → transcript → jokes → spoken debrief → report → voice edits.
- `docker compose up` with no keys shows the app and a full demo report.
- 221 unit tests plus headless-browser checks. Every provider call is mocked in tests.
- Open source (MIT): github.com/DewashishCodes/thahaka

## 13. Ask / next

- Comedians and open-mic hosts willing to test it on real sets.
- Provider credits (Bodhan, Sarvam) to run a 50-comic pilot.
- **Round 3:** exclude the comic's own laugh using a voice sample, and add joke history across nights.

**Thahaka. Har set ka hisaab.**
