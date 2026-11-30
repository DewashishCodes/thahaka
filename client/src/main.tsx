import { lazy, StrictMode, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, Route, Routes } from 'react-router';
import './index.css';
import { watchOnline } from './analysis/pipeline';
import { seedDemo } from './db';
import { initLocale } from './locale';
import { Layout } from './Layout';
import { Home } from './pages/Home';
import { Placeholder } from './pages/Placeholder';
import { Record } from './pages/Record';
import { SetPage } from './pages/SetPage';

// TF.js (~800 kB) only loads on pages that analyse audio.
const Lab = lazy(() => import('./pages/Lab').then((m) => ({ default: m.Lab })));

initLocale();

// The demo set must exist even with no keys and no network to providers.
seedDemo().catch((err) => console.error('Demo seed failed', err));
// Sets stopped while offline are analysed as soon as the app is online (PRD §8).
watchOnline();

// PWA: the app shell and the YAMNet model are cached so the app opens offline (production builds only).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').catch((e: unknown) => console.warn('SW failed', e)));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="record" element={<Record />} />
          <Route path="set/:id" element={<SetPage />} />
          <Route
            path="lab"
            element={
              <Suspense fallback={<p className="text-muted">Loading Lab…</p>}>
                <Lab />
              </Suspense>
            }
          />
          <Route path="joke/:key" element={<Placeholder title="Joke history" phase={6} />} />
          <Route path="*" element={<Placeholder title="Page not found" />} />
        </Route>
      </Routes>
    </BrowserRouter>
  </StrictMode>,
);
