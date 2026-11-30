# Demo video script (2:45 maximum; the hackathon limit is 3:00)

Upload to YouTube as **Unlisted**, then check that it plays in an incognito window. Record the phone screen (Android: Quick Settings → Screen record, **with audio**) and use the laptop for the terminal shot. Keep the phone volume up so the spoken debrief is heard on the recording.

**Before recording:** open the live link (https://thahaka.dewashish-lambore.workers.dev) or `localhost:3000`. Clear old sets. Have a short consented set ready to perform, or play your own recorded set from a laptop speaker near the phone, with a friend or two laughing.

| # | Time | Shot | Say / do | On screen |
|---|---|---|---|---|
| 1 | 0:00–0:12 | Open-mic footage (your own, consented) or a dark stage + phone on a stool | VO: "Every open-mic set is a test you can't read. Was it the joke, or the room?" | Title: **Thahaka · ठहाका**, "Your set, heard back" |
| 2 | 0:12–0:30 | Phone, Home screen | Hold 🎤: *"Canvas Laugh Club, Bandra, around pandrah log, Hinglish set."* The app says back: "Canvas, 15 log, Hinglish. Phone ko stage ki taraf rakho." Then: *"crowd bees hai"* → 20. | Fields fill in; the chip row shows the providers |
| 3 | 0:30–0:50 | Phone → **Record a set** | Room check ("Room: OK"), 3-2-1 beep, then perform ~20 s of a bit. Point at the laugh meter jumping on a laugh. Tap **STOP**. | Dim record screen, timer, laugh meter |
| 4 | 0:50–1:15 | Phone, analysis | The ticks run: Laughs dhoondh rahe hain… → Transcribe ho raha hai… → Jokes alag kar rahe hain… → Done. **Let the spoken debrief play in full.** | Progress ticks, then the debrief text under ▶ Replay |
| 5 | 1:15–1:38 | Phone, report (switch to the **Demo set** if your clip is short) | Scroll: summary bar, transcript, laugh bars, a red dead zone. Tap the dead zone and let 3 s of audio play. Tap the best joke card. | Summary, timeline, Big badge |
| 6 | 1:38–2:08 | Phone, voice edits | Hold 🎤: *"Joke 3 ka naam auto wala rakho"* (title changes, Undo toast). *"Four aur five ek hi joke hai"* → app asks "merge karun? Haan ya nahi?" → *"haan"*. *"Joke 2 wala laugh fake tha"* (score updates). | Toasts, merged card, new scores |
| 7 | 2:08–2:22 | Phone, a joke card | Tap **?** next to Room-relative. VO: "A low score with room-relative near 1 means the room was cold, not the joke. Tiny crowd? Every score says so." | The "Bad joke ya bad room?" explainer, the low-confidence badge |
| 8 | 2:22–2:38 | Laptop terminal → browser | Type `docker compose up` (pre-built, so it starts in seconds), open `localhost:3000`. VO: "One command, no keys needed: the demo, laugh detection and voice commands all work. Add Bodhan and Groq keys for transcripts and the AI split." | Terminal, then Home with "key not set" chips |
| 9 | 2:38–2:45 | End card | VO: "Thahaka. Har set ka hisaab." | Repo URL, live link |

**Total 2:45.** If you run long, cut shot 7 (or shorten shot 5) first. Never cut shot 4's spoken debrief or shot 6's voice edits: voice is what the judges weigh most.

## Voice-over lines (read at a relaxed pace)

1. "Every open-mic set is a test you can't read. Was it the joke, or the room?"
2. "Thahaka is set up by voice, in Hinglish, before you go on."
3. "It listens to you and to the room. Laughs are found on the phone itself, even in a noisy café."
4. "A minute after you walk off, it tells you how it went, out loud."
5. "Then you edit by voice: rename, merge, tag, or tell it a laugh was fake."
6. "A low score with room-relative near one means the room was cold, not the joke."
7. "One command, no keys needed. Thahaka. Har set ka hisaab."

## Checklist
- [ ] ≤ 2:45 (hard limit 3:00)
- [ ] The spoken debrief is audible
- [ ] At least 2 voice edits shown working
- [ ] `docker compose up` shown
- [ ] Only consented audio of real people; no commercial specials
- [ ] Uploaded as Unlisted; plays in incognito; the link is pasted into the submission form
