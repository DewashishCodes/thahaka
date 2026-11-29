import { useEffect, useRef, useState } from 'react';
import { describeCommand, isDestructive, parseCommand, parseYesNo, toCommand, type Command, type CommandResponse } from '@thahaka/shared/commands';
import { COMMANDS } from '@thahaka/shared/config';
import { confirmDelete, confirmMerge, S } from '@thahaka/shared/strings';
import type { Joke } from '@thahaka/shared/types';
import { fetchHealth } from '../health';
import { CommandError, execute, restore, snapshot, type SelectedWord, type Snapshot } from '../voice/execute';
import { speak } from '../voice/speak';
import { VoiceInput } from './VoiceInput';

type Toast = { text: string; undo?: Snapshot; error?: boolean };

/** Low-confidence LLM readings below this go to the help line instead of being run. */
const MIN_LLM_CONFIDENCE = 0.5;

/** Asks the server LLM (only when the regex grammar found nothing). Null when there is no key or it failed. */
async function askLlm(text: string, jokes: Joke[], currentJoke?: number, selectedWord?: string): Promise<CommandResponse | null> {
  try {
    const res = await fetch('/api/command', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, context: { jokes: jokes.map((j) => ({ index: j.index, title: j.title })), currentJoke, selectedWord } }),
    });
    return res.ok ? ((await res.json()) as CommandResponse) : null;
  } catch {
    return null;
  }
}

/**
 * PRD Step 8: hold 🎤, speak, release. Regex grammar first, then the LLM (if keyed), then the help line.
 * Two close readings -> two buttons. Merge/delete confirm by voice or button. Every edit has a 10 s undo.
 */
