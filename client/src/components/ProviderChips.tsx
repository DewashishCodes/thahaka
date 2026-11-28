import { useEffect, useState } from 'react';
import { chip, S } from '@thahaka/shared/strings';
import type { Health } from '@thahaka/shared/types';

const NAMES = { bodhan: 'Bodhan', sarvam: 'Sarvam', groq: 'Groq' } as const;
const NONE: Health = { stt: { bodhan: false, sarvam: false, groq: false }, llm: false, tts: false, sttDefault: 'bodhan' };

export function ProviderChips() {
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => (r.ok ? (r.json() as Promise<Health>) : NONE))
      .catch(() => NONE) // server unreachable: same as no keys
      .then(setHealth);
  }, []);

  if (!health) return <div className="h-7" aria-busy="true" />;

  const chips = [
    chip(S.chipTranscription, health.stt[health.sttDefault] ? NAMES[health.sttDefault] : null),
    chip(S.chipJokes, health.llm ? NAMES.groq : null),
    chip(S.chipVoice, health.tts ? NAMES.bodhan : null),
  ];

  return (
    <ul className="flex flex-wrap gap-2" aria-label="Providers">
      {chips.map((text) => {
        const ok = !text.endsWith(S.keyNotSet);
        return (
          <li
            key={text}
            className={`rounded-full border px-3 py-1 text-xs ${ok ? 'border-ok/50 bg-ok/10 text-ok' : 'border-line bg-panel text-muted'}`}
          >
            {text}
          </li>
        );
      })}
    </ul>
  );
}
