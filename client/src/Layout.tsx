import { Link, Outlet } from 'react-router';

export function Layout() {
  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col px-4">
      <header className="flex items-baseline gap-3 py-4">
        <Link to="/" className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight">Thahaka</span>
          <span className="text-xl font-semibold text-haldi" lang="hi">
            ठहाका
          </span>
        </Link>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
      <footer className="flex gap-4 py-6 text-sm text-muted">
        <Link to="/lab" className="hover:text-neutral-100">
          Lab
        </Link>
        <a href="https://github.com/DewashishCodes/thahaka" className="hover:text-neutral-100">
          GitHub
        </a>
      </footer>
    </div>
  );
}
