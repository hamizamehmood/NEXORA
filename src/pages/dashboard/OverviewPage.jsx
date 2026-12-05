import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Flame, Globe2, MapPin, Satellite, ShieldAlert, Waves } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import { BarChart, DoughnutChart, LineChart } from '../../charts/charts.jsx';
import { PALETTE, SEVERITY_COLORS } from '../../charts/chartTheme.js';
import { SEVERITY_ORDER } from '../../services/api/nvd.js';
import { SOURCE_LIST } from '../../services/api/sources.js';
import { useKev, useRecentCves } from '../../modules/cyber/useCyberData.js';
import { useSatelliteGroup } from '../../modules/space/useSpaceData.js';
import { useMarine, useStationConditions, useStations } from '../../modules/ocean/useOceanData.js';
import { countByCoast } from '../../utils/geo.js';
import { useSelectedStation } from '../../modules/ocean/OceanDashboard.jsx';
import GroundTrack from '../../modules/space/GroundTrack.jsx';
import TideChart from '../../modules/ocean/TideChart.jsx';
import { useApiHealth } from '../../hooks/useApiHealth.js';
import { useRefreshState } from '../../hooks/useRefresh.js';
import { useNow } from '../../hooks/useNow.js';
import { propagate } from '../../utils/orbit.js';
import { formatDate, formatDuration, formatNumber, formatTime, timeAgo } from '../../utils/format.js';

function Metric({ label, value, loading }) {
  return (
    <div className="division-card__metric">
      <span className="muted">{label}</span>
      <strong>{loading ? <span className="shimmer" /> : value}</strong>
    </div>
  );
}

