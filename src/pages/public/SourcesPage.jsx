import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ExternalLink, Stethoscope } from 'lucide-react';
import StatusBadge from '../../components/StatusBadge.jsx';
import LiveDot from '../../components/LiveDot.jsx';
import { useApiHealth } from '../../hooks/useApiHealth.js';
import { useGsapHero, useGsapReveal } from '../../hooks/useGsapReveal.js';
import { probeAll, probeSource } from '../../services/apiHealth.js';
import { DIVISIONS, SOURCE_LIST } from '../../services/api/sources.js';
import { formatDuration } from '../../utils/format.js';

export default function SourcesPage() {
  const heroRef = useGsapHero();
  const pageRef = useGsapReveal({ childSelector: '.reveal-child' });
  const { records, summary } = useApiHealth();
  const [busyId, setBusyId] = useState(null);

  const checkAll = async () => {
    setBusyId('all');
    await probeAll();
    setBusyId(null);
  };

  const checkOne = async (id) => {
    setBusyId(id);
    await probeSource(id);
    setBusyId(null);
  };

  return (
    <div className="page" ref={pageRef}>
      <section className="page-hero" ref={heroRef}>
        <div className="container">
          <span className="eyebrow hero-reveal">
            <LiveDot /> Transparent public data
          </span>
          <h1 className="hero-reveal">Official, live, keyless APIs</h1>
          <p className="lead hero-reveal">
            Every chart and number in NEXORA is fetched live from these public government and scientific APIs right in
            your browser. Run a live check anytime during your demo to verify real connectivity.
          </p>

          <div className="sources-hero__actions hero-reveal">
            <button type="button" className="btn btn--primary" onClick={checkAll} disabled={busyId != null}>
              <Stethoscope size={16} className={busyId === 'all' ? 'spin' : ''} />{' '}
              {busyId === 'all' ? 'Checking all providers…' : 'Test all live APIs now'}
            </button>
            <Link to="/dashboard/monitor" className="btn btn--ghost">
              Open full API Monitor <ArrowRight size={15} />
            </Link>
          </div>

          <div className="coverage-kpi-bar hero-reveal">
            <div className="coverage-kpi">
              <span>Total public feeds</span>
              <strong>{SOURCE_LIST.length}</strong>
              <small>No API keys required</small>
            </div>
            <div className="coverage-kpi">
              <span>Operational now</span>
              <strong>
                {summary.operational} / {summary.checked || SOURCE_LIST.length}
              </strong>
              <small>{summary.checked ? 'Verified this session' : 'Click test to verify'}</small>
            </div>
            <div className="coverage-kpi">
              <span>Average speed</span>
              <strong>{formatDuration(summary.avgLatency)}</strong>
              <small>Direct browser latency</small>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container card-grid card-grid--2 reveal-stagger">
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
                <p className="source-card__plain">
                  <strong>What it tells you:</strong> {s.tellsYou || s.description}
                </p>
                {s.usedIn && (
                  <p className="muted small">
                    <strong>Where it appears:</strong> {s.usedIn}
                  </p>
                )}
                <dl className="kv-grid">
                  <div>
                    <dt>API host</dt>
                    <dd className="mono small">{new URL(s.baseUrl).host}</dd>
                  </div>
                  <div>
                    <dt>Last response time</dt>
                    <dd className="mono">{formatDuration(r.lastLatency)}</dd>
                  </div>
                </dl>
                <div className="source-card__footer">
                  <a href={s.docs} target="_blank" rel="noreferrer" className="link-inline" style={{ marginTop: 0 }}>
                    Official API docs <ExternalLink size={12} />
                  </a>
                  <button
                    type="button"
                    className="btn btn--ghost btn--sm"
                    onClick={() => checkOne(s.id)}
                    disabled={busyId != null}
                  >
                    {busyId === s.id ? 'Testing…' : 'Test feed'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
