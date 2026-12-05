import { useEffect, useMemo, useState } from 'react';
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
import DivisionBrief from '../../components/DivisionBrief.jsx';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';

const MONTH_LABEL = (key) =>
  new Date(`${key}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', year: '2-digit', timeZone: 'UTC' });

export default function CyberDashboard() {
  const cves = useRecentCves();
  const kev = useKev();
  const topEpss = useTopEpss(25);
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    if (selected) return;
    const list = cves.data?.cves || [];
    if (!list.length) return;
    const firstInteresting = list.find((c) => c.inKev || c.severity === 'CRITICAL') || list[0];
    if (firstInteresting?.id) setSelected(firstInteresting.id);
  }, [cves.data, selected]);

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
      { key: 'id', header: 'Flaw ID', render: (r) => <span className="cve-id">{r.id}</span> },
      {
        key: 'epss',
        header: '30-Day Attack %',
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
        header: 'Active Attack?',
        sortValue: (r) => (kevIndex.has(r.id) ? 1 : 0),
        render: (r) => (kevIndex.has(r.id) ? <span className="tag tag--danger">Yes (CISA)</span> : <span className="muted">Not yet</span>),
      },
    ],
    [kevIndex],
  );

  return (
    <div className="module module--cyber">
      <DivisionBrief brief={DIVISION_BRIEF.cyber} />
      <div className="stat-grid">
        <StatCard
          tone="cyber"
          icon={Bug}
          label={`New Flaws (${cves.data?.days ?? 7}d)`}
          value={formatNumber(cves.data?.total)}
          sub="Newly published NIST reports"
          loading={cves.loading}
        />
        <StatCard
          tone="rose"
          icon={ShieldAlert}
          label="Critical Flaws"
          value={formatNumber(critical)}
          sub={sampleSize ? `${formatPercent(critical / sampleSize)} of last ${sampleSize} reports` : 'Waiting for NIST'}
          loading={cves.loading}
        />
        <StatCard
          tone="amber"
          icon={Flame}
          label="Active Attacks"
          value={formatNumber(k?.total)}
          sub={k ? `CISA KEV · +${k.added30d} in last 30d` : 'Waiting for CISA'}
          loading={kev.loading}
        />
        <StatCard
          tone="violet"
          icon={Skull}
          label="Ransomware"
          value={formatNumber(k?.ransomware)}
          sub={k ? `${formatPercent(k.ransomware / k.total)} of CISA attack list` : ''}
          loading={kev.loading}
        />
        <StatCard
          tone="cyan"
          icon={TrendingUp}
          label="Top 30d Risk"
          value={topEpss.data ? formatPercent(topEpss.data.items[0]?.epss, 2) : '—'}
          sub={
            topEpss.data
              ? `${formatNumber(topEpss.data.highRiskCount)} flaws above ${formatPercent(topEpss.data.highRiskThreshold, 0)} odds`
              : 'FIRST EPSS forecast'
          }
          loading={topEpss.loading}
        />
      </div>

      <div className="panel-grid">
        <Panel
          title="How dangerous are the newest flaws?"
          subtitle={sampleSize ? `Last ${sampleSize} reports · average score ${s?.averageScore?.toFixed(1) ?? '—'} / 10` : ''}
          explain="Each colour is a severity band from NIST’s 0–10 score. A tall Critical slice means a lot of very serious issues landed recently."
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

        <Panel
          title="New entries on CISA’s attack list"
          subtitle="Monthly count · last 12 months"
          explain="Spikes mean CISA added many flaws that are already being exploited. Patch those months first when planning work."
          icon={Flame}
          resource={kev}
          sources={['kev']}
          span={2}
        >
          {() => <BarChart labels={monthly.labels} datasets={monthly.datasets} height={240} label="KEV monthly additions" />}
        </Panel>

        <Panel
          title="Which countries ship attacked products?"
          subtitle="Vendor HQ for CISA-listed flaws · last 12 months (not victim geography)"
          explain="If Microsoft or Cisco appears, that is where the company is headquartered — not where the hack happened."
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

        <Panel
          title="Same data · by world region"
          subtitle="Grouped continents for the chart above"
          explain="Helps executives see concentration (for example North America vs Asia) without reading every country bar."
          icon={Globe2}
          resource={kev}
          sources={['kev']}
        >
          {() =>
            regionChart ? (
              <DoughnutChart labels={regionChart.labels} values={regionChart.values} label="KEV vendors by region" />
            ) : (
              <p className="muted">No regional breakdown yet.</p>
            )
          }
        </Panel>

        <Panel
          title="Newest flaw feed"
          subtitle="Click a row for full detail, attack odds, and CISA status"
          explain="This table is your ‘inbox’ of new issues. Search by vendor name or keyword to find what affects your stack."
          icon={Bug}
          resource={cves}
          sources={['nvd', 'epss']}
          span={2}
        >
          {(data) => <CveFeed cves={data.cves} epss={epss.data} onSelect={setSelected} selectedId={selected} />}
        </Panel>

        <Panel
          title="Single-flaw deep dive"
          subtitle="NIST description + attack odds + CISA listing"
          explain="Paste any flaw ID here during a meeting to show the client exactly what the public record says."
          icon={ScanSearch}
          sources={['nvd', 'epss']}
          className="panel--sticky"
        >
          <CveInspector cveId={selected} onChange={setSelected} kevIndex={kevIndex} />
        </Panel>

        <Panel
          title="Full CISA attack catalogue"
          subtitle={kev.data ? `Version ${kev.data.catalog.catalogVersion} · updated ${formatDate(kev.data.catalog.dateReleased)}` : ''}
          explain="Every row is a flaw CISA says is actively exploited. Mandatory for US federal agencies; smart prioritisation for everyone else."
          icon={Flame}
          resource={kev}
          sources={['kev', 'epss']}
          span={3}
        >
          {(data) => (
            <KevTable items={data.catalog.vulnerabilities} epss={epss.data} onSelect={setSelected} selectedId={selected} />
          )}
        </Panel>

        <Panel
          title="Vendors hit most often"
          subtitle="Whose products appear on the CISA list · 12 months"
          explain="A tall bar means many separate flaws from that vendor were exploited — worth extra vendor risk conversations."
          icon={ShieldAlert}
          resource={kev}
          sources={['kev']}
        >
          {() => <BarChart horizontal labels={vendors.labels} datasets={vendors.datasets} height={300} label="Top KEV vendors" />}
        </Panel>

        <Panel
          title="Common mistake types"
          subtitle="Weakness categories in the newest NIST batch"
          explain="CWE codes describe the kind of bug (for example cross-site scripting). Shows what classes of fixes you need training for."
          icon={Bug}
          resource={cves}
          sources={['nvd']}
        >
          {() =>
            cweChart.labels.length ? (
              <BarChart horizontal labels={cweChart.labels} datasets={cweChart.datasets} height={300} label="Top CWE" />
            ) : (
              <p className="muted">No CWE classifications yet for this sample.</p>
            )
          }
        </Panel>

        <Panel
          title="Highest chance of attack (30 days)"
          subtitle={topEpss.data ? `FIRST EPSS model · scored ${topEpss.data.scoreDate}` : 'FIRST EPSS model'}
          explain="Sorted by predicted likelihood of exploitation. High numbers are not guaranteed attacks — they are where to focus limited patch windows."
          icon={TrendingUp}
          resource={topEpss}
          sources={['epss']}
        >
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