export default function OverviewPage() {
  const cves = useRecentCves();
  const kev = useKev();
  const stations = useSatelliteGroup('stations');
  const { station } = useSelectedStation();
  const stationList = useStations();
  const conditions = useStationConditions(station);
  const marine = useMarine(station?.lat, station?.lng);
  const { records, summary } = useApiHealth();
  const refresh = useRefreshState();
  const now = useNow(5000);

  const iss = useMemo(
    () => stations.data?.satellites.find((s) => s.id === 25544) || stations.data?.satellites[0] || null,
    [stations.data],
  );
  const issPos = iss ? propagate(iss, new Date(now)) : null;

  const s = cves.data?.summary;
  const k = kev.data?.summary;
  const c = conditions.data;

  const sevLabels = useMemo(() => SEVERITY_ORDER.map((x) => x[0] + x.slice(1).toLowerCase()), []);
  const sevColors = useMemo(() => SEVERITY_ORDER.map((x) => SEVERITY_COLORS[x]), []);
  const sevValues = useMemo(() => (s ? SEVERITY_ORDER.map((x) => s.severity[x]) : []), [s]);

  const kevTrend = useMemo(() => {
    if (!k) return null;
    const keys = Object.keys(k.monthly);
    return {
      labels: keys.map((m) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })),
      datasets: [{ label: 'KEV additions', data: keys.map((m) => k.monthly[m]), color: PALETTE.rose }],
    };
  }, [k]);

  return (
    <div className="module module--overview">
      <section className="overview-hero">
        <div>
          <span className="eyebrow">Dashboard</span>
          <h2>Compare live cyber, space, and ocean readings in one place.</h2>
          <p className="muted">
            The website explains the feeds. This page is the working view: filter a coast, inspect a vulnerability, or
            follow a satellite. Last synchronised {formatTime(refresh.lastRefreshAt)}. Refresh every {refresh.intervalMinutes}{' '}
            minutes. A red dot marks live data. Magnify opens a larger view.
          </p>
        </div>
        <Link to="/dashboard/monitor" className="overview-hero__health">
          <StatusBadge status={summary.overall} label={summary.overall === 'unknown' ? 'Connecting to feeds…' : undefined} />
          <span>
            <strong>{summary.operational}</strong>/{summary.checked} contacted feeds operational
          </span>
          <span className="muted">Avg latency {formatDuration(summary.avgLatency)}</span>
        </Link>
      </section>

      <div className="division-grid">
        <article className="division-card division-card--cyber">
          <header>
            <ShieldAlert size={20} />
            <h3>Cyber</h3>
            <Link to="/dashboard/cyber" aria-label="Open cyber division">
              <ArrowRight size={16} />
            </Link>
          </header>
          <Metric label={`CVEs · ${cves.data?.days ?? 7} d`} value={formatNumber(cves.data?.total)} loading={cves.loading} />
          <Metric label="Critical (sample)" value={formatNumber(s?.severity.CRITICAL)} loading={cves.loading} />
          <Metric label="KEV added · 30 d" value={k ? `+${k.added30d}` : '—'} loading={kev.loading} />
        </article>
        <article className="division-card division-card--space">
          <header>
            <Satellite size={20} />
            <h3>Space</h3>
            <Link to="/dashboard/space" aria-label="Open space division">
              <ArrowRight size={16} />
            </Link>
          </header>
          <Metric label={`${iss?.name || 'ISS'} lat / lon`} value={issPos ? `${issPos.lat.toFixed(1)}°, ${issPos.lon.toFixed(1)}°` : '—'} loading={stations.loading} />
          <Metric label="Altitude" value={issPos ? `${formatNumber(issPos.altitude, 0)} km` : '—'} loading={stations.loading} />
          <Metric label="Station-group objects" value={formatNumber(stations.data?.summary.count)} loading={stations.loading} />
        </article>
        <article className="division-card division-card--ocean">
          <header>
            <Waves size={20} />
            <h3>Ocean</h3>
            <Link to="/dashboard/ocean" aria-label="Open ocean division">
              <ArrowRight size={16} />
            </Link>
          </header>
          <Metric label={`${station?.name || 'Station'} level`} value={c?.waterLevel ? `${formatNumber(c.waterLevel.v, 2)} m` : '—'} loading={conditions.loading} />
          <Metric
            label="Next tide"
            value={c?.extremes?.[0] ? `${c.extremes[0].type} ${formatTime(c.extremes[0].t)}` : '—'}
            loading={conditions.loading}
          />
          <Metric
            label="Wave height"
            value={marine.data?.current?.wave_height != null ? `${formatNumber(marine.data.current.wave_height, 2)} m` : '—'}
            loading={marine.loading}
          />
        </article>
      </div>

      <div className="panel-grid">
        <Panel title="CVE severity mix" subtitle="Newest published CVEs" icon={ShieldAlert} resource={cves} sources={['nvd']}>
          {() => <DoughnutChart labels={sevLabels} values={sevValues} colors={sevColors} height={220} label="Severity" />}
        </Panel>
        <Panel title="Active exploitation trend" subtitle="CISA KEV additions per month" icon={Flame} resource={kev} sources={['kev']} span={2}>
          {() => <LineChart labels={kevTrend.labels} datasets={kevTrend.datasets} height={220} label="KEV trend" />}
        </Panel>

        <Panel title="Space station tracking" subtitle="Live sub-points and next ISS orbit" icon={Globe2} resource={stations} sources={['celestrak']} span={2}>
          {(data) => <GroundTrack satellites={data.satellites} selected={iss} now={now} />}
        </Panel>
        <Panel title="Latest exploited CVEs" icon={Flame} resource={kev} sources={['kev']}>
          {(data) => (
            <ul className="feed-list">
              {data.catalog.vulnerabilities.slice(0, 7).map((v) => (
                <li key={v.id}>
                  <span className="cve-id">{v.id}</span>
                  <span className="feed-list__text">
                    {v.vendor} {v.product}
                  </span>
                  <small className="muted">{formatDate(v.dateAdded + 'T00:00:00Z')}</small>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title={`Water level · ${station?.name || ''}`} subtitle="Observed vs predicted" icon={Waves} resource={conditions} sources={['noaaTides']} span={2}>
          {(data) => <TideChart observed={data.observed} predicted={data.predicted} datum={data.datum} />}
        </Panel>
        <Panel title="KEV vendors by region" subtitle="Headquarters, additions in the last 12 months" icon={Globe2} resource={kev} sources={['kev']}>
          {(data) => (
            <DoughnutChart
              labels={data.summary.regions.map(([name]) => name)}
              values={data.summary.regions.map(([, n]) => n)}
              height={220}
              label="KEV vendor regions"
            />
          )}
        </Panel>
        <Panel title="NOAA gauges by coast" subtitle="Water-level station directory" icon={MapPin} resource={stationList} sources={['noaaMeta']} span={2}>
          {(data) => {
            const coasts = countByCoast(data);
            return (
              <BarChart
                horizontal
                labels={coasts.map((c) => c.name)}
                datasets={[{ label: 'Stations', data: coasts.map((c) => c.count), color: PALETTE.cyan }]}
                height={220}
                label="Stations by coast"
              />
            );
          }}
        </Panel>
        <Panel title="Feed health" icon={Activity} sources={[]}>
          <ul className="health-list">
            {SOURCE_LIST.map((src) => {
              const r = records[src.id];
              return (
                <li key={src.id}>
                  <span>{src.name}</span>
                  <StatusBadge status={r.status} />
                  <small className="muted">{r.lastCheckedAt ? timeAgo(r.lastCheckedAt, now) : '—'}</small>
                </li>
              );
            })}
          </ul>
          <Link to="/dashboard/monitor" className="link-inline">
            Open API monitor <ArrowRight size={12} />
          </Link>
        </Panel>
      </div>
    </div>
  );
}
