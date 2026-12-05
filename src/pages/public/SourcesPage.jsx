import { useState } from 'react';
import { ExternalLink, Stethoscope } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge.jsx';
import { useApiHealth } from '../../hooks/useApiHealth.js';
import { probeAll } from '../../services/apiHealth.js';
import { DIVISIONS, SOURCE_LIST } from '../../services/api/sources.js';
import { formatDuration } from '../../utils/format.js';

export default function SourcesPage() {
  const { records } = useApiHealth();
  const [busy, setBusy] = useState(false);

  const check = async () => {
    setBusy(true);
    await probeAll();
    setBusy(false);
  };

  return (
    <div className="page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Data sources</span>
          <h1>Open, authoritative, keyless</h1>
          <p className="lead">
            NEXORA consumes only public APIs that permit direct browser access (CORS). Nothing is cached on a server,
            nothing is fabricated: if a provider is unavailable the dashboard tells you so.
          </p>
          <button type="button" className="btn btn--primary" onClick={check} disabled={busy}>
            <Stethoscope size={16} className={busy ? 'spin' : ''} /> {busy ? 'Checking providers…' : 'Check live availability'}
          </button>
        </div>
      </section>
      <section className="section">
        <div className="container card-grid card-grid--2">
          {SOURCE_LIST.map((s) => {
            const r = records[s.id];
            return (
              <article key={s.id} className={`source-card source-card--${s.division}`}>
                <header>
                  <span className={`tag tag--${s.division}`}>{DIVISIONS[s.division].short}</span>
                  <StatusBadge status={r.status} />
                </header>
                <h3>{s.name}</h3>
                <p className="muted small">{s.provider}</p>
                <p>{s.description}</p>
                <dl className="kv-grid">
                  <div>
                    <dt>Endpoint host</dt>
                    <dd className="mono small">{new URL(s.baseUrl).host}</dd>
                  </div>
                  <div>
                    <dt>Last latency</dt>
                    <dd className="mono">{formatDuration(r.lastLatency)}</dd>
                  </div>
                </dl>
                <a href={s.docs} target="_blank" rel="noreferrer" className="link-inline">
                  API documentation <ExternalLink size={12} />
                </a>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
