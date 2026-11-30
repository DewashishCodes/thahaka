import { useState } from 'react';
import { isEmptySetup, mergeSetup, parseSetup, shortVenue, type SetupInfo } from '@thahaka/shared/setupParser';
import { S, setupConfirm } from '@thahaka/shared/strings';
import { speak } from '../voice/speak';
import { loadSetup, saveSetup } from '../voice/setupDraft';
import { VoiceInput } from './VoiceInput';

const FIELDS: { key: 'venue' | 'area' | 'crowdSize' | 'languages'; label: () => string }[] = [
  { key: 'venue', label: () => S.fieldVenue },
  { key: 'area', label: () => S.fieldArea },
  { key: 'crowdSize', label: () => S.fieldCrowd },
  { key: 'languages', label: () => S.fieldLanguage },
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
    <section aria-label={S.setupTitle} className="flex flex-col gap-4">
      <div>
        <h1 className="text-3xl font-bold leading-tight tracking-tight">{S.setupTitle}</h1>
        <p className="mt-2 text-sm text-muted">{S.setupHint}</p>
      </div>
      <VoiceInput onText={onText} placeholder={S.setupPlaceholder} label={S.setupMic} />
      {heard && (
        <p className="hb-rise text-xs text-muted">
          {S.heard}: “{heard}”
        </p>
      )}
      {reply && (
        <p aria-live="polite" className="hb-rise text-lg font-semibold leading-snug">
          {reply}
        </p>
      )}
      <div className="grid grid-cols-2 gap-2 text-sm">
        {FIELDS.map((f, i) => (
          <label key={f.key} className={`flex flex-col gap-0.5 rounded-xl border border-line bg-card px-3 py-2 focus-within:border-ink ${shown(f.key) ? 'hb-rise' : ''}`} style={{ animationDelay: `${i * 0.08}s` }}>
            <span className="label-mono text-muted">{f.label()}</span>
            <input
              key={shown(f.key)}
              defaultValue={shown(f.key)}
              inputMode={f.key === 'crowdSize' ? 'numeric' : undefined}
              placeholder="—"
              onBlur={(e) => e.target.value !== shown(f.key) && edit(f.key, e.target.value)}
              className="min-h-8 bg-transparent text-base font-medium outline-none"
            />
          </label>
        ))}
      </div>
    </section>
  );
}
