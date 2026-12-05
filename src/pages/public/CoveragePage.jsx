import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe2, ShieldAlert, Satellite, Waves } from 'lucide-react';
import { BarChart, DoughnutChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import LiveFrame from '../../components/LiveFrame.jsx';
import LiveDot from '../../components/LiveDot.jsx';
import { useKev } from '../../modules/cyber/useCyberData.js';
import { useSatelliteGroup } from '../../modules/space/useSpaceData.js';
import { useStations } from '../../modules/ocean/useOceanData.js';
import { countByCoast } from '../../utils/geo.js';
import { formatNumber } from '../../utils/format.js';
import { useGsapHero, useGsapReveal, useGsapTabTransition } from '../../hooks/useGsapReveal.js';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';

const TABS = [
  { id: 'cyber', label: 'Cyber Coverage', short: 'Cyber', icon: ShieldAlert },
  { id: 'space', label: 'Space Coverage', short: 'Space', icon: Satellite },
  { id: 'ocean', label: 'Ocean Coverage', short: 'Ocean', icon: Waves },
];

const TAB_COPY = {
  cyber: {
    eyebrow: 'Cyber · Vendor HQ Geography',
    headline: 'Where actively exploited software vendors are based',
    lead: 'Public CVE records never list victim countries. Instead, NEXORA maps every CISA Known Exploited Vulnerability from the past 12 months to the headquarters country of the vendor that shipped the affected product.',
    howToRead: 'A large bar means many separate exploited products came from software vendors headquartered in that country (for example major US, European, or Asian enterprise vendors).',
    dashboard: '/dashboard/cyber',
    explore: '/cyber',
  },
  space: {
    eyebrow: 'Space · Official Owner Registry',
    headline: 'Which countries own the newest satellites in orbit',
    lead: 'CelesTrak SATCAT records the official country or international agency that registered every spacecraft. Here we break down everything launched in the last 30 days by owner.',
    howToRead: 'Shows real satellite ownership from the official registry — never guessed from launch pads or spacecraft names.',
    dashboard: '/dashboard/space',
    explore: '/space',
  },
  ocean: {
    eyebrow: 'Ocean · US Coastal Gauge Network',
    headline: 'Where NOAA measures live coastal water levels',
    lead: 'NOAA runs physical water-level gauges across the US Atlantic, Pacific, Gulf, Great Lakes, Alaska, Hawaii, and Caribbean coastlines. NEXORA groups all active gauges by coast.',
    howToRead: 'Use this map of coverage to see how many live sensors operate on each coastline before picking a harbour in the Ocean dashboard.',
    dashboard: '/dashboard/ocean',
    explore: '/ocean',
  },
};

export default function CoveragePage() {
  const [tab, setTab] = useState('cyber');
  const heroRef = useGsapHero();
  const sectionRef = useGsapReveal({ childSelector: '.reveal-child' });
  const contentAnimRef = useGsapTabTransition(tab);

  const kev = useKev();
  const launches = useSatelliteGroup('last-30-days');
  const stations = useStations();

  const coasts = useMemo(() => countByCoast(stations.data || []), [stations.data]);
  const regions = kev.data?.summary.regions || [];
  const countries = kev.data?.summary.countries || [];
  const owners = launches.data?.summary.countries || [];
  const ownerRegions = launches.data?.summary.regions || [];

  const statesTop = useMemo(() => {
    const map = new Map();
    for (const s of stations.data || []) {
      const k = s.state || 'Other';
      map.set(k, (map.get(k) || 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [stations.data]);

  useEffect(() => {
    const shell = document.querySelector('.public-shell');
    if (shell) shell.setAttribute('data-public-tone', tab);
  }, [tab]);

  const copy = TAB_COPY[tab];
  const brief = DIVISION_BRIEF[tab];

  const heroKpis = useMemo(() => {
    if (tab === 'cyber') {
      return [
        { label: 'Exploited (last 12 mo)', value: kev.data ? formatNumber(kev.data.summary.added365d) : '…', sub: 'CISA KEV additions' },
        { label: 'Top vendor country', value: countries[0] ? `${countries[0][0]} (${countries[0][1]})` : '…', sub: 'By vendor HQ' },
        { label: 'World regions', value: regions.length ? formatNumber(regions.length) : '…', sub: 'Represented in KEV' },
      ];
    }
    if (tab === 'space') {
      const sum = launches.data?.summary;
      return [
        { label: 'Launched (last 30 days)', value: sum ? formatNumber(sum.count) : '…', sub: 'CelesTrak catalogue' },
        { label: 'Owner countries', value: sum ? formatNumber(sum.ownerCount) : '…', sub: 'SATCAT registry' },
        { label: 'Top owner', value: owners[0] ? `${owners[0][0]} (${owners[0][1]})` : '…', sub: 'Most objects' },
      ];
    }
    return [
      { label: 'Active NOAA gauges', value: stations.data ? formatNumber(stations.data.length) : '…', sub: 'Real-time piers' },
      { label: 'Coastlines covered', value: coasts.length ? formatNumber(coasts.length) : '…', sub: 'US & territories' },
      { label: 'Largest coast group', value: coasts[0] ? `${coasts[0].name} (${coasts[0].count})` : '…', sub: 'Most sensors' },
    ];
  }, [tab, kev.data, countries, regions, launches.data, owners, stations.data, coasts]);

  return (
    <div className={`page coverage-themed coverage-themed--${tab}`} ref={sectionRef}>
      <section
        className="coverage-hero"
        ref={heroRef}
        style={{ '--coverage-photo': `url(${brief.image})` }}
      >
        <div className="container coverage-hero__inner">
          <span className={`eyebrow eyebrow--${tab} hero-reveal`}>
            <LiveDot /> <Globe2 size={14} /> Interactive Coverage Theme
          </span>
          <h1 className="hero-reveal">Geography straight from each live feed</h1>
          <p className="lead hero-reveal">
            Switch between Cyber, Space, and Ocean below — the page theme, photography, and live geographic charts adapt
            to show exactly what each provider publishes.
          </p>

          <div className="coverage-tabs hero-reveal" role="tablist" aria-label="Coverage by division">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                className={`coverage-tabs__btn coverage-tabs__btn--${t.id} ${tab === t.id ? 'active' : ''}`}
                onClick={() => setTab(t.id)}
              >
                <t.icon size={18} />
                {t.label}
              </button>
            ))}
          </div>

          <div className="coverage-kpi-bar hero-reveal">
            {heroKpis.map((item) => (
              <div key={item.label} className="coverage-kpi">
                <span>{item.label}</span>
                <strong>{item.value}</strong>
                <small>{item.sub}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container" ref={contentAnimRef}>
          <div className="coverage-story-banner">
            <div className="coverage-block__story">
              <span className={`eyebrow eyebrow--${tab}`}>{copy.eyebrow}</span>
              <h2>{copy.headline}</h2>
              <p className="muted">{copy.lead}</p>
              <p className="coverage-howto">
                <strong>How to read this:</strong> {copy.howToRead}
              </p>
              <div className="coverage-block__links">
                <Link to={copy.dashboard} className="btn btn--primary btn--sm">
                  Open live dashboard <ArrowRight size={14} />
                </Link>
                <Link to={copy.explore} className="btn btn--ghost btn--sm">
                  Plain-English tour <ArrowRight size={14} />
                </Link>
              </div>
            </div>
            <div className="coverage-story-photo">
              <img src={brief.image} alt={brief.imageAlt} />
              <span>{brief.photoCaption}</span>
            </div>
          </div>

          <div className="two-col-live" style={{ marginTop: '1.75rem' }}>
            {tab === 'cyber' && (
              <>
                <LiveFrame
                  title="Exploited products by vendor region"
                  explain="Groups CISA KEV additions over the last 12 months into continents based on vendor headquarters."
                >
                  {regions.length ? (
                    <DoughnutChart
                      labels={regions.map(([n]) => n)}
                      values={regions.map(([, n]) => n)}
                      height={290}
                      label="KEV by vendor region"
                    />
                  ) : (
                    <div className="loader">{kev.error ? kev.error.message : 'Loading CISA KEV…'}</div>
                  )}
                </LiveFrame>
                <LiveFrame
                  title="Top vendor HQ countries (last 12 months)"
                  explain="Shows the exact country count for software vendors whose flaws appeared in CISA’s active-attack catalogue."
                >
                  {countries.length ? (
                    <BarChart
                      horizontal
                      labels={countries.slice(0, 10).map(([n]) => n)}
                      datasets={[
                        {
                          label: 'Exploited flaws (12 mo)',
                          data: countries.slice(0, 10).map(([, n]) => n),
                          color: PALETTE.rose,
                        },
                      ]}
                      height={290}
                      label="Top vendor countries"
                    />
                  ) : (
                    <div className="loader">{kev.error ? kev.error.message : 'Loading country chart…'}</div>
                  )}
                </LiveFrame>
              </>
            )}

            {tab === 'space' && (
              <>
                <LiveFrame
                  title="Recent 30-day launches by owner country"
                  explain="Official SATCAT owner country or international operator for every object launched in the past 30 days."
                >
                  {owners.length ? (
                    <BarChart
                      horizontal
                      labels={owners.slice(0, 10).map(([n]) => n)}
                      datasets={[{ label: 'Objects launched', data: owners.slice(0, 10).map(([, n]) => n), color: PALETTE.violet }]}
                      height={300}
                      label="Recent launches by owner"
                    />
                  ) : (
                    <div className="loader">{launches.error ? launches.error.message : 'Loading CelesTrak…'}</div>
                  )}
                </LiveFrame>
                <LiveFrame
                  title="Recent launches by world region"
                  explain="Rolls individual owner countries into world regions so you can compare orbital activity at a glance."
                >
                  {ownerRegions.length ? (
                    <DoughnutChart
                      labels={ownerRegions.map(([n]) => n)}
                      values={ownerRegions.map(([, n]) => n)}
                      height={300}
                      label="Launches by region"
                    />
                  ) : (
                    <div className="loader">{launches.error ? launches.error.message : 'Loading region chart…'}</div>
                  )}
                </LiveFrame>
              </>
            )}

            {tab === 'ocean' && (
              <>
                <LiveFrame
                  title="NOAA water-level gauges by coast"
                  explain="All active coastal monitoring stations grouped into major US coastlines and island regions."
                >
                  {coasts.length ? (
                    <DoughnutChart
                      labels={coasts.map((c) => c.name)}
                      values={coasts.map((c) => c.count)}
                      height={300}
                      label="NOAA gauges by coast"
                    />
                  ) : (
                    <div className="loader">{stations.error ? stations.error.message : 'Loading NOAA directory…'}</div>
                  )}
                </LiveFrame>
                <LiveFrame
                  title="Top 10 states by active gauges"
                  explain="Shows which US states have the densest network of live NOAA water-level piers."
                >
                  {statesTop.length ? (
                    <BarChart
                      horizontal
                      labels={statesTop.map(([n]) => n)}
                      datasets={[{ label: 'Active gauges', data: statesTop.map(([, n]) => n), color: PALETTE.cyan }]}
                      height={300}
                      label="Gauges by state"
                    />
                  ) : (
                    <div className="loader">{stations.error ? stations.error.message : 'Loading state breakdown…'}</div>
                  )}
                </LiveFrame>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container">
          <div className="section__head reveal-child">
            <span className="eyebrow">Switch division theme</span>
            <h2>Three honest ways to read geographic data</h2>
            <p className="muted">Click any card below to switch the live theme and charts above.</p>
          </div>
          <div className="card-grid card-grid--3 reveal-stagger">
            <button
              type="button"
              onClick={() => setTab('cyber')}
              className={`feature-card feature-card--btn feature-card--cyber ${tab === 'cyber' ? 'feature-card--focus' : ''}`}
            >
              <ShieldAlert size={26} />
              <h3>Cyber = Vendor HQ</h3>
              <p>Attackers exploit software products. We map the vendor’s headquarters country, never guessing victim nations.</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('space')}
              className={`feature-card feature-card--btn feature-card--space ${tab === 'space' ? 'feature-card--focus' : ''}`}
            >
              <Satellite size={26} />
              <h3>Space = Owner Registry</h3>
              <p>CelesTrak SATCAT officially names the nation or agency that registered every orbiting spacecraft.</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('ocean')}
              className={`feature-card feature-card--btn feature-card--ocean ${tab === 'ocean' ? 'feature-card--focus' : ''}`}
            >
              <Waves size={26} />
              <h3>Ocean = Coastal Gauges</h3>
              <p>Real physical NOAA piers grouped by Atlantic, Pacific, Gulf, Great Lakes, Alaska, and island coasts.</p>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