export function VoiceCommands({
  setId,
  jokes,
  currentJoke,
  selectedWord,
  onReplay,
  onDone,
}: {
  setId: string;
  jokes: Joke[];
  currentJoke?: number;
  selectedWord: SelectedWord | null;
  onReplay: () => void;
  onDone?: () => void;
}) {
  const [heard, setHeard] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<Command | null>(null);
  const [choices, setChoices] = useState<Command[] | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [help, setHelp] = useState(false);
  const timer = useRef<number>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const showToast = (t: Toast) => {
    clearTimeout(timer.current);
    setToast(t);
    timer.current = window.setTimeout(() => setToast(null), COMMANDS.undoSec * 1000);
  };

  const run = async (cmd: Command) => {
    setChoices(null);
    setConfirm(null);
    setHelp(false);
    if (cmd.intent === 'replay') {
      onReplay();
      showToast({ text: describeCommand(cmd) });
      return;
    }
    const snap = await snapshot(setId);
    try {
      const text = await execute(cmd, setId, selectedWord, snap);
      showToast({ text, undo: snap });
      onDone?.();
    } catch (e) {
      const text = e instanceof CommandError ? e.message : `Nahi ho paaya: ${(e as Error).message}`;
      showToast({ text, error: true });
      void speak(text);
    }
  };

  const handle = (cmd: Command) => {
    if (isDestructive(cmd)) {
      const q = cmd.intent === 'merge' ? confirmMerge(cmd.a, cmd.b) : cmd.intent === 'delete' ? confirmDelete(cmd.joke) : '';
      setConfirm(cmd);
      void speak(q);
      return;
    }
    void run(cmd);
  };

  const notUnderstood = () => {
    setChoices(null);
    setHelp(true);
    void speak(S.commandNotUnderstood);
  };

  const onText = async (text: string) => {
    setHeard(text);
    setHelp(false);
    if (confirm) {
      const yes = parseYesNo(text);
      if (yes === true) return void run(confirm);
      if (yes === false) {
        setConfirm(null);
        showToast({ text: S.cancelled });
        return;
      }
      void speak(S.yesOrNo);
      return;
    }
    const regex = parseCommand(text, { currentJoke });
    if (regex.length >= 2) return setChoices(regex.slice(0, 2));
    if (regex.length === 1) return handle(regex[0]!);

    if (!(await fetchHealth()).llm) return notUnderstood();
    setBusy(true);
    const llm = await askLlm(text, jokes, currentJoke, selectedWord?.word);
    setBusy(false);
    const top = llm && toCommand(llm.intent, llm.args);
    if (!llm || !top) return notUnderstood();
    const alt = llm.alternatives[0];
    const altCmd = alt && toCommand(alt.intent, alt.args);
    if (altCmd && llm.confidence - alt.confidence <= COMMANDS.ambiguousDelta) return setChoices([top, altCmd]);
    if (llm.confidence < MIN_LLM_CONFIDENCE) return altCmd ? setChoices([top, altCmd]) : notUnderstood();
    handle(top);
  };

  return (
    <section aria-label="Voice edits" className="sticky bottom-0 z-20 -mx-4 flex flex-col gap-2 border-t border-line bg-ink/95 px-4 pb-4 pt-3 backdrop-blur">
      <div aria-live="polite" className="flex flex-col gap-2">
        {toast && (
          <div role="status" className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm ${toast.error ? 'bg-dead/15 text-dead' : 'bg-ok/15 text-ok'}`}>
            <span>{toast.text}</span>
            {toast.undo && (
              <button
                type="button"
                onClick={async () => {
                  await restore(toast.undo!);
                  clearTimeout(timer.current);
                  setToast({ text: S.undone });
                  timer.current = window.setTimeout(() => setToast(null), 2000);
                  onDone?.();
                }}
                className="min-h-10 shrink-0 rounded-lg bg-neutral-100 px-3 font-semibold text-ink"
              >
                {S.undo}
              </button>
            )}
          </div>
        )}
        {confirm && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-haldi/60 bg-haldi/10 p-3">
            <p className="w-full font-medium">
              {confirm.intent === 'merge' ? confirmMerge(confirm.a, confirm.b) : confirm.intent === 'delete' ? confirmDelete(confirm.joke) : ''}
            </p>
            <button type="button" onClick={() => void run(confirm)} className="min-h-11 flex-1 rounded-lg bg-haldi font-semibold text-ink">
              {S.yes}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirm(null);
                showToast({ text: S.cancelled });
              }}
              className="min-h-11 flex-1 rounded-lg bg-panel font-semibold ring-1 ring-line"
            >
              {S.no}
            </button>
          </div>
        )}
        {choices && (
          <div className="flex flex-col gap-2 rounded-xl border border-line bg-panel p-3">
            <p className="text-sm text-muted">{S.whichOne}</p>
            <div className="flex flex-wrap gap-2">
              {choices.map((c) => (
                <button key={JSON.stringify(c)} type="button" onClick={() => handle(c)} className="min-h-11 flex-1 rounded-lg bg-ink px-3 text-left ring-1 ring-haldi/60">
                  {describeCommand(c)}
                </button>
              ))}
            </div>
          </div>
        )}
        {help && <p className="rounded-xl bg-panel px-3 py-2 text-sm text-haldi">{S.commandNotUnderstood}</p>}
        {heard && (
          <p className="text-xs text-muted">
            Suna: “{heard}” {busy && '· samajh rahe hain…'}
          </p>
        )}
        {selectedWord && <p className="text-xs text-haldi">Word chuna: “{selectedWord.word}”. Ab bolo: “galat hai, … bola tha”.</p>}
      </div>
      <VoiceInput onText={(t) => void onText(t)} placeholder="Joke 3 ka naam auto wala rakho" disabled={busy} />
      <VoiceHelp />
    </section>
  );
}

const EXAMPLES: [string, string][] = [
  ['Naam badlo', 'Joke 3 ka naam Bangalore traffic rakho'],
  ['Merge', 'Five aur six ek hi joke hai'],
  ['Tag', 'Joke 7 ko rewrite tag karo (rewrite / keep / cut / new)'],
  ['Note', 'Joke 2 note: second line cut karna hai'],
  ['Laugh check', 'Joke 4 wala laugh real tha / fake tha'],
  ['Word fix', '✎ Word fix → word pe tap → “Galat hai, chai-wala bola tha”'],
  ['Debrief', 'Debrief dobara sunao'],
  ['Delete', 'Joke 9 hatao'],
  ['Haan / nahi', 'Merge aur delete se pehle poochenge: “haan” ya “nahi”'],
];

/** PRD Phase 5 task 8: the voice commands help sheet. */
export function VoiceHelp() {
  return (
    <details className="text-sm">
      <summary className="flex min-h-11 cursor-pointer select-none items-center text-muted">{S.voiceHelpTitle}</summary>
      <dl className="mt-2 grid max-h-[40vh] grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 overflow-y-auto rounded-xl border border-line bg-panel p-3">
        {EXAMPLES.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-muted">{k}</dt>
            <dd>{v.includes('“') ? v : `“${v}”`}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted">Hindi (देवनागरी) mein bhi chalega: “जोक 3 का नाम ऑटो वाला रखो”. “Is joke” = jo joke abhi chal raha hai.</p>
    </details>
  );
}
