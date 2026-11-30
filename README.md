<p align="center">
  <img src="docs/readme/banner.svg" alt="Thahaka · ठहाका: your set, heard back" width="100%">
</p>

<p align="center">
  <a href="https://thahaka.dewashish-lambore.workers.dev"><img alt="Live demo" src="https://img.shields.io/badge/live%20demo-thahaka.workers.dev-ffc21a?style=for-the-badge&labelColor=141414"></a>
  <a href="#-run-it-one-command-no-keys"><img alt="docker compose up" src="https://img.shields.io/badge/docker%20compose-up-141414?style=for-the-badge&logo=docker&logoColor=white"></a>
  <a href="https://youtu.be/BIru2LXQnxU"><img alt="Demo video" src="https://img.shields.io/badge/demo%20video-YouTube-ff0000?style=for-the-badge&logo=youtube&logoColor=white&labelColor=141414"></a>
  <a href="docs/Thahaka-pitch-deck.pdf"><img alt="Pitch deck" src="https://img.shields.io/badge/pitch%20deck-PDF-ee4b2b?style=for-the-badge&labelColor=141414"></a>
</p>

<p align="center">
  <img alt="TypeScript strict" src="https://img.shields.io/badge/TypeScript-strict-3178c6?logo=typescript&logoColor=white">
  <img alt="React 19" src="https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black">
  <img alt="Vite" src="https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white">
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5-000000?logo=express&logoColor=white">
  <img alt="TensorFlow.js YAMNet" src="https://img.shields.io/badge/YAMNet-TF.js%20in%20the%20browser-ff6f00?logo=tensorflow&logoColor=white">
  <img alt="249 tests" src="https://img.shields.io/badge/tests-249%20passing-1f7a45?logo=vitest&logoColor=white">
  <img alt="PWA" src="https://img.shields.io/badge/PWA-works%20offline-5a0fc8">
  <img alt="Works with no keys" src="https://img.shields.io/badge/API%20keys-optional-7a4f00">
  <img alt="MIT" src="https://img.shields.io/badge/licence-MIT-lightgrey">
</p>

## 🐳 Run it: one command, no keys

```bash
git clone https://github.com/DewashishCodes/thahaka.git && cd thahaka && docker compose up --build
```

Then open **http://localhost:3000** in **Chrome**. No `.env` and no API keys needed: the demo set, laugh detection, joke split, scores, the spoken debrief and voice commands all work out of the box. Verified from a fresh clone with every key empty.

<p align="center">
  <b>Press record and perform.</b> Thahaka listens to your set <i>and</i> the room, finds every laugh, splits the set into jokes,<br>
  and tells you <b>out loud</b> what landed, where the room went quiet, and whether a weak night was the joke's fault or the room's.<br>
  Then you fix the report <b>by voice</b>, in Hinglish, Hindi or English.
</p>

<p align="center">
  <img src="docs/readme/hero.png" alt="Home with voice setup, the live record stage with the laugh meter, and the report with the set waveform" width="100%">
</p>

<p align="center">
  Built for the <b>Scaler × Wispr Flow "India Runs on Voice"</b> hackathon (Round 2: livelihoods and small business).
</p>

---

## Contents

