import { useState } from 'react';
import { isEmptySetup, mergeSetup, parseSetup, shortVenue, type SetupInfo } from '@thahaka/shared/setupParser';
import { S, setupConfirm } from '@thahaka/shared/strings';
import { speak } from '../voice/speak';
import { loadSetup, saveSetup } from '../voice/setupDraft';
import { VoiceInput } from './VoiceInput';

const FIELDS: { key: 'venue' | 'area' | 'crowdSize' | 'languages'; label: string }[] = [
  { key: 'venue', label: 'Venue' },
  { key: 'area', label: 'Area' },
  { key: 'crowdSize', label: 'Crowd' },
  { key: 'languages', label: 'Language' },
];

/** PRD §6 Step 2: speak the venue, area, crowd and languages; hear it back; correct by voice or by tapping a field. */
export function VoiceSetup() {
  const [setup, setSetup] = useState<SetupInfo>(loadSetup);
  const [reply, setReply] = useState<string | null>(null);
  const [heard, setHeard] = useState<string | null>(null);

  const update = (next: SetupInfo) => {
    setSetup(next);
    saveSetup(next);
  };

  const onText = (text: string) => {
    setHeard(text);
    const parsed = parseSetup(text);
    if (isEmptySetup(parsed)) {
      setReply(S.setupNotUnderstood);
      void speak(S.setupNotUnderstood);
      return;
    }
    const next = mergeSetup(setup, parsed);
    update(next);
    const line = setupConfirm(next.venue ? shortVenue(next.venue) : undefined, next.crowdSize, next.languages);
    setReply(line);
    void speak(line);
  };

  const edit = (key: (typeof FIELDS)[number]['key'], raw: string) => {
    const value = raw.trim();
    const next = { ...setup };
    if (key === 'crowdSize') {
      const n = Number(value);
      next.crowdSize = Number.isInteger(n) && n > 0 ? n : undefined;
    } else if (key === 'languages') next.languages = value ? value.split(/\s*,\s*/).filter(Boolean) : undefined;
    else next[key] = value || undefined;
    update(next);
  };

  const shown = (key: (typeof FIELDS)[number]['key']) => {
    const v = setup[key];
    return Array.isArray(v) ? v.join(', ') : v === undefined ? '' : String(v);
  };

  return (
    <section aria-label={S.setupTitle} className="flex flex-col gap-3 rounded-2xl border border-line bg-panel p-4">
      <div>
        <h2 className="font-semibold">{S.setupTitle}</h2>
        <p className="text-sm text-muted">{S.setupHint}</p>
      </div>
      <VoiceInput onText={onText} placeholder="Canvas, Bandra, 15 log, Hinglish" label={S.setupMic} />
      {heard && (
        <p className="text-xs text-muted">
          Suna: “{heard}”
        </p>
      )}
      {reply && (
        <p aria-live="polite" className="text-sm font-medium text-ochre">
          {reply}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 text-sm">
        {FIELDS.map((f) => (
          <label key={f.key} className="flex flex-col gap-1">
            <span className="text-xs text-muted">{f.label}</span>
            <input
              key={shown(f.key)}
              defaultValue={shown(f.key)}
              inputMode={f.key === 'crowdSize' ? 'numeric' : undefined}
              placeholder="—"
              onBlur={(e) => e.target.value !== shown(f.key) && edit(f.key, e.target.value)}
              className="min-h-11 rounded-lg border border-line bg-card px-2"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
