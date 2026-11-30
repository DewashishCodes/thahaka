import { Link, Outlet } from 'react-router';

export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4">
      <header className="flex items-baseline gap-3 py-4">
        <Link to="/" className="flex items-center gap-2">
          <svg width="30" height="30" viewBox="0 0 200 200" aria-hidden="true" className="text-neutral-100">
            <g transform="rotate(-6 100 100)">
              <path d="M50 82 Q66 58 82 82M118 82 Q134 58 150 82" fill="none" stroke="currentColor" strokeWidth="15" strokeLinecap="round" />
              <path d="M38 106 H162 Q160 168 100 170 Q40 168 38 106 Z" fill="currentColor" />
            </g>
          </svg>
          <span className="text-2xl font-bold tracking-tight">Thahaka</span>
          <span className="text-xl font-semibold text-haldi" lang="hi">
            ठहाका
          </span>
        </Link>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="flex gap-2 py-4 text-sm text-muted">
        <Link to="/lab" className="inline-flex min-h-11 items-center px-2 hover:text-neutral-100">
          Lab
        </Link>
        <a href="https://github.com/DewashishCodes/thahaka" className="inline-flex min-h-11 items-center px-2 hover:text-neutral-100">
          GitHub
        </a>
      </footer>
    </div>
  );
}
