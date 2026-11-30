import { useAppVersion } from '../hooks/useAppVersion';

/** Version and legal information, confirmed by the running backend. */
export function Colophon({ compact = false }: { compact?: boolean } = {}) {
  const version = useAppVersion();

  if (compact) {
    return (
      <p className="colophon-compact">
        <span className="colophon-version">{version ?? '—'}</span>
        {' · MIT · '}
        An independent project. Not affiliated with, endorsed by, or connected to Discord Inc.
      </p>
    );
  }

  return (
    <section aria-labelledby="about-heading" className="about-details">
      <h2 id="about-heading">About Discord Auto Quest</h2>

      <dl className="about-meta">
        <div className="about-meta-row">
          <dt>Version</dt>
          <dd className="about-meta-value">{version ?? '—'}</dd>
        </div>
        <div className="about-meta-row">
          <dt>Licence</dt>
          <dd>MIT</dd>
        </div>
      </dl>

      <p className="about-legal">
        An independent project. Not affiliated with, endorsed by, or connected to Discord Inc.
      </p>
    </section>
  );
}
