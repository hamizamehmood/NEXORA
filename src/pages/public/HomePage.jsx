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
import { useMarine, useStationConditions, useStations } from '../../modules/ocean/useOceanData.js';
import { DEFAULT_STATION_ID } from '../../services/api/noaaTides.js';
import { SOURCE_LIST } from '../../services/api/sources.js';
import { LineChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { useNow } from '../../hooks/useNow.js';
import { useGsapHero, useGsapReveal } from '../../hooks/useGsapReveal.js';
import { countByCoast } from '../../utils/geo.js';
import LiveFrame from '../../components/LiveFrame.jsx';
import LiveDot from '../../components/LiveDot.jsx';
import { propagate } from '../../utils/orbit.js';
import { formatDate, formatNumber } from '../../utils/format.js';

const CAPABILITIES = [
  {
    icon: Database,
    title: '100% live public feeds',
    text: 'Every single number comes directly from NIST, CISA, FIRST, CelesTrak, NOAA, and Open-Meteo. Zero fake or hardcoded demo data.',
  },
  {
    icon: RefreshCw,
    title: 'Automatic 2-minute sync',
    text: 'All modules refresh automatically every 2 minutes in the background, with a one-click Refresh button anytime during a meeting.',
  },
  {
    icon: Activity,
    title: 'Built-in API health monitor',
    text: 'Response speed, uptime, and errors for every upstream provider are measured live so clients can see proof of live data.',
  },
  {
    icon: Flame,
    title: 'Plain-English threat clarity',
    text: 'Raw security codes (CVE, CVSS, KEV, EPSS) are translated into clear danger levels, active attacks, and 30-day risk odds.',
  },
  {
    icon: Orbit,
    title: 'Live orbital calculation',
    text: 'Satellite coordinates, speed, and next-orbit ground tracks update in real time right inside the browser.',
  },
  {
    icon: Lock,
    title: 'Zero backend, zero secrets',
    text: 'Pure frontend React application with no database or private API keys — fast to host, audit, and present anywhere.',
  },
];

function LiveStat({ label, value, sub, loading, icon: Icon, tone }) {
  return (
    <div className={`live-stat live-stat--${tone}`}>
      <Icon size={18} />
      <div>
        <strong>{loading ? <span className="shimmer" /> : value}</strong>
        <span>{label}</span>
        {sub && <small className="live-stat__sub">{sub}</small>}
      </div>
    </div>
  );
}

export default function HomePage() {
  const heroRef = useGsapHero();
  const pageRef = useGsapReveal({ childSelector: '.reveal-child' });

  const kev = useKev();
  const cves = useRecentCves();
  const stations = useSatelliteGroup('stations');
  const stationList = useStations();
  const station = useMemo(() => stationList.data?.find((s) => s.id === DEFAULT_STATION_ID), [stationList.data]);
  const conditions = useStationConditions(station);
  const marine = useMarine(station?.lat, station?.lng);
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
      labels: keys.map((m) =>
        new Date(`${m}-01T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }),
      ),
      datasets: [{ label: 'Flaws added to CISA attack list', data: keys.map((m) => k.monthly[m]), color: PALETTE.rose }],
    };
  }, [k]);

  return (
    <div ref={pageRef}>
      <section className="hero" ref={heroRef}>
        <div className="hero__bg" aria-hidden="true" />
        <div className="container hero__inner">
          <div className="hero__copy">
            <span className="eyebrow hero-reveal">
              <LiveDot /> Multi-domain intelligence
            </span>
            <h1 className="hero-reveal">
              Clear live intelligence across <span className="grad-cyber">cyber</span>,{' '}
              <span className="grad-space">space</span> &amp; <span className="grad-ocean">ocean</span>.
            </h1>
            <p className="lead hero-reveal">
              NEXORA turns complex government and scientific feeds into plain-English dashboards. Switch tabs above to
              explore each domain, see real geographic coverage, or open the live command centre.
            </p>
            <div className="hero__ctas hero-reveal">
              <Link to="/dashboard" className="btn btn--primary btn--lg">
                Launch Live Dashboard <ArrowRight size={18} />
              </Link>
              <Link to="/cyber" className="btn btn--ghost btn--lg">
                Explore Cyber, Space &amp; Ocean
              </Link>
            </div>
            <div className="hero__trust hero-reveal">
              <span>{SOURCE_LIST.length} live public APIs</span>
              <span>·</span>
              <span>2-min auto sync</span>
              <span>·</span>
              <span>Zero mock data</span>
            </div>
          </div>

          <div className="hero__visual hero-reveal">
            <div className="hero__photo-frame">
              <img src="/images/earth-orbit.jpg" alt="Earth photographed from orbit at night" className="hero__photo parallax-media" />
              <div className="hero__photo-tag">
                <LiveDot /> Global telemetry active
              </div>
            </div>
            <LiveFrame
              title="Live readings right now"
              explain="These four numbers are requested straight from NIST, CISA, CelesTrak, and NOAA as soon as the page opens. Click the magnify button to view them full-screen."
            >
              <div className="hero__live">
                <LiveStat
                  tone="cyber"
                  icon={ShieldAlert}
                  label={`New software flaws (${cves.data?.days ?? 7} days)`}
                  sub="NIST NVD feed"
                  value={formatNumber(cves.data?.total)}
                  loading={cves.loading}
                />
                <LiveStat
                  tone="amber"
                  icon={Flame}
                  label="Flaws used in real attacks"
                  sub={k ? `+${k.added30d} added last 30 days` : 'CISA KEV catalogue'}
                  value={formatNumber(k?.total)}
                  loading={kev.loading}
                />
                <LiveStat
                  tone="space"
                  icon={Satellite}
                  label="Space Station (ISS) position"
                  sub={issPos ? `${formatNumber(issPos.altitude, 0)} km high · ${formatNumber(issPos.velocity * 3600, 0)} km/h` : 'CelesTrak live'}
                  value={issPos ? `${issPos.lat.toFixed(1)}°, ${issPos.lon.toFixed(1)}°` : '—'}
                  loading={stations.loading}
                />
                <LiveStat
                  tone="ocean"
                  icon={Waves}
                  label="San Francisco water level"
                  sub={
                    marine.data?.current?.wave_height != null
                      ? `Offshore waves ${formatNumber(marine.data.current.wave_height, 1)} m`
                      : 'NOAA pier gauge'
                  }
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
          <div className="section__head reveal-child">
            <span className="eyebrow">Three intelligence divisions</span>
            <h2>Three real-world questions, answered live</h2>
            <p className="muted">
              Click any card for a plain-English visual walkthrough, or jump straight into its interactive dashboard.
            </p>
          </div>
          <div className="card-grid card-grid--3 reveal-stagger">
            <article className="feature-card feature-card--cyber">
              <div className="feature-card__media">
                <img src="/images/cyber-ops.jpg" alt="Security operations room with live global threat monitors" />
                <span className="feature-card__pill">
                  <LiveDot /> {k ? `${formatNumber(k.total)} active threats` : 'Live CISA feed'}
                </span>
              </div>
              <ShieldAlert size={26} />
              <h3>Cyber: what is being attacked</h3>
              <p>
                See newly discovered software flaws, which ones hackers already exploit today, and the 30-day attack
                probability for each bug.
              </p>
              <ul>
                <li>NIST NVD scores every new flaw from 0 to 10</li>
                <li>CISA KEV flags flaws confirmed in active attacks</li>
                <li>FIRST EPSS predicts 30-day attack likelihood</li>
              </ul>
              <div className="feature-card__links">
                <Link to="/cyber" className="link-inline">
                  Explore Cyber <ArrowRight size={14} />
                </Link>
                <Link to="/dashboard/cyber" className="btn btn--ghost btn--sm">
                  Dashboard
                </Link>
              </div>
            </article>

            <article className="feature-card feature-card--space">
              <div className="feature-card__media">
                <img src="/images/satellite.jpg" alt="Earth observation satellite in orbit with solar panels" />
                <span className="feature-card__pill">
                  <LiveDot /> {issPos ? `ISS · ${formatNumber(issPos.altitude, 0)} km` : 'Live CelesTrak'}
                </span>
              </div>
              <Satellite size={26} />
              <h3>Space: who is overhead now</h3>
              <p>
                Follow the Space Station or browse 13 satellite catalogues, check owner countries, and watch live paths
                move across Earth.
              </p>
              <ul>
                <li>CelesTrak supplies live orbit files &amp; owner registry</li>
                <li>Real-time ground track calculated in your browser</li>
                <li>Clear orbit zones: Low (LEO), Medium &amp; Geostationary</li>
              </ul>
              <div className="feature-card__links">
                <Link to="/space" className="link-inline">
                  Explore Space <ArrowRight size={14} />
                </Link>
                <Link to="/dashboard/space" className="btn btn--ghost btn--sm">
                  Dashboard
                </Link>
              </div>
            </article>

            <article className="feature-card feature-card--ocean">
              <div className="feature-card__media">
                <img src="/images/ocean-coast.jpg" alt="Coastal monitoring pier surrounded by ocean swells" />
                <span className="feature-card__pill">
                  <LiveDot /> {stationList.data ? `${formatNumber(stationList.data.length)} US gauges` : 'Live NOAA'}
                </span>
              </div>
              <Waves size={26} />
              <h3>Ocean: tides, surge &amp; waves</h3>
              <p>
                Pick any US coastline and pier gauge to compare real water height against the tide forecast and check
                offshore wave heights.
              </p>
              <ul>
                <li>NOAA measures live water height, wind &amp; water temp</li>
                <li>Instantly spot storm surge above normal tide</li>
                <li>Open-Meteo adds offshore wave &amp; swell forecasts</li>
              </ul>
              <div className="feature-card__links">
                <Link to="/ocean" className="link-inline">
                  Explore Ocean <ArrowRight size={14} />
                </Link>
                <Link to="/dashboard/ocean" className="btn btn--ghost btn--sm">
                  Dashboard
                </Link>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section__head reveal-child">
            <span className="eyebrow">
              <Globe2 size={14} /> Honest geographic coverage
            </span>
            <h2>Real geography straight from each feed</h2>
            <p className="muted">
              We never fabricate map pins. Every country or coast breakdown comes directly from what the public source
              publishes — vendor HQ, satellite owner, or coastal gauge region.
            </p>
          </div>
          <div className="coverage-block reveal-child">
            <div className="coverage-summary-card">
              <h3>Cyber · Vendor regions (last 12 months)</h3>
              <p className="muted small">Where companies behind actively exploited software are headquartered.</p>
              <ul className="coast-list">
                {vendorRegions.map(([name, count]) => (
                  <li key={name}>
                    <span>{name}</span>
                    <strong>{count}</strong>
                  </li>
                ))}
                {!vendorRegions.length && (
                  <li>
                    <span className="muted">Loading CISA catalogue…</span>
                  </li>
                )}
              </ul>
            </div>
            <div className="coverage-summary-card">
              <h3>Ocean · NOAA gauges by coast</h3>
              <p className="muted small">Active physical water-level stations ready to inspect.</p>
              <ul className="coast-list">
                {coasts.map((coast) => (
                  <li key={coast.id}>
                    <span>{coast.name}</span>
                    <strong>{coast.count}</strong>
                  </li>
                ))}
                {!coasts.length && (
                  <li>
                    <span className="muted">Loading NOAA station directory…</span>
                  </li>
                )}
              </ul>
            </div>
          </div>
          <div className="reveal-child" style={{ marginTop: '1.5rem' }}>
            <Link to="/coverage" className="btn btn--primary">
              Open interactive Coverage Theme View <ArrowRight size={16} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container snapshot reveal-child">
          <div className="snapshot__copy">
            <span className="eyebrow eyebrow--cyber">
              <LiveDot /> Cyber Snapshot
            </span>
            <h2>Flaws hackers are exploiting right now</h2>
            <p className="muted">
              Below are the newest entries added to the official US CISA Known Exploited Vulnerabilities list — real
              bugs seen in active attacks, streamed live as you view this page.
            </p>
            {kev.data && (
              <ul className="feed-list">
                {kev.data.catalog.vulnerabilities.slice(0, 5).map((v) => (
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
            <Link to="/cyber" className="link-inline">
              Explore full Cyber intelligence view <ArrowRight size={14} />
            </Link>
          </div>
          <LiveFrame
            title="Monthly real-world attacks added to CISA list"
            explain="Each point shows how many software flaws CISA confirmed as actively exploited during that month. A higher bar means more confirmed real-world threats entered the public watchlist."
          >
            <div className="snapshot__chart panel">
              {trend ? (
                <LineChart
                  labels={trend.labels}
                  datasets={trend.datasets}
                  height={280}
                  label="CISA KEV additions per month"
                />
              ) : (
                <div className="loader">{kev.error ? kev.error.message : 'Loading CISA KEV…'}</div>
              )}
            </div>
          </LiveFrame>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section__head reveal-child">
            <span className="eyebrow">Platform capabilities</span>
            <h2>Built for live executive demos &amp; daily operations</h2>
          </div>
          <div className="card-grid card-grid--3 reveal-stagger">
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
        <div className="container">
          <div className="section__head reveal-child">
            <span className="eyebrow">How it works</span>
            <h2>From public feed to clear decision in 4 steps</h2>
          </div>
          <ol className="steps reveal-stagger">
            <li>
              <Cpu size={20} />
              <h3>1. Fetch live</h3>
              <p>Your browser calls each official public API directly — no middleman server or stale cache.</p>
            </li>
            <li>
              <Gauge size={20} />
              <h3>2. Verify health</h3>
              <p>Every request is timed and logged inside the API Monitor so uptime is transparent.</p>
            </li>
            <li>
              <Orbit size={20} />
              <h3>3. Translate</h3>
              <p>Raw codes, orbits, and tide logs are turned into plain-English scores, charts, and maps.</p>
            </li>
            <li>
              <BellRing size={20} />
              <h3>4. Stay fresh</h3>
              <p>Auto-refresh updates every module every 2 minutes, or on demand with one click.</p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container reveal-child">
          <div className="section__head">
            <span className="eyebrow">Trusted data providers</span>
            <h2>{SOURCE_LIST.length} authoritative public feeds, zero API keys</h2>
          </div>
          <div className="source-strip">
            {SOURCE_LIST.map((s) => (
              <a
                key={s.id}
                href={s.docs}
                target="_blank"
                rel="noreferrer"
                className={`source-chip source-chip--${s.division}`}
              >
                {s.name}
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section cta reveal-child">
        <div className="container cta__inner">
          <h2>Ready to see all three domains live?</h2>
          <p>Open the NEXORA command dashboard to filter coasts, inspect software flaws, and track satellites in real time.</p>
          <div className="cta__actions">
            <Link to="/dashboard" className="btn btn--primary btn--lg">
              Enter Command Dashboard <ArrowRight size={18} />
            </Link>
            <Link to="/coverage" className="btn btn--ghost btn--lg">
              View Coverage Map
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
