import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Activity, ArrowRight, Flame, Globe2, MapPin, Satellite, ShieldAlert, Waves } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import LiveDot from '../../components/LiveDot.jsx';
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
      labels: keys.map((m) =>
        new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      ),
      datasets: [{ label: 'Confirmed exploited flaws', data: keys.map((m) => k.monthly[m]), color: PALETTE.rose }],
    };
  }, [k]);

  return (
    <div className="module module--overview">
      <section className="overview-hero">
        <div>
          <span className="eyebrow">
            <LiveDot /> Unified Command Centre
          </span>
          <h2>Cyber, Space &amp; Ocean — live in one plain-English view</h2>
          <p className="muted">
            Every box with a red dot pulls live public data directly from official providers. Last synced{' '}
            <strong>{formatTime(refresh.lastRefreshAt)}</strong> (auto-refreshes every {refresh.intervalMinutes} min).
            Click the magnify icon on any box to zoom in during a presentation.
          </p>
        </div>
        <Link to="/dashboard/monitor" className="overview-hero__health">
          <StatusBadge
            status={summary.overall}
            label={summary.overall === 'unknown' ? 'Connecting to feeds…' : undefined}
          />
          <span>
            <strong>{summary.operational}</strong>/{summary.checked || SOURCE_LIST.length} live feeds healthy
          </span>
          <span className="muted">Average speed {formatDuration(summary.avgLatency)}</span>
        </Link>
      </section>

      <div className="division-grid">
        <article className="division-card division-card--cyber">
          <header>
            <ShieldAlert size={20} />
            <h3>Cyber · Software Risk</h3>
            <Link to="/dashboard/cyber" aria-label="Open cyber division">
              <ArrowRight size={16} />
            </Link>
          </header>
          <Metric label={`New flaws (${cves.data?.days ?? 7}d)`} value={formatNumber(cves.data?.total)} loading={cves.loading} />
          <Metric label="Critical danger (batch)" value={formatNumber(s?.severity.CRITICAL)} loading={cves.loading} />
          <Metric label="Active attacks (+30d)" value={k ? `+${k.added30d} (${formatNumber(k.total)} total)` : '—'} loading={kev.loading} />
        </article>

        <article className="division-card division-card--space">
          <header>
            <Satellite size={20} />
            <h3>Space · Orbit Watch</h3>
            <Link to="/dashboard/space" aria-label="Open space division">
              <ArrowRight size={16} />
            </Link>
          </header>
          <Metric
            label={`${iss?.name || 'ISS'} live position`}
            value={issPos ? `${issPos.lat.toFixed(1)}°, ${issPos.lon.toFixed(1)}°` : '—'}
            loading={stations.loading}
          />
          <Metric
            label="Height & speed"
            value={issPos ? `${formatNumber(issPos.altitude, 0)} km · ${formatNumber(issPos.velocity * 3600, 0)} km/h` : '—'}
            loading={stations.loading}
          />
          <Metric label="Tracked stations" value={formatNumber(stations.data?.summary.count)} loading={stations.loading} />
        </article>

        <article className="division-card division-card--ocean">
          <header>
            <Waves size={20} />
            <h3>Ocean · Coastal Watch</h3>
            <Link to="/dashboard/ocean" aria-label="Open ocean division">
              <ArrowRight size={16} />
            </Link>
          </header>
          <Metric
            label={`${station?.name?.split(',')[0] || 'Pier'} water height`}
            value={c?.waterLevel ? `${formatNumber(c.waterLevel.v, 2)} m` : '—'}
            loading={conditions.loading}
          />
          <Metric
            label="Next high / low tide"
            value={c?.extremes?.[0] ? `${c.extremes[0].type} ${formatTime(c.extremes[0].t)}` : '—'}
            loading={conditions.loading}
          />
          <Metric
            label="Offshore wave height"
            value={marine.data?.current?.wave_height != null ? `${formatNumber(marine.data.current.wave_height, 2)} m` : '—'}
            loading={marine.loading}
          />
        </article>
      </div>

      <div className="panel-grid">
        <Panel
          title="How severe are the newest flaws?"
          subtitle="NIST 0–10 danger mix"
          explain="Splits the latest published software flaws into Critical, High, Medium, and Low danger bands."
          icon={ShieldAlert}
          resource={cves}
          sources={['nvd']}
        >
          {() => <DoughnutChart labels={sevLabels} values={sevValues} colors={sevColors} height={220} label="Severity mix" />}
        </Panel>

        <Panel
          title="Confirmed real attacks per month"
          subtitle="CISA active-attack list · last 12 months"
          explain="Each month counts how many software flaws CISA verified as actively exploited by hackers in the real world."
          icon={Flame}
          resource={kev}
          sources={['kev']}
          span={2}
        >
          {() => <LineChart labels={kevTrend.labels} datasets={kevTrend.datasets} height={220} label="CISA KEV trend" />}
        </Panel>

        <Panel
          title="Live Space Station world map"
          subtitle="Real-time position & next 95-minute orbit path"
          explain="Shows where the International Space Station and other orbiting stations are right now, computed live in your browser."
          icon={Globe2}
          resource={stations}
          sources={['celestrak']}
          span={2}
        >
          {(data) => <GroundTrack satellites={data.satellites} selected={iss} now={now} />}
        </Panel>

        <Panel
          title="Newest flaws under active attack"
          subtitle="Most recent CISA alerts"
          explain="These specific vendor products were just added to the US government active-exploitation watchlist."
          icon={Flame}
          resource={kev}
          sources={['kev']}
        >
          {(data) => (
            <ul className="feed-list">
              {data.catalog.vulnerabilities.slice(0, 7).map((v) => (
                <li key={v.id}>
                  <span className="cve-id">{v.id}</span>
                  <span className="feed-list__text">
                    <strong>{v.vendor}</strong> · {v.product}
                  </span>
                  <small className="muted">{formatDate(v.dateAdded + 'T00:00:00Z')}</small>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel
          title={`Water height · ${station?.name || 'NOAA pier'}`}
          subtitle="Real sensor reading vs predicted tide"
          explain="Solid line = measured water height. Dashed line = expected tide. When solid rises above dashed, weather is pushing extra water onto the coast."
          icon={Waves}
          resource={conditions}
          sources={['noaaTides']}
          span={2}
        >
          {(data) => <TideChart observed={data.observed} predicted={data.predicted} datum={data.datum} />}
        </Panel>

        <Panel
          title="Attacked software by vendor region"
          subtitle="Vendor HQ · last 12 months"
          explain="Shows which world regions house the software vendors behind CISA-listed vulnerabilities (vendor HQ, not victim location)."
          icon={Globe2}
          resource={kev}
          sources={['kev']}
        >
          {(data) => (
            <DoughnutChart
              labels={data.summary.regions.map(([name]) => name)}
              values={data.summary.regions.map(([, n]) => n)}
              height={220}
              label="Vendor regions"
            />
          )}
        </Panel>

        <Panel
          title="NOAA water gauges by US coastline"
          subtitle="Active live sensor network"
          explain="Shows how many active NOAA water-level gauges are available along each coastline."
          icon={MapPin}
          resource={stationList}
          sources={['noaaMeta']}
          span={2}
        >
          {(data) => {
            const coasts = countByCoast(data);
            return (
              <BarChart
                horizontal
                labels={coasts.map((c) => c.name)}
                datasets={[{ label: 'Active gauges', data: coasts.map((c) => c.count), color: PALETTE.cyan }]}
                height={220}
                label="Gauges by coast"
              />
            );
          }}
        </Panel>

        <Panel
          title="Live API connection health"
          subtitle="Real-time status of all public feeds"
          explain="Confirms each upstream government and scientific API is reachable from your browser right now."
          icon={Activity}
          sources={[]}
          live
        >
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
            Open full API Monitor <ArrowRight size={12} />
          </Link>
        </Panel>
      </div>
    </div>
  );
}
