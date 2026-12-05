import { useMemo, useState } from 'react';
import { Flame, ShieldAlert, TrendingUp } from 'lucide-react';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';
import PublicDivisionPage from '../../components/PublicDivisionPage.jsx';
import LiveFrame from '../../components/LiveFrame.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import { SeverityBadge } from '../../components/StatusBadge.jsx';
import { DoughnutChart } from '../../charts/charts.jsx';
import { SEVERITY_COLORS } from '../../charts/chartTheme.js';
import { SEVERITY_ORDER } from '../../services/api/nvd.js';
import { useEpssScores, useKev, useRecentCves, useTopEpss } from '../../modules/cyber/useCyberData.js';
import { formatDate, formatNumber, formatPercent, truncate } from '../../utils/format.js';

const brief = DIVISION_BRIEF.cyber;

const SEVERITY_FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'CRITICAL', label: 'Critical' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
];

export default function CyberPage() {
  const cves = useRecentCves();
  const kev = useKev();
  const topEpss = useTopEpss(10);
  const [filter, setFilter] = useState('ALL');

  const sampleIds = useMemo(() => (cves.data?.cves || []).slice(0, 60).map((c) => c.id), [cves.data]);
  const epss = useEpssScores(sampleIds);

  const s = cves.data?.summary;
  const k = kev.data?.summary;

  const filteredRows = useMemo(() => {
    const list = cves.data?.cves || [];
    return list
      .filter((row) => filter === 'ALL' || row.severity === filter)
      .slice(0, 8)
      .map((row) => ({
        ...row,
        attackChance: epss.data?.get(row.id)?.epss ?? null,
      }));
  }, [cves.data, filter, epss.data]);

  const severityChart = useMemo(() => {
    if (!s) return null;
    return {
      labels: SEVERITY_ORDER.map((x) => x[0] + x.slice(1).toLowerCase()),
      values: SEVERITY_ORDER.map((x) => s.severity[x]),
      colors: SEVERITY_ORDER.map((x) => SEVERITY_COLORS[x]),
    };
  }, [s]);

  const heroStats = [
    {
      label: `New flaws (${cves.data?.days ?? 7}d)`,
      value: formatNumber(cves.data?.total),
      sub: s ? `${formatNumber(s.severity.CRITICAL)} rated Critical` : 'NIST NVD',
      loading: cves.loading,
    },
    {
      label: 'Confirmed in attacks',
      value: formatNumber(k?.total),
      sub: k ? `+${k.added30d} added last 30d` : 'CISA KEV list',
      loading: kev.loading,
    },
    {
      label: 'Highest 30-day risk',
      value: topEpss.data ? formatPercent(topEpss.data.items[0]?.epss, 1) : '—',
      sub: 'FIRST EPSS probability',
      loading: topEpss.loading,
    },
  ];

  return (
    <PublicDivisionPage
      brief={brief}
      heroStats={heroStats}
      liveTitle="Latest newly published software flaws (NIST + FIRST EPSS)"
      liveExplain="Each row is a newly published security bug. Danger runs 0–10, Attack Chance shows the 30-day probability of hackers targeting it, and a red badge means CISA confirmed active attacks."
      liveControls={
        <SegmentedControl
          options={SEVERITY_FILTERS}
          value={filter}
          onChange={setFilter}
          label="Filter flaws by danger level"
        />
      }
      liveBlock={
        <div className="live-table">
          <div className="live-table__scroll">
            <table>
              <thead>
                <tr>
                  <th>Flaw ID</th>
                  <th>Danger (0–10)</th>
                  <th>30-Day Attack %</th>
                  <th>What is affected &amp; why it matters</th>
                </tr>
              </thead>
              <tbody>
                {filteredRows.map((row) => (
                  <tr key={row.id}>
                    <td className="mono nowrap">
                      <span className="cve-id">
                        {row.id}
                        {row.inKev && (
                          <span className="tag tag--danger">
                            <Flame size={11} /> Active attack
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="nowrap">
                      <SeverityBadge severity={row.severity} score={row.score} />
                    </td>
                    <td className="mono nowrap">
                      {row.attackChance != null ? (
                        <span className="meter">
                          <span className="meter__bar" style={{ width: `${Math.min(100, row.attackChance * 100)}%` }} />
                          <span>{formatPercent(row.attackChance, 2)}</span>
                        </span>
                      ) : epss.loading ? (
                        <span className="muted">Scoring…</span>
                      ) : (
                        <span className="muted">Pending</span>
                      )}
                    </td>
                    <td>
                      <div className="cell-summary">
                        <span>{truncate(row.description, 125)}</span>
                        {row.vendors?.length > 0 && (
                          <small className="muted">Vendor: {truncate(row.vendors.join(', '), 60)}</small>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {!filteredRows.length && (
                  <tr>
                    <td colSpan={4} className="muted">
                      {cves.loading
                        ? 'Loading newest flaws from NIST…'
                        : cves.error
                          ? cves.error.message
                          : 'No flaws match this severity filter in the current sample.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      }
      secondarySection={
        <div className="two-col-live">
          <LiveFrame
            title="Danger mix of newest flaws"
            explain="Shows how many of the latest NIST flaws are Critical (9–10), High (7–8.9), Medium, or Low. Helps leadership see if this week is unusually severe."
          >
            {severityChart ? (
              <DoughnutChart
                labels={severityChart.labels}
                values={severityChart.values}
                colors={severityChart.colors}
                height={260}
                label="Danger mix"
              />
            ) : (
              <div className="loader">{cves.error ? cves.error.message : 'Loading severity chart…'}</div>
            )}
          </LiveFrame>

          <LiveFrame
            title="Newest flaws seen in real attacks (CISA)"
            explain="Unlike regular software bugs, every item below is proven to be exploited by attackers right now. Security teams patch these first."
          >
            {kev.data ? (
              <ul className="feed-list">
                {kev.data.catalog.vulnerabilities.slice(0, 6).map((v) => (
                  <li key={v.id}>
                    <span className="cve-id">{v.id}</span>
                    <span className="feed-list__text">
                      <strong>{v.vendor}</strong> · {v.product}
                      {v.ransomware && <span className="tag tag--danger" style={{ marginLeft: 6 }}>Ransomware</span>}
                    </span>
                    <small className="muted">{formatDate(v.dateAdded + 'T00:00:00Z')}</small>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="loader">{kev.error ? kev.error.message : 'Loading CISA attack list…'}</div>
            )}
          </LiveFrame>
        </div>
      }
      metricCards={[
        <article key="1" className="metric-explainer">
          <ShieldAlert size={22} />
          <h3>Danger Score (0 to 10)</h3>
          <p>
            Also called CVSS. Scores 9.0+ are Critical (full system takeover possible). Scores under 4.0 are Low impact.
          </p>
        </article>,
        <article key="2" className="metric-explainer">
          <Flame size={22} />
          <h3>CISA Active Attack List (KEV)</h3>
          <p>
            If a flaw appears here, hackers are actively using it right now. US federal agencies are legally required to
            patch these before the due date.
          </p>
        </article>,
        <article key="3" className="metric-explainer">
          <TrendingUp size={22} />
          <h3>30-Day Attack Chance (EPSS)</h3>
          <p>
            A real-time percentage predicting if a flaw will be attacked within 30 days. Example:{' '}
            <strong>{formatPercent(0.75, 0)}</strong> means high urgency even if a flaw is not on CISA’s list yet.
          </p>
        </article>,
      ]}
    />
  );
}
