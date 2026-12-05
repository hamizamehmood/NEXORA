import { useEffect, useMemo, useRef, useState } from 'react';
import { Activity, CircleCheck, CircleX, Clock, Database, ExternalLink, Gauge, Stethoscope, TriangleAlert } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatCard from '../../components/StatCard.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { LineChart } from '../../charts/charts.jsx';
import { SERIES_COLORS } from '../../charts/chartTheme.js';
import { useApiHealth } from '../../hooks/useApiHealth.js';
import { useRefreshTick } from '../../hooks/useRefresh.js';
import { useNow } from '../../hooks/useNow.js';
import { probeAll, probeSource } from '../../services/apiHealth.js';
import { DIVISIONS, SOURCE_LIST } from '../../services/api/sources.js';
import { formatDuration, formatPercent, formatTime, timeAgo } from '../../utils/format.js';

const tick = (v) => new Date(v).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });

export default function ApiMonitorPage() {
  const { records, summary } = useApiHealth();
  const refreshTick = useRefreshTick();
  const now = useNow(5000);
  const [probing, setProbing] = useState(null);

  const runAll = async () => {
    setProbing('all');
    await probeAll();
    setProbing(null);
  };

  const runOne = async (id) => {
    setProbing(id);
    await probeSource(id);
    setProbing(null);
  };

  useEffect(() => {
    const unchecked = SOURCE_LIST.filter((s) => !records[s.id].lastCheckedAt);
    if (unchecked.length) Promise.allSettled(unchecked.map((s) => probeSource(s.id)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const seenTick = useRef(refreshTick);
  useEffect(() => {
    if (refreshTick === seenTick.current) return;
    seenTick.current = refreshTick;
    probeAll();
  }, [refreshTick]);

  const latencyChart = useMemo(
    () =>
      SOURCE_LIST.filter((s) => records[s.id].history.length)
        .map((s, i) => ({
          label: s.name,
          data: records[s.id].history.map((h) => ({ x: h.t, y: Math.round(h.latency) })),
          color: SERIES_COLORS[i % SERIES_COLORS.length],
          fill: false,
          pointRadius: 2,
        })),
    [records],
  );

  const chartOptions = useMemo(
    () => ({
      parsing: false,
      animation: false,
      plugins: {
        legend: { display: true, position: 'bottom' },
        tooltip: { callbacks: { label: (c) => `${c.dataset.label}: ${c.parsed.y} ms` } },
      },
      scales: {
        x: { type: 'linear', ticks: { callback: tick, maxTicksLimit: 8 } },
        y: { beginAtZero: true, title: { display: true, text: 'Latency (ms)' } },
      },
    }),
    [],
  );

  return (
    <div className="module module--monitor">
      <section className="overview-hero">
        <div>
          <span className="eyebrow">Live Data Verification</span>
          <h2>Proof that every chart in NEXORA is 100% live</h2>
          <p className="muted">
            Every request made by your browser to NIST, CISA, FIRST, CelesTrak, NOAA, and Open-Meteo is timed and logged
            here. Click &ldquo;Run diagnostics&rdquo; during a client meeting to test every official feed live.
          </p>
        </div>
        <button type="button" className="btn btn--primary" onClick={runAll} disabled={probing != null}>
          <Stethoscope size={15} className={probing === 'all' ? 'spin' : ''} />
          {probing === 'all' ? 'Testing all feeds…' : 'Test all live feeds now'}
        </button>
      </section>

      <div className="stat-grid">
        <StatCard tone="emerald" icon={CircleCheck} label="Operational" value={summary.operational} sub={`of ${summary.total} feeds`} />
        <StatCard tone="amber" icon={TriangleAlert} label="Degraded" value={summary.degraded} sub="Slow (>4 s) or intermittent" />
        <StatCard tone="rose" icon={CircleX} label="Down" value={summary.down} sub="Two consecutive failures" />
        <StatCard tone="cyan" icon={Gauge} label="Average latency" value={formatDuration(summary.avgLatency)} sub="Last response per feed" />
        <StatCard tone="violet" icon={Activity} label="Success rate" value={formatPercent(summary.successRate)} sub="This session" />
      </div>

      <div className="panel-grid">
        <Panel
          title="Live provider health table"
          subtitle="Real-time status, response speed, and error log"
          explain="Green = provider answered normally. Yellow = slow (>4s) or intermittent. Click Test on any row to ping that API right now."
          icon={Database}
          span={3}
          live
        >
          <div className="data-table">
            <div className="data-table__scroll">
              <table>
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>Division</th>
                    <th>Status</th>
                    <th style={{ textAlign: 'right' }}>Latency</th>
                    <th style={{ textAlign: 'right' }}>Calls (ok / fail / cached)</th>
                    <th>Last success</th>
                    <th>Last error</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {SOURCE_LIST.map((src) => {
                    const r = records[src.id];
                    return (
                      <tr key={src.id}>
                        <td>
                          <div className="cell-summary">
                            <strong>{src.name}</strong>
                            <a className="muted small" href={src.docs} target="_blank" rel="noreferrer">
                              {new URL(src.baseUrl).host} <ExternalLink size={10} />
                            </a>
                          </div>
                        </td>
                        <td>
                          <span className={`tag tag--${src.division}`}>{DIVISIONS[src.division].short}</span>
                        </td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                        <td style={{ textAlign: 'right' }} className="mono">
                          {formatDuration(r.lastLatency)}
                        </td>
                        <td style={{ textAlign: 'right' }} className="mono">
                          {r.successCount} / {r.failureCount} / {r.cacheHits}
                        </td>
                        <td className="nowrap">{r.lastSuccessAt ? timeAgo(r.lastSuccessAt, now) : '—'}</td>
                        <td className="small">
                          {r.lastError ? (
                            <span className="text-danger" title={r.lastFailureAt ? formatTime(r.lastFailureAt) : ''}>
                              {r.lastError}
                            </span>
                          ) : (
                            <span className="muted">—</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="btn btn--ghost btn--sm"
                            onClick={() => runOne(src.id)}
                            disabled={probing != null}
                          >
                            {probing === src.id ? 'Testing…' : 'Test'}
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </Panel>

        <Panel
          title="Response speed over time"
          subtitle="Last 60 measured requests per provider (lower is faster)"
          explain="Plots exact response latency in milliseconds for each upstream API call during this session."
          icon={Clock}
          span={3}
          live
        >
          {latencyChart.length ? (
            <LineChart datasets={latencyChart} options={chartOptions} height={300} label="API latency timeline" />
          ) : (
            <p className="muted">Waiting for the first measured responses…</p>
          )}
        </Panel>

        {SOURCE_LIST.map((src) => (
          <Panel key={src.id} title={src.name} subtitle={src.provider} icon={Database}>
            <p className="small">{src.description}</p>
            <dl className="kv-grid">
              <div>
                <dt>Endpoint</dt>
                <dd className="mono small break">{src.baseUrl}</dd>
              </div>
              <div>
                <dt>Auth</dt>
                <dd>None (public, CORS-enabled)</dd>
              </div>
              {src.minGapMs && (
                <div>
                  <dt>Client throttle</dt>
                  <dd>{src.minGapMs / 1000} s between calls</dd>
                </div>
              )}
              {src.minIntervalMs && (
                <div>
                  <dt>Re-download floor</dt>
                  <dd>{src.minIntervalMs / 3600000} h per query</dd>
                </div>
              )}
            </dl>
          </Panel>
        ))}
      </div>
    </div>
  );
}
