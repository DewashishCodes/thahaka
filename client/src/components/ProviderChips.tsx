import { useEffect, useState } from 'react';
import { chip, S } from '@thahaka/shared/strings';
import type { Health } from '@thahaka/shared/types';
import { fetchHealth } from '../health';

const NAMES = { bodhan: 'Bodhan', sarvam: 'Sarvam', groq: 'Groq' } as const;

export function ProviderChips({ dark = false }: { dark?: boolean }) {
  const [health, setHealth] = useState<Health | null>(null);

  useEffect(() => {
    void fetchHealth().then(setHealth);
  }, []);

  if (!health) return <div className="h-7" aria-busy="true" />;

  const chips = [
    chip(S.chipTranscription, health.stt[health.sttDefault] ? NAMES[health.sttDefault] : null),
    chip(S.chipJokes, health.llm ? NAMES.groq : null),
    chip(S.chipVoice, health.tts ? NAMES.bodhan : null),
  ];

  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Providers">
      {chips.map((text) => {
        const ok = !text.endsWith(S.keyNotSet);
        return (
          <li
            key={text}
            className={`flex items-center gap-1.5 text-xs ${dark ? (ok ? 'text-paper' : 'text-paper/55') : ok ? 'text-ink' : 'text-muted'}`}
          >
            <span aria-hidden="true" className={`h-2 w-2 rounded-full ${ok ? 'bg-[#3ccf7a]' : dark ? 'bg-paper/30' : 'bg-ink/25'}`} />
            {text}
          </li>
        );
      })}
    </ul>
  );
}