- [Run it with Docker](#-run-it-one-command-no-keys)
- [Demo video](#-demo-video)
- [The problem](#-the-problem)
- [What it does, in one minute](#-what-it-does-in-one-minute)
- [Quick start](#-quick-start)
- [A tour of the app](#-a-tour-of-the-app)
- [Voice, everywhere](#%EF%B8%8F-voice-everywhere)
- [Architecture](#%EF%B8%8F-architecture)
- [How the analysis works](#-how-the-analysis-works)
- [Providers, and why](#-providers-and-why)
- [Keys and settings](#-keys-and-settings)
- [API reference](#-api-reference)
- [Data model and privacy](#-data-model-and-privacy)
- [Project layout](#-project-layout)
- [Testing](#-testing)
- [Deployment](#-deployment)
- [The demo set](#-the-demo-set)
- [Known limits](#-known-limits)
- [Docs](#-docs)

---

## 🎬 Demo video

<p align="center">
  <a href="https://youtu.be/BIru2LXQnxU"><img src="https://img.youtube.com/vi/BIru2LXQnxU/maxresdefault.jpg" alt="Watch the Thahaka demo on YouTube" width="80%"></a><br>
  <sub>▶ <a href="https://youtu.be/BIru2LXQnxU">Watch on YouTube</a></sub>
</p>

## 🎤 The problem

India's open-mic scene runs on hundreds of shows a week: crowds of 5–40 people in noisy cafés, mostly in **Hinglish**. A new comic's only feedback is a phone recording they rewatch for hours, at 1 a.m., trying to remember which joke got what.

And small, unpredictable rooms lie. Eight tired people on a Tuesday make a good joke look dead, so **good material gets cut and weak material survives**. Comics need three answers, fast:

1. **Which jokes landed**, and how hard?
2. **Where did the set go dead?**
3. **Bad joke, or bad room?**

Thahaka answers all three within a minute of walking off stage, and says them out loud, because your hands are holding a mic, a phone and probably a chai.

## ⚡ What it does, in one minute

| Before the set | During the set | Right after STOP | Later, on the way home |
|---|---|---|---|
| 🎙️ **Say** the venue, area, crowd and language: *"Canvas Laugh Club, Bandra, around pandrah log, Hinglish set"* | 📈 A dark **stage view** readable from a stool: timer, live room waveform, a stepped **laugh meter**, laugh moments | 🧠 Laughs found **on the phone**, Hinglish transcript, jokes split and scored | 🗣️ **Edit by voice**: rename, merge, tag, note, confirm a laugh, fix a word, undo |
| 🔇 A **10 s room check** sets the noise baseline | 💾 Saved every 5 s, so a crash or refresh never loses a set | 🔊 A **spoken debrief**: *"5 jokes, 6 laughs per minute. Biggest laugh: …"* | 📊 A **waveform report**: laughs in turmeric, dead air in tomato, tap to replay |

**It works with zero API keys.** The demo, laugh detection, the joke split, every metric, the browser-voice debrief and voice commands all run with no `.env` at all. Keys only add transcripts, the AI joke split and a nicer voice.

## 🚀 Quick start

### Docker (one command, no keys)

```bash
git clone https://github.com/DewashishCodes/thahaka.git
cd thahaka
docker compose up --build
```

Open **http://localhost:3000** in **Chrome**. Voice input uses Chrome's Web Speech API; other browsers get a text box.

### Node (20.19+)

```bash
npm install
npm run build
npm start            # http://localhost:3000
```

```bash
npm run dev          # hot reload: API on :3000, Vite on http://localhost:5173
npm test             # vitest: 249 unit tests, every provider call mocked, no network
```

### Live link

**https://thahaka.dewashish-lambore.workers.dev**, an always-on Cloudflare Workers deploy of the same app. The microphone needs `localhost` or HTTPS, so use the live link to try it on a phone.

> [!TIP]
> Want to see a full report without performing? Open the **Demo set** on Home. It's preloaded, works offline and needs no keys.

---

## 📱 A tour of the app

### 1. Set up by voice

<table>
<tr>
<td width="34%"><img src="docs/readme/home.png" alt="Home"></td>
<td width="34%"><img src="docs/readme/voice-setup.png" alt="Voice setup"></td>
<td>

Tap the mic and describe tonight's show in one breath:

> *"Canvas Laugh Club, Bandra, around pandrah log, Hinglish set"*

Thahaka fills **Venue · Area · Crowd · Language** and says it back:

> *"Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho."*

It understands digits, English, and **Hindi number words 1–100** in Roman *or* Devanagari (`pandrah`, `पंद्रह`, `bees`). Say it again to correct one field (*"crowd bees hai"*), or tap a field to type.

The header switches the whole app between **English · हिन्दी · Hinglish**: screens, spoken prompts, the debrief voice and speech recognition. Commands are understood in all three, whatever is shown.

</td>
</tr>
</table>

### 2. Check the room, then perform

<table>
<tr>
<td width="25%"><img src="docs/readme/room-check.png" alt="Room check"></td>
<td width="25%"><img src="docs/readme/countdown.png" alt="Countdown"></td>
<td width="25%"><img src="docs/readme/recording.png" alt="Recording with a big laugh"></td>
<td>

**Room check (10 s).** Measures the room's background level in dBFS. Every later threshold is *relative to this room*, so a loud bar and a quiet café are judged fairly.

**One stage view from 3-2-1 to STOP.** The countdown already shows the live room waveform, the meter and the stop ring filling up to start, so nothing jumps when recording begins.

**While you perform:** a 12-second scrolling waveform (laugh moments glow turmeric), a **24-segment laugh meter** with *Quiet · Chuckle · Laugh · Big!* zones and a peak hold you can read from the stage, and a live **laugh moments** counter.

Banners warn *"Phone is too far"* or *"Too loud"*. The screen stays awake, and the set auto-stops after 90 s of silence.

</td>
</tr>
</table>

### 3. The report

<table>
<tr>
<td width="34%"><img src="docs/readme/report.png" alt="Report summary and debrief"></td>
<td width="34%"><img src="docs/readme/waveform.png" alt="Set waveform"></td>
<td>

**Summary:** laughs per minute, jokes, dead zones, duration, crowd and the best joke.

**Spoken debrief**, played automatically within a minute of STOP (Bodhan's Hindi voice, or the browser's voice with no key):

> *"5 jokes, 6.0 laughs per minute. Biggest laugh: Ek minute, game achha?, 6 seconds. No dead zones. Nice."*

**The set waveform** is your recording drawn like an audio editor: talking in ink, **laughs in turmeric**, **dead air in tomato** with a striped band. Numbered pins sit on each joke's biggest laugh. Tap a pin and playback starts **8 s before** that joke's first laugh, so you hear the setup land. Tap anywhere else to play from there.

</td>
</tr>
</table>

<table>
<tr>
<td width="34%"><img src="docs/readme/jokes.png" alt="Joke cards"></td>
<td width="34%"><img src="docs/readme/transcript.png" alt="Transcript"></td>
<td>

**Joke cards.** Each joke gets a title, its punchline, a laugh bar, **Chuckle / Laugh / Big!**, a **score**, and a **room-relative score**: this joke against tonight's median joke. Tap **?** for *"Bad joke or bad room?"*.

A room-relative score near **1×** on a quiet night means *the room was cold, not the joke*. Under 8 people, or under 3 laughs, every score carries **"Low confidence, small room"**.

**Transcript** in Roman script (Hinglish stays Hinglish, never translated), with an **Original script** toggle and per-word fixes that feed a vocabulary for next time.

</td>
</tr>
</table>

---

## 🗣️ Voice, everywhere

Voice is the main input, not an add-on. Every screen that needs input takes speech first.

| Where | Say | What happens |
|---|---|---|
| Home | *"Canvas Laugh Club, Bandra, around fifteen people, Hinglish set"* | Fills the four setup fields; speaks a confirmation |
| Report | *"Joke 3 ka naam auto wala rakho"* | **Rename** |
| Report | *"Four aur five ek hi joke hai"* → *"haan"* | **Merge** (always asks first) |
| Report | *"Joke 2 ko rewrite tag karo"* | **Tag**: rewrite · keep · cut · new |
| Report | *"Joke 2 note: second line cut karna hai"* | **Note** |
| Report | *"Joke 4 wala laugh real tha"* / *"fake tha"* | **Confirm or reject** an unsure laugh, then rescore |
| Report | ✎ Word fix → tap a word → *"Galat hai, chai-wala bola tha"* | **Fix a word** and add it to the vocabulary |
| Report | *"Debrief dobara sunao"* | **Replay** the debrief |
| Report | *"Joke 5 hatao"* → *"haan"* | **Delete** (always asks first) |

All of these work in **Roman or Devanagari** (*"जोक 3 का नाम ऑटो वाला रखो"*), with **either number system** (*"five aur six"*, *"पांच और छह"*, *"teesre joke"*).

```mermaid
flowchart LR
    A["🎙️ Tap to talk<br/>(Web Speech API, hi-IN)"] --> B["Normalise<br/>Devanagari → Roman vocab,<br/>number words → digits"]
    B --> C{"Regex grammar<br/>(shared/commands.ts)<br/>no key needed"}
    C -- match --> E["Command"]
    C -- no match --> D["POST /api/command<br/>Groq LLM, JSON mode<br/>zod-validated"]
    D -- "one clear reading" --> E
    D -- "two close readings" --> F["Two buttons:<br/>pick one"]
    D -- "nothing usable" --> G["'Samjha nahi. Bolo jaise:<br/>joke 3 ka naam … rakho'"]
    F --> E
    E --> H{"Destructive?<br/>(merge, delete)"}
    H -- yes --> I["'Merge karun? Haan ya nahi?'"]
    H -- no --> J["Apply to IndexedDB<br/>+ rescore"]
    I -- haan --> J
    J --> K["Toast with Undo<br/>(10 s)"]
```

---

## 🏗️ Architecture

Thahaka is a **phone-first PWA** with a thin server. The heavy work (laugh detection, chunking, WAV encoding, scoring) runs **in the browser**. The server only relays short audio chunks and text to providers, so **API keys never reach the browser**.

```mermaid
flowchart TB
    subgraph Phone["📱 Phone browser: React 19 PWA (client/)"]
        direction TB
        UI["Screens<br/>Home · Record · Report · Lab"]
        MIC["getUserMedia<br/>echo cancel / noise suppress / AGC: OFF"]
        REC["MediaRecorder<br/>5 s chunks"]
        IDB[("IndexedDB (Dexie)<br/>sets · chunks · laughs ·<br/>segments · jokes · analyses · vocab")]
        YAM["YAMNet (TF.js)<br/>laugh + applause + speech<br/>per 0.48 s frame"]
        CH["Chunker + WAV encoder<br/>≤ 28 s, cut at pauses/laughs,<br/>skip > 70% laughter"]
        SEG["Segmenter + metrics<br/>(shared/)"]
        SR["Web Speech API<br/>voice setup + commands"]
        TTSB["speechSynthesis<br/>(fallback voice)"]
        SW["Service worker<br/>offline shell, model, demo"]
        MIC --> REC --> IDB
        IDB --> YAM --> SEG
        YAM --> CH
        SEG --> UI
        SR --> UI
    end

    subgraph Server["🖥️ Server (server/): Express 5, or a Cloudflare Worker"]
        direction TB
        H["GET /api/health"]
        T["POST /api/transcribe"]
        S["POST /api/segment"]
        C["POST /api/command"]
        V["POST /api/tts"]
        Z["zod validation · retries ·<br/>key_not_set → 503"]
    end

    subgraph Providers["☁️ Providers (keys live only on the server)"]
        BS["Bodhan<br/>indic-transcribe"]
        BT["Bodhan<br/>indic-speak (TTS)"]
        BX["Bodhan<br/>transliterate"]
        SV["Sarvam<br/>saaras (alt STT)"]
        GW["Groq<br/>whisper-large-v3"]
        GL["Groq LLM<br/>gpt-oss-20b"]
    end

    CH -- "WAV chunk" --> T
    SEG -- "segments + laughs" --> S
    UI -- "free-form command" --> C
    UI -- "debrief text" --> V
    T --> BS & SV & GW
    T -. "Devanagari → Roman" .-> BX & GL
    S --> GL
    C --> GL
    V --> BT
    V -. "no key" .-> TTSB
```

### What happens after you tap STOP

```mermaid
sequenceDiagram
    autonumber
    actor Comic
    participant App as Phone (PWA)
    participant DB as IndexedDB
    participant API as Server /api
    participant P as Providers

    Comic->>App: STOP
    App->>DB: last chunk, duration, room baseline
    Note over App: Step 1 · Finding laughs
    App->>App: decode → 16 kHz mono → YAMNet frames
    App->>App: gate (score ≥ 0.6 AND ≥ 6 dB over room) → merge → laugh events
    App->>DB: laughs + frames + waveform peaks
    Note over App: Step 2 · Transcribing
    App->>App: cut ≤ 28 s chunks at pauses and laugh starts, skip laugh-only chunks
    loop each chunk (2 at a time, retried on 429/5xx)
        App->>API: POST /api/transcribe (WAV + vocabulary)
        API->>P: Bodhan / Sarvam / Groq
        P-->>API: text (+ Roman)
        API-->>App: { text, textRoman, provider }
    end
    App->>DB: segments
    Note over App: Step 3 · Splitting into jokes
    App->>App: heuristic split (every laugh ends a joke)
    opt Groq key set
        App->>API: POST /api/segment (segments + laughs + heuristic draft)
        API->>P: Groq LLM (JSON, zod-checked, can't invent laughs)
        API-->>App: refined jokes + titles
    end
    App->>App: score · room-relative · dead zones · low confidence
    App->>DB: jokes
    App->>API: POST /api/tts (debrief text)
    API->>P: Bodhan indic-speak
    API-->>App: WAV (or 503 → browser voice)
    App-->>Comic: 🔊 "5 jokes, 6 laughs per minute…"
```

Every step is **independent and skippable**: no Bodhan key means no transcript, but laughs, the heuristic split, scores, dead zones and the browser-voice debrief all still appear, with a friendly *"key not set"* where the transcript would be.

### Offline and crash safety

```mermaid
stateDiagram-v2
    [*] --> Recording: START
    Recording --> Recording: chunk saved to IndexedDB every 5 s
    Recording --> Recovered: tab crash / refresh
    Recovered --> Pending: "Recover this set?" → yes
    Recording --> Pending: STOP
    Pending --> Waiting: offline
    Waiting --> Analysing: back online (auto)
    Pending --> Analysing: online
    Analysing --> Ready: laughs → transcript → jokes
    Ready --> Ready: voice edits (10 s undo)
```

---

## 🔬 How the analysis works

Every number below lives in [`shared/config.ts`](shared/config.ts) (no magic numbers inline) and comes from the [PRD](docs/PRD.md#7-analysis-specification).

### Laughs (in the browser)

```mermaid
flowchart LR
    A["Recording<br/>(webm/opus chunks)"] --> B["Decode to<br/>16 kHz mono"]
    B --> C["YAMNet frames<br/>every 0.48 s"]
    C --> D{"laugh score ≥ 0.6<br/>AND ≥ 6 dB<br/>over the room?"}
    D -- yes --> E["Laugh frame"]
    D -- "0.4–0.6" --> F["Uncertain frame<br/>(drawn dotted,<br/>confirm by voice)"]
    D -- no --> G["Talking / quiet"]
    E & F --> H["Merge gaps < 0.5 s<br/>drop events < 0.5 s"]
    H --> I["Laugh events"]
    I --> J["Strength by length:<br/>≤ 1 s Chuckle · ≤ 3 s Laugh ·<br/>> 3 s or applause Big!"]
```

- **The room is the reference.** The 10 s room check gives a baseline in dBFS. *Room: OK* below −40 dBFS, otherwise *Room: noisy*. A frame only counts as laughter if it is **≥ 6 dB above that baseline**, which stops a loud bar's chatter from reading as laughs.
- **Mic processing is off.** Echo cancellation, noise suppression and auto-gain are tuned for calls and treat laughter as noise.
- **No model? Still works.** If YAMNet can't load, an energy-only detector takes over and marks every laugh as uncertain.

### Chunks for transcription

- Cut at **pauses** (speech score < 0.3 and level < 3 dB over the room, for ≥ 0.4 s) and at **laugh starts**, so a punchline never shares a chunk with its own laugh.
- **≤ 28 s** per chunk, under Bodhan's 30 s request limit.
- Chunks that are **> 70% laughter or silence are not sent**, which saves credits.
- 2 requests in flight, up to 3 retries with `Retry-After` on 429/5xx. A chunk that still fails is marked *untranscribed*, and **Retry** re-sends just those chunks.

### Jokes and scores

| Metric | Definition |
|---|---|
| **Joke boundary** | Every laugh ends a joke. The punchline is the last segment ending ≤ 2 s before the laugh. Laughs < 4 s apart with no speech between are one joke (a tag). With a Groq key, an LLM refines the split and titles; its output is zod-checked and can't invent laughs. |
| **Laugh score** | `duration × (1 + clamp(peak dB over room, 0, 20) / 10)`. Rejected laughs score 0. |
| **Joke score** | Sum of its laugh scores |
| **Room-relative** | `joke score ÷ median joke score tonight` (crowd-work bits excluded from the median). **1×** = an average joke *for this room*. |
| **Laughs per minute** | Certain laughs, plus uncertain ones you confirmed, per minute of set |
| **Dead zone** | > 45 s of talking without a laugh, shaded on the waveform with its setup text |
| **Low confidence** | Crowd < 8, or < 3 laughs: shown on every score |

### Hinglish

- Bodhan returns Hindi in **Devanagari**. Bodhan's transliteration (falling back to the Groq LLM) turns it into **Roman script without translating**, so the comic's words stay theirs.
- Your venue, past joke titles and every word you fix by voice become a **vocabulary list** sent as a hint on the next transcription (Groq prompt, Sarvam key terms).
- Voice commands map both scripts onto one Roman vocabulary, while titles and notes keep exactly what you said.

---

## 🔌 Providers, and why

| Job | Provider | Why this one | With no key |
|---|---|---|---|
| Transcription (default) | **Bodhan** `indic-transcribe` | Built for Indian languages and accents; ₹0.10/min; 30 s requests fit our ≤ 28 s chunks | *"Transcript unavailable (key not set)"*; laughs, scores and dead zones still work |
| Roman script | **Bodhan** transliterate, then **Groq** LLM | Devanagari → Latin *without* translating | Original script shown |
| Debrief voice | **Bodhan** `indic-speak` (voice Kavya, style "happy") | A natural Hindi voice | Browser `speechSynthesis` (hi-IN, then en-IN) |
| Transcription (alt) | **Sarvam** `saaras`, translit mode | Code-mix aware, Roman out, takes key terms. *Supported, not yet tested with a key* | *"key not set"* |
| Transcription (fallback) | **Groq** `whisper-large-v3` | Fast and cheap; a Roman-Hinglish prompt carries the vocabulary | *"key not set"* |
| Joke split, voice commands | **Groq** `openai/gpt-oss-20b` | Free tier, JSON mode; every answer zod-validated | Heuristic split; regex commands |
| Laughs | **YAMNet** (TF.js, bundled) | Runs on the phone, offline, no upload of the whole set | — |
| Voice input | **Web Speech API** (hi-IN) | Free, on-device in Chrome, handles Hinglish in both scripts | Text box |

Compare the speech-to-text providers on your own recording in **Lab → Compare providers**.

## 🔑 Keys and settings

```bash
cp .env.example .env   # fill in what you have, then restart
```

`npm start` reads `.env` from the repo root. `docker compose` passes the same variables through, each defaulting to empty, so **a missing `.env` never fails**.

| Variable | Default | What it does |
|---|---|---|
| `PORT` | `3000` | Server port. Keep 3000 under Docker (compose maps 3000:3000) |
| `STT_PROVIDER` | `bodhan` | Speech-to-text: `bodhan`, `sarvam` or `groq` |
| `BODHAN_API_KEY` | — | Bodhan transcription (`indic-transcribe`) |
| `BODHAN_TTS_API_KEY` | `BODHAN_API_KEY` | Bodhan debrief voice (`indic-speak`). Bodhan keys are scoped to one model |
| `BODHAN_TRANSLITERATE_API_KEY` | `BODHAN_API_KEY` | Bodhan Devanagari → Roman |
| `SARVAM_API_KEY` | — | Sarvam transcription |
| `GROQ_API_KEY` | — | Groq Whisper (fallback STT), the joke-split LLM and free-form voice commands |
| `LLM_MODEL` | `openai/gpt-oss-20b` | Groq chat model id |
| `TTS_PROVIDER` | `bodhan` | Debrief voice: `bodhan`, or `browser` for the browser's own voice |
| `BODHAN_TTS_VOICE` | `Kavya` | Kavya, Suhani or Amit |
| `TRANSLITERATE` | `true` | Convert Devanagari transcripts to Roman script |

`GET /api/health` shows which providers are configured, never the keys themselves.

## 📡 API reference

All endpoints are same-origin. Errors are JSON: `{ "error": "key_not_set" | "bad_request" | "provider_error" | "invalid_llm_output", ... }`.

| Method | Path | Body | Returns |
|---|---|---|---|
| `GET` | `/api/health` | — | `{ stt: { bodhan, sarvam, groq }, llm, tts, sttDefault }` (booleans) |
| `POST` | `/api/transcribe` | multipart: `file` (WAV), `provider?`, `vocab?` (JSON array) | `{ text, textRoman?, provider, ms }` · `503 key_not_set` · `429/502` with `Retry-After` |
| `POST` | `/api/segment` | `{ segments, laughs, heuristicJokes, meta }` | `{ jokes: [{ title, start, end, laughIds, punchlineSegmentIndex, isCrowdWork }] }` |
| `POST` | `/api/command` | `{ text, context: { jokes, currentJoke?, selectedWord? } }` | `{ intent, args, confidence, alternatives, model }` |
| `POST` | `/api/tts` | `{ text, lang: "hi" \| "en" }` | `audio/wav` (24 kHz mono) · `503 key_not_set` → the app uses the browser voice |

## 🔒 Data model and privacy

**Your sets stay on your phone.** Everything is stored in the browser's IndexedDB. The server is stateless: it relays one ≤ 28 s chunk (or a short text) to the provider you chose and forgets it.

```mermaid
flowchart LR
    subgraph IDB["📱 IndexedDB on the phone (Dexie)"]
        direction LR
        SET["sets<br/>venue · area · crowd ·<br/>room baseline · duration · status"]
        CH["chunks<br/>5 s audio blobs"]
        AN["analyses<br/>YAMNet frames · waveform peaks"]
        LA["laughs<br/>start · end · dB over room ·<br/>uncertain · confirmed"]
        SG["segments<br/>start · end · text · textRoman"]
        JK["jokes<br/>title · score · room-relative ·<br/>strength · tags · notes · laughIds"]
        VO["vocab<br/>words you fixed"]
    end
    SET --> CH
    SET --> AN
    SET --> LA
    SET --> SG
    SET --> JK
    JK -. "laughIds" .-> LA
    VO -. "hint for the next transcription" .-> SG
```

- No accounts, no analytics, no server-side storage.
- Keys live only in the server's environment (or Cloudflare secrets), never in the frontend bundle.
- Mic audio is processed on-device for laughs. Only the speech chunks you need transcribed leave the phone.

## 🗂️ Project layout

```
thahaka/
├── client/                 Vite + React 19 + TypeScript + Tailwind 4 (the PWA)
│   ├── public/             YAMNet model (vendored), demo set, icons, service worker
│   └── src/
│       ├── pages/          Home · Record · SetPage (report) · Lab
│       ├── components/     SetWaveform · LaughMeter · Waveforms · RoomCheck · VoiceInput · …
│       ├── analysis/       decode → YAMNet → laughs → chunks → transcribe → jokes (pipeline)
│       ├── audio/          mic, chunked recorder, WAV encoder, wake lock
│       └── voice/          speech recognition, speak (Bodhan → browser), command execution, undo
├── server/                 Express 5: /api/health, /transcribe, /segment, /command, /tts; serves client/dist
│   └── src/stt/            bodhan · sarvam · groq adapters, romanize fallback
├── shared/                 Pure TypeScript + vitest: config (every PRD number), strings (EN/HI/Hinglish),
│                           laughs, chunker, segmenter, metrics, waveform, numbers, setup parser,
│                           command grammar, debrief
├── scripts/                build-demo.ts · fetch-yamnet.sh · e2e/ (headless-Chrome checks, fake mic)
├── docs/                   PRD · PLAN · WALKTHROUGH · STATUS · DEPLOY · DECK · VIDEO_SCRIPT · pitch deck PDF
├── Dockerfile              multi-stage: build with npm ci, run with no node_modules
└── docker-compose.yml      one service on :3000, every key optional
```

**Stack:** React 19, React Router 7, Tailwind 4, Dexie 4, TensorFlow.js (YAMNet), Vite 8 · Express 5, zod 4, multer · Vitest 4 · TypeScript strict everywhere.

## 🧪 Testing

```bash
npm test     # 249 unit tests across shared/, server/ and client/, no network
```

- **Pure logic is unit-tested in `shared/`:** laugh merging, chunking, segmentation, metrics, the waveform, Hindi number words, the setup parser, the command grammar (Roman and Devanagari), strings in all three languages, and the debrief.
- **Every provider adapter is tested with a mocked `fetch`:** retries, 429s, `key_not_set`, malformed LLM output.
- **Browser end-to-end checks** in [`scripts/e2e/`](scripts/e2e/README.md) drive headless Chrome over CDP with a **fake microphone fed from generated WAV files**: recording, crash recovery, auto-stop, mic denied, the Lab, the full pipeline with mocked providers, voice commands, offline processing.

## 🚢 Deployment

```mermaid
flowchart LR
    M["main branch"] -- "docker compose up --build" --> D["🐳 Docker image<br/>node:20-alpine, ~230 MB<br/>no runtime node_modules"]
    M -- "merge" --> CF["deploy/cloudflare branch"]
    CF -- "npx wrangler deploy" --> W["☁️ Cloudflare Workers<br/>static assets + /api/* in a Worker<br/>keys as Worker secrets"]
    W --> L["thahaka.dewashish-lambore.workers.dev"]
```

- **Docker** (the hackathon submission): a multi-stage build. Stage 1 runs `npm ci` and builds the client (Vite) and the server (an esbuild bundle). Stage 2 copies only `server/dist` and `client/dist` onto `node:20-alpine` and runs as the `node` user.
- **Cloudflare Workers** (the live link): the `deploy/cloudflare` branch serves `client/dist` as static assets with SPA fallback and runs only `/api/*` in a Worker that shares its handlers with the Express server. Workers don't sleep. Steps: [`docs/DEPLOY-CLOUDFLARE.md`](https://github.com/DewashishCodes/thahaka/blob/deploy/cloudflare/docs/DEPLOY-CLOUDFLARE.md).
- **Render / Railway:** [`docs/DEPLOY.md`](docs/DEPLOY.md) and `render.yaml`.

## 🎭 The demo set

The pinned **Demo set** is static JSON plus audio in [`client/public/demo/`](client/public/demo/), so it works with no keys and offline.

It is a 90-second crowd-work clip from **[Pranit More](https://www.youtube.com/@morepranit)**'s show, used with permission. All copyrights are his.

> [!NOTE]
> The clip is an **edited upload**: the crowd is mixed *under* the voice, so the laughs never rise 6 dB above the room, and the automatic detector finds only one. For the demo, the **9 laughs were marked by hand**, each at a point where YAMNet heard laughter or where the talking stops right after a punchline. Everything else (the waveform, the transcript, scores, room-relative, the debrief) is computed by the app. The demo card says so. On a raw phone recording from a real room, the detector does this on its own.

To build a demo from your own **consented** recording:

1. `/lab` → upload the recording → **Save as a set**, and let the report finish (with keys).
2. On the report, **Export for demo**, then move the `*.thahaka.json` file into `demo-src/` (git-ignored).
3. `npm run build:demo -- --credit "Demo performer: <name>, used with permission" [--link-text "<name>" --link-url "https://…"]` (needs ffmpeg).

## 🚧 Known limits

- **Edited or mastered audio** (YouTube clips, podcasts) hides laughter under the voice, so the detector finds few laughs. Thahaka is built for raw phone recordings of a live room.
- **Voice input needs Chrome** (Web Speech API). Other browsers get a text box with the same commands.
- **Bodhan transliteration** was returning 404 during the build; the Groq LLM fallback handles Roman script meanwhile.
- **Sarvam** is wired up and unit-tested but hasn't been run with a real key.
- **Laugh thresholds** are the PRD defaults. Tune them per room type in **Lab** with hand labels (precision and recall shown live).

## 📚 Docs

| Doc | What's in it |
|---|---|
| [`docs/PRD.md`](docs/PRD.md) | The spec: every behaviour, string and number |
| [`docs/PLAN.md`](docs/PLAN.md) | The build plan, phase by phase |
| [`docs/WALKTHROUGH.md`](docs/WALKTHROUGH.md) | What was built in each phase, how to see it, known limits |
| [`docs/STATUS.md`](docs/STATUS.md) | Where things stand |
| [`docs/DEPLOY.md`](docs/DEPLOY.md) | Deploying with Docker hosts |
| [Demo video](https://youtu.be/BIru2LXQnxU) | The demo, on YouTube |
| [`docs/Thahaka-pitch-deck.pdf`](docs/Thahaka-pitch-deck.pdf) | The pitch deck |
| [`scripts/e2e/README.md`](scripts/e2e/README.md) | Browser end-to-end checks |

## Licence

[MIT](LICENSE) for the code. The demo recording belongs to Pranit More and is not covered by the MIT licence.

<p align="center">
  <img src="client/public/icons/icon.svg" width="56" alt=""><br>
  <sub><b>Thahaka</b> · <i>Har set ka hisaab.</i></sub>
</p>
