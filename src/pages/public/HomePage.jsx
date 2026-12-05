import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  BellRing,
  Cpu,
  Database,
  Flame,
  Gauge,
  Globe2,
  Lock,
  Orbit,
  RefreshCw,
  Satellite,
  ShieldAlert,
  Waves,
} from 'lucide-react';
import { useKev, useRecentCves } from '../../modules/cyber/useCyberData.js';
import { useSatelliteGroup } from '../../modules/space/useSpaceData.js';
import { useStationConditions, useStations } from '../../modules/ocean/useOceanData.js';
import { DEFAULT_STATION_ID } from '../../services/api/noaaTides.js';
import { SOURCE_LIST } from '../../services/api/sources.js';
import { LineChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { useNow } from '../../hooks/useNow.js';
import { countByCoast } from '../../utils/geo.js';
import LiveFrame from '../../components/LiveFrame.jsx';
import { propagate } from '../../utils/orbit.js';
import { formatDate, formatNumber } from '../../utils/format.js';

const CAPABILITIES = [
  { icon: Database, title: 'Live public data only', text: 'Every figure is pulled directly from authoritative providers such as NIST, CISA, FIRST, CelesTrak and NOAA. No mock datasets, ever.' },
  { icon: RefreshCw, title: 'Automatic 2-minute refresh', text: 'A central refresh manager re-synchronises every module every 2 minutes by default, with instant manual refresh.' },
  { icon: Activity, title: 'API health monitoring', text: 'Latency, failures and availability of every upstream feed are measured on each request and visualised in real time.' },
  { icon: Flame, title: 'Threat correlation', text: 'NVD severity, CISA exploitation status and FIRST EPSS probability are joined per CVE for risk-based prioritisation.' },
  { icon: Orbit, title: 'In-browser orbital mechanics', text: 'Satellite positions and ground tracks are propagated client-side from the latest orbital element sets.' },
  { icon: Lock, title: 'Zero backend, zero secrets', text: 'A pure React application. No server, no database, no API keys; only non-sensitive preferences stay in your browser.' },
];

function LiveStat({ label, value, loading, icon: Icon, tone }) {
  return (
    <div className={`live-stat live-stat--${tone}`}>
      <Icon size={18} />
      <div>
        <strong>{loading ? <span className="shimmer" /> : value}</strong>
        <span>{label}</span>
      </div>
    </div>
  );
}

export default function HomePage() {
  const kev = useKev();
  const cves = useRecentCves();
  const stations = useSatelliteGroup('stations');
  const stationList = useStations();
  const station = useMemo(() => stationList.data?.find((s) => s.id === DEFAULT_STATION_ID), [stationList.data]);
  const conditions = useStationConditions(station);
  const now = useNow(4000);

  const iss = stations.data?.satellites.find((s) => s.id === 25544);
  const issPos = iss ? propagate(iss, new Date(now)) : null;
  const k = kev.data?.summary;

  const coasts = useMemo(() => countByCoast(stationList.data || []), [stationList.data]);
  const vendorRegions = kev.data?.summary.regions?.slice(0, 6) || [];

  const trend = useMemo(() => {
    if (!k) return null;
    const keys = Object.keys(k.monthly);
    return {
      labels: keys.map((m) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })),
      datasets: [{ label: 'Newly exploited CVEs', data: keys.map((m) => k.monthly[m]), color: PALETTE.rose }],
    };
  }, [k]);

  return (
    <>
      <section className="hero">
        <div className="hero__bg" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow">
              <span className="pulse-dot" /> Live multi-domain intelligence
            </span>
            <h1>
              Intelligence across <span className="grad-cyber">cyberspace</span>, <span className="grad-space">orbit</span> and{' '}
              <span className="grad-ocean">ocean</span>.
            </h1>
            <p className="lead">
              The website shows what NEXORA watches and what each reading means. The dashboard is where you filter a
              coast, inspect one vulnerability, or follow a satellite. Every figure comes from a public API.
            </p>
            <div className="hero__ctas">
              <Link to="/dashboard" className="btn btn--primary btn--lg">
                Launch Dashboard <ArrowRight size={18} />
              </Link>
              <Link to="/divisions" className="btn btn--ghost btn--lg">
                Explore Divisions
              </Link>
            </div>
          </div>
          <div className="hero__visual">
            <img src="/images/earth-orbit.jpg" alt="Earth photographed from orbit" className="hero__photo" />
            <LiveFrame
              title="Live readings on this page"
              explain="These four numbers are requested when the page opens. New vulnerability records come from NIST. Known exploited flaws come from CISA. The station position comes from CelesTrak. The water level comes from the NOAA gauge at San Francisco."
            >
            <div className="hero__live">
              <LiveStat tone="cyber" icon={ShieldAlert} label={`New vulnerability records, last ${cves.data?.days ?? 7} days`} value={formatNumber(cves.data?.total)} loading={cves.loading} />
              <LiveStat tone="amber" icon={Flame} label="Flaws attackers are already using" value={formatNumber(k?.total)} loading={kev.loading} />
              <LiveStat
                tone="space"
                icon={Satellite}
                label="Space station position (latitude, longitude)"
                value={issPos ? `${issPos.lat.toFixed(2)}°, ${issPos.lon.toFixed(2)}°` : '—'}
                loading={stations.loading}
              />
              <LiveStat
                tone="ocean"
                icon={Waves}
                label="San Francisco water level above low tide"
                value={conditions.data?.waterLevel ? `${formatNumber(conditions.data.waterLevel.v, 2)} m` : '—'}
                loading={conditions.loading || stationList.loading}
              />
            </div>
            </LiveFrame>
          </div>
        </div>
      </section>

      <section className="section" id="divisions">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Three intelligence divisions</span>
            <h2>Three questions, three feeds</h2>
            <p className="muted">Each card is one question. The dashboard answers it with the live source named on the card.</p>
          </div>
          <div className="card-grid card-grid--3">
            <article className="feature-card feature-card--cyber">
              <img src="/images/cyber-ops.jpg" alt="Operations room with security monitors" />
              <ShieldAlert size={28} />
              <h3>Cyber: what is being attacked</h3>
              <p>New flaw records, which of them attackers are already using, and the chance a flaw gets used in the next 30 days.</p>
              <ul>
                <li>NIST publishes the new records and a severity score</li>
                <li>CISA lists the ones confirmed in real attacks</li>
                <li>FIRST estimates the chance of exploitation</li>
              </ul>
              <Link to="/dashboard/cyber" className="link-inline">
                Open Cyber module <ArrowRight size={14} />
              </Link>
            </article>
            <article className="feature-card feature-card--space">
              <img src="/images/satellite.jpg" alt="Communications satellite above Earth" />
              <Satellite size={28} />
              <h3>Space: where objects are</h3>
              <p>Pick a catalogue, see each object on a map, and read who owns it. The position is calculated in your browser from the latest orbit file.</p>
              <ul>
                <li>CelesTrak supplies the orbit file and the owner country</li>
                <li>The map shows the current point under each object</li>
                <li>Low, medium, and geosynchronous orbits are labeled</li>
              </ul>
              <Link to="/dashboard/space" className="link-inline">
                Open Space module <ArrowRight size={14} />
              </Link>
            </article>
            <article className="feature-card feature-card--ocean">
              <img src="/images/ocean-coast.jpg" alt="Coastline with waves and a small pier" />
              <Waves size={28} />
              <h3>Ocean: how high the water is</h3>
              <p>Choose a US coast, then one NOAA gauge. You see the measured water level, the predicted tide, and the waves offshore.</p>
              <ul>
                <li>NOAA reports the gauge reading, tide, wind, and temperature</li>
                <li>The same directory groups gauges by coast</li>
                <li>Open-Meteo adds wave height and sea temperature</li>
              </ul>
              <Link to="/dashboard/ocean" className="link-inline">
                Open Ocean module <ArrowRight size={14} />
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">
              <Globe2 size={14} /> Geographic coverage
            </span>
            <h2>Broken out the way the sources are published</h2>
            <p className="muted">
              Victim country is not in a CVE record, and NOAA does not run a global tide network. NEXORA shows the
              geography each feed actually carries.
            </p>
          </div>
          <div className="coverage-block">
            <div>
              <h3>Vendor regions in the KEV catalogue</h3>
              <ul className="coast-list">
                {vendorRegions.map(([name, count]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <strong>{count}</strong>
                  </li>
                ))}
                {!vendorRegions.length && <li><span className="muted">Loading CISA KEV…</span></li>}
              </ul>
            </div>
            <div>
              <h3>NOAA water-level gauges by coast</h3>
              <ul className="coast-list">
                {coasts.map((coast) => (
                  <li key={coast.id}>
                    <span>{coast.name}</span>
                    <strong>{coast.count}</strong>
                  </li>
                ))}
                {!coasts.length && <li><span className="muted">Loading the NOAA directory…</span></li>}
              </ul>
            </div>
          </div>
          <Link to="/coverage" className="btn btn--ghost" style={{ marginTop: '1.5rem' }}>
            See country and region coverage <ArrowRight size={16} />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Platform capabilities</span>
            <h2>Built for real-time awareness</h2>
          </div>
          <div className="card-grid card-grid--3">
            {CAPABILITIES.map((c) => (
              <article key={c.title} className="cap-card">
                <span className="cap-card__icon">
                  <c.icon size={20} />
                </span>
                <h3>{c.title}</h3>
                <p>{c.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container snapshot">
          <div className="snapshot__copy">
            <span className="eyebrow">Live snapshot</span>
            <h2>Active exploitation, right now</h2>
            <p className="muted">
              New entries in the CISA Known Exploited Vulnerabilities catalogue over the last twelve months, streamed from
              the official dataset as you load this page.
            </p>
            {kev.data && (
              <ul className="feed-list">
                {kev.data.catalog.vulnerabilities.slice(0, 5).map((v) => (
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
          </div>
          <LiveFrame
            title="Newly exploited vulnerabilities"
            explain="Each point is how many vulnerabilities CISA added to the known-exploited catalogue in that month. A rise means more confirmed attacks entered the public list, not more attacks measured by NEXORA."
          >
          <div className="snapshot__chart panel">
            {trend ? (
              <LineChart labels={trend.labels} datasets={trend.datasets} height={280} label="KEV additions per month" />
            ) : (
              <div className="loader">{kev.error ? kev.error.message : 'Loading CISA KEV…'}</div>
            )}
          </div>
          </LiveFrame>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">How it works</span>
            <h2>From public feed to decision in seconds</h2>
          </div>
          <ol className="steps">
            <li>
              <Cpu size={20} />
              <h3>Fetch</h3>
              <p>Your browser calls each provider directly with the native Fetch API; no intermediary servers.</p>
            </li>
            <li>
              <Gauge size={20} />
              <h3>Measure</h3>
              <p>Every response is timed and recorded by the API health monitor.</p>
            </li>
            <li>
              <Orbit size={20} />
              <h3>Analyse</h3>
              <p>Data is normalised, correlated and transformed into metrics and charts in-browser.</p>
            </li>
            <li>
              <BellRing size={20} />
              <h3>Refresh</h3>
              <p>The refresh manager re-synchronises all modules every 2 minutes automatically.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head">
            <span className="eyebrow">Trusted data providers</span>
            <h2>{SOURCE_LIST.length} public feeds, zero API keys</h2>
          </div>
          <div className="source-strip">
            {SOURCE_LIST.map((s) => (
              <a key={s.id} href={s.docs} target="_blank" rel="noreferrer" className={`source-chip source-chip--${s.division}`}>
                {s.name}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section cta">
        <div className="container cta__inner">
          <h2>Ready to see the whole picture?</h2>
          <p>Open the command dashboard and watch three domains update live.</p>
          <Link to="/dashboard" className="btn btn--primary btn--lg">
            Enter NEXORA <ArrowRight size={18} />
          </Link>
        </div>
      </section>
    </>
  );
}
