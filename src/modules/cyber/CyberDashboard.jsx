import { useMemo, useState } from 'react';
import { Bug, Flame, Gauge, Globe2, ScanSearch, ShieldAlert, Skull, TrendingUp } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatCard from '../../components/StatCard.jsx';
import DataTable from '../../components/DataTable.jsx';
import { BarChart, DoughnutChart } from '../../charts/charts.jsx';
import { PALETTE, SEVERITY_COLORS } from '../../charts/chartTheme.js';
import { SEVERITY_ORDER } from '../../services/api/nvd.js';
import { formatCompact, formatDate, formatNumber, formatPercent, topEntries } from '../../utils/format.js';
import { useEpssScores, useKev, useRecentCves, useTopEpss } from './useCyberData.js';
import CveFeed from './CveFeed.jsx';
import KevTable from './KevTable.jsx';
import CveInspector from './CveInspector.jsx';

const MONTH_LABEL = (key) =>
  new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });

export default function CyberDashboard() {
  const cves = useRecentCves();
  const kev = useKev();
  const topEpss = useTopEpss(25);
  const [selected, setSelected] = useState(null);

  const latestKev = useMemo(() => kev.data?.catalog.vulnerabilities.slice(0, 120) || [], [kev.data]);
  const scoreIds = useMemo(
    () => [...(cves.data?.cves.slice(0, 120).map((c) => c.id) || []), ...latestKev.map((v) => v.id)],
    [cves.data, latestKev],
  );
  const epss = useEpssScores(scoreIds);
  const kevIndex = useMemo(
    () => new Map((kev.data?.catalog.vulnerabilities || []).map((v) => [v.id, v])),
    [kev.data],
  );

  const s = cves.data?.summary;
  const k = kev.data?.summary;

  const severityValues = useMemo(() => (s ? SEVERITY_ORDER.map((key) => s.severity[key]) : []), [s]);
  const severityLabels = useMemo(() => SEVERITY_ORDER.map((x) => x[0] + x.slice(1).toLowerCase()), []);
  const severityColors = useMemo(() => SEVERITY_ORDER.map((x) => SEVERITY_COLORS[x]), []);

  const monthly = useMemo(() => {
    if (!k) return null;
    const keys = Object.keys(k.monthly);
    return {
      labels: keys.map(MONTH_LABEL),
      datasets: [{ label: 'KEV additions', data: keys.map((m) => k.monthly[m]), color: PALETTE.rose }],
    };
  }, [k]);

  const countryChart = useMemo(() => {
    if (!k?.countries?.length) return null;
    return {
      labels: k.countries.map(([name]) => name),
      datasets: [{ label: 'KEV entries (12 mo)', data: k.countries.map(([, n]) => n), color: PALETTE.rose }],
    };
  }, [k]);

  const regionChart = useMemo(() => {
    if (!k?.regions?.length) return null;
    return { labels: k.regions.map(([name]) => name), values: k.regions.map(([, n]) => n) };
  }, [k]);

  const vendors = useMemo(() => {
    if (!k) return null;
    return {
      labels: k.topVendors.map(([v]) => v),
      datasets: [{ label: 'Exploited CVEs (12 mo)', data: k.topVendors.map(([, n]) => n), color: PALETTE.violet }],
    };
  }, [k]);

  const cweChart = useMemo(() => {
    if (!s) return null;
    const top = topEntries(s.cwes, 8);
    return {
      labels: top.map(([c]) => c),
      datasets: [{ label: 'CVEs', data: top.map(([, n]) => n), color: PALETTE.cyan }],
    };
  }, [s]);

  const critical = s ? s.severity.CRITICAL : null;
  const sampleSize = cves.data?.cves.length || 0;

  const epssColumns = useMemo(
    () => [
      { key: 'id', header: 'CVE', render: (r) => <span className="cve-id">{r.id}</span> },
      {
        key: 'epss',
        header: 'Probability',
        align: 'right',
        render: (r) => (
          <span className="meter">
            <span className="meter__bar" style={{ width: `${r.epss * 100}%` }} />
            <span className="mono">{formatPercent(r.epss, 2)}</span>
          </span>
        ),
      },
      {
        key: 'kev',
        header: 'KEV',
        sortValue: (r) => (kevIndex.has(r.id) ? 1 : 0),
        render: (r) => (kevIndex.has(r.id) ? <span className="tag tag--danger">Listed</span> : <span className="muted">—</span>),
      },
    ],
    [kevIndex],
  );

  return (
    <div className="module module--cyber">
      <div className="stat-grid">
        <StatCard
          tone="cyber"
          icon={Bug}
          label={`CVEs published · ${cves.data?.days ?? '–'} days`}
          value={formatNumber(cves.data?.total)}
          sub="NIST NVD publication window"
          loading={cves.loading}
        />
        <StatCard
          tone="rose"
          icon={ShieldAlert}
          label="Critical in latest sample"
          value={formatNumber(critical)}
          sub={sampleSize ? `${formatPercent(critical / sampleSize)} of newest ${sampleSize}` : 'Awaiting NVD'}
          loading={cves.loading}
        />
        <StatCard
          tone="amber"
          icon={Flame}
          label="Known exploited (KEV)"
          value={formatNumber(k?.total)}
          sub={k ? `+${k.added30d} in last 30 days` : 'Awaiting CISA'}
          loading={kev.loading}
        />
        <StatCard
          tone="violet"
          icon={Skull}
          label="Ransomware-linked"
          value={formatNumber(k?.ransomware)}
          sub={k ? `${formatPercent(k.ransomware / k.total)} of catalogue` : ''}
          loading={kev.loading}
        />
        <StatCard
          tone="cyan"
          icon={TrendingUp}
          label="Highest EPSS today"
          value={topEpss.data ? formatPercent(topEpss.data.items[0]?.epss, 2) : '—'}
          sub={
            topEpss.data
              ? `${formatNumber(topEpss.data.highRiskCount)} of ${formatCompact(topEpss.data.total)} CVEs above ${formatPercent(topEpss.data.highRiskThreshold, 0)}`
              : ''
          }
          loading={topEpss.loading}
        />
      </div>

      <div className="panel-grid">
        <Panel
          title="Severity distribution"
          subtitle={sampleSize ? `Newest ${sampleSize} CVEs · avg CVSS ${s?.averageScore?.toFixed(1) ?? '—'}` : ''}
          icon={Gauge}
          resource={cves}
          sources={['nvd']}
        >
          {() => (
            <DoughnutChart
              labels={severityLabels}
              values={severityValues}
              colors={severityColors}
              label="CVE severity distribution"
            />
          )}
        </Panel>

        <Panel title="KEV additions per month" subtitle="Last 12 months" icon={Flame} resource={kev} sources={['kev']} span={2}>
          {() => <BarChart labels={monthly.labels} datasets={monthly.datasets} height={240} label="KEV monthly additions" />}
        </Panel>

        <Panel
          title="Exploited vendors by country"
          subtitle="Headquarters of the vendor named in KEV additions over the last 12 months"
          icon={Globe2}
          resource={kev}
          sources={['kev']}
          span={2}
        >
          {() =>
            countryChart ? (
              <BarChart horizontal labels={countryChart.labels} datasets={countryChart.datasets} height={320} label="KEV vendors by country" />
            ) : (
              <p className="muted">No vendor geography in this window.</p>
            )
          }
        </Panel>

        <Panel title="Exploited vendors by region" subtitle="Same 12-month KEV window" icon={Globe2} resource={kev} sources={['kev']}>
          {() =>
            regionChart ? (
              <DoughnutChart labels={regionChart.labels} values={regionChart.values} label="KEV vendors by region" />
            ) : (
              <p className="muted">No regional breakdown yet.</p>
            )
          }
        </Panel>

        <Panel
          title="Latest published vulnerabilities"
          subtitle="Click a row to inspect NVD detail and EPSS trend"
          icon={Bug}
          resource={cves}
          sources={['nvd', 'epss']}
          span={2}
        >
          {(data) => <CveFeed cves={data.cves} epss={epss.data} onSelect={setSelected} selectedId={selected} />}
        </Panel>

        <Panel title="CVE inspector" subtitle="NVD + EPSS + KEV correlation" icon={ScanSearch} sources={['nvd', 'epss']} className="panel--sticky">
          <CveInspector cveId={selected} onChange={setSelected} kevIndex={kevIndex} />
        </Panel>

        <Panel
          title="Known exploited vulnerabilities"
          subtitle={kev.data ? `Catalogue v${kev.data.catalog.catalogVersion} · released ${formatDate(kev.data.catalog.dateReleased)}` : ''}
          icon={Flame}
          resource={kev}
          sources={['kev', 'epss']}
          span={3}
        >
          {(data) => (
            <KevTable items={data.catalog.vulnerabilities} epss={epss.data} onSelect={setSelected} selectedId={selected} />
          )}
        </Panel>

        <Panel title="Most exploited vendors" subtitle="KEV additions, last 12 months" icon={ShieldAlert} resource={kev} sources={['kev']}>
          {() => <BarChart horizontal labels={vendors.labels} datasets={vendors.datasets} height={300} label="Top KEV vendors" />}
        </Panel>

        <Panel title="Top weaknesses" subtitle="CWE frequency in newest CVEs" icon={Bug} resource={cves} sources={['nvd']}>
          {() =>
            cweChart.labels.length ? (
              <BarChart horizontal labels={cweChart.labels} datasets={cweChart.datasets} height={300} label="Top CWE" />
            ) : (
              <p className="muted">No CWE classifications yet for this sample.</p>
            )
          }
        </Panel>

        <Panel title="Highest exploit probability" subtitle={topEpss.data ? `FIRST EPSS, next 30 days · scored ${topEpss.data.scoreDate}` : 'FIRST EPSS, next 30 days'} icon={TrendingUp} resource={topEpss} sources={['epss']}>
          {(data) => (
            <DataTable
              columns={epssColumns}
              rows={data.items}
              pageSize={8}
              onRowClick={(r) => setSelected(r.id)}
              selectedKey={selected}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
