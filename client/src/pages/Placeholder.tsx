import { Link, useParams } from 'react-router';

export function Placeholder({ title, phase }: { title: string; phase?: number }) {
  const params = useParams();
  const param = params.id ?? params.key;
  return (
    <section className="rounded-xl border border-line bg-panel p-6">
      <h1 className="text-xl font-semibold">
        {title}
        {param && <span className="text-muted"> · {param}</span>}
      </h1>
      {phase !== undefined && <p className="mt-2 text-muted">Coming in Phase {phase}.</p>}
      <Link to="/" className="mt-4 inline-block text-haldi underline">
        ← Home
      </Link>
    </section>
  );
}
