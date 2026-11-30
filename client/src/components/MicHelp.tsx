import { Link } from 'react-router';
import { S } from '@thahaka/shared/strings';
import type { MicError } from '../audio/mic';

/** PRD §8: full-screen help when the mic can't be opened. The demo set stays one tap away. */
export function MicHelp({ kind }: { kind: MicError }) {
  return (
    <section className="flex flex-col gap-5 py-6" role="alert">
      <div className="text-5xl" aria-hidden>
        🎤🚫
      </div>
      {kind === 'denied' ? (
        <>
          <h1 className="text-2xl font-bold">{S.micDeniedTitle}</h1>
          <p className="text-muted">{S.micDeniedBody}</p>
          <Steps title="Laptop (Chrome)" steps={S.micStepsDesktop} />
          <Steps title="Android (Chrome)" steps={S.micStepsAndroid} />
        </>
      ) : (
        <h1 className="text-xl font-semibold">
          {kind === 'no-mic' ? S.micNotFound : kind === 'unsupported' ? S.micUnsupported : S.micOtherError}
        </h1>
      )}
      <button
        type="button"
        onClick={() => location.reload()}
        className="rounded-xl bg-haldi py-4 text-lg font-bold text-ink active:scale-[0.98]"
      >
        {S.tryAgain}
      </button>
      <Link to="/set/demo" className="text-center text-ochre underline">
        {S.openDemo}
      </Link>
    </section>
  );
}

function Steps({ title, steps }: { title: string; steps: readonly string[] }) {
  return (
    <div className="rounded-xl border border-line bg-panel p-4">
      <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      <ol className="list-decimal space-y-1 pl-5">
        {steps.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ol>
    </div>
  );
}
