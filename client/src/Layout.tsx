import { Link, Outlet } from 'react-router';
import { LOCALES, locale, S, type Locale } from '@thahaka/shared/strings';
import { changeLocale } from './locale';

/** The Grin mark (logo 1): closed laughing eyes over a wide open mouth. */
export function GrinMark({ size = 32, className = '' }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true" className={className}>
      <g transform="rotate(-6 100 100)">
        <path d="M50 82 Q66 58 82 82M118 82 Q134 58 150 82" fill="none" stroke="currentColor" strokeWidth="15" strokeLinecap="round" />
        <path d="M38 106 H162 Q160 168 100 170 Q40 168 38 106 Z" fill="currentColor" />
      </g>
    </svg>
  );
}

function LanguageSwitcher() {
  return (
    <label className="flex items-center gap-2">
      <span className="sr-only">{S.language}</span>
      <select
        value={locale}
        onChange={(e) => changeLocale(e.target.value as Locale)}
        className="min-h-10 cursor-pointer rounded-full border border-line bg-transparent px-3 text-sm"
      >
        {LOCALES.map((l) => (
          <option key={l.id} value={l.id}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4">
      <header className="flex items-center gap-3 py-4">
        <Link to="/" className="flex items-center gap-2" aria-label="Thahaka home">
          <GrinMark size={28} />
          <span className="text-xl font-bold tracking-tight">thahaka</span>
        </Link>
        <span className="flex-1" />
        <LanguageSwitcher />
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="label-mono flex gap-2 py-4 text-muted">
        <Link to="/lab" className="inline-flex min-h-11 items-center px-2 hover:text-ink">
          Lab
        </Link>
        <a href="https://github.com/DewashishCodes/thahaka" className="inline-flex min-h-11 items-center px-2 hover:text-ink">
          GitHub
        </a>
      </footer>
    </div>
  );
}
