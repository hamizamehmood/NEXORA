import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Globe2, Satellite, ShieldAlert, Waves } from 'lucide-react';
import { BarChart, DoughnutChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { useKev } from '../../modules/cyber/useCyberData.js';
import { useSatelliteGroup } from '../../modules/space/useSpaceData.js';
import { useStations } from '../../modules/ocean/useOceanData.js';
import { countByCoast } from '../../utils/geo.js';
import { formatNumber } from '../../utils/format.js';

const NOTES = [
  {
    icon: ShieldAlert,
    tone: 'cyber',
    title: 'Cyber is vendor geography',
    text: 'A CVE record does not name the victim country. NEXORA places each CISA KEV entry in the headquarters country of the vendor that shipped the product.',
  },
  {
    icon: Satellite,
    tone: 'space',
    title: 'Space is the owner registry',
    text: 'CelesTrak SATCAT records the state or operator that owns each object. Recent launches below use that registry, not a guessed launch country.',
  },
  {
    icon: Waves,
    tone: 'ocean',
    title: 'Ocean is the US gauge network',
    text: 'NOAA publishes water-level stations for US coasts, the Great Lakes, Alaska, Hawaii and the Caribbean. NEXORA groups those stations by coast.',
  },
];

export default function CoveragePage() {
  const kev = useKev();
  const launches = useSatelliteGroup('last-30-days');
  const stations = useStations();
  const coasts = useMemo(() => countByCoast(stations.data || []), [stations.data]);
  const regions = kev.data?.summary.regions || [];
  const countries = kev.data?.summary.countries || [];
  const owners = launches.data?.summary.countries || [];

  return (
    <div className="page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Coverage</span>
          <h1>Country and region, from the feeds themselves</h1>
          <p className="lead">
            NEXORA does not invent a world map. Each division is broken out by the geography its public source actually
            publishes: vendor headquarters, satellite owner, and coastal gauge network.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container card-grid card-grid--3">
          {NOTES.map((note) => (
            <article key={note.title} className={`feature-card feature-card--${note.tone}`}>
              <note.icon size={26} />
              <h3>{note.title}</h3>
              <p>{note.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section--alt">
        <div className="container coverage-block">
          <div>
            <span className="eyebrow">Cyber · last 12 months</span>
            <h2>Known exploited products, by vendor region</h2>
            <p className="muted">
              {kev.data
                ? `${formatNumber(kev.data.summary.added365d)} KEV additions in the past year, placed by vendor headquarters.`
                : 'Loading the CISA catalogue…'}
            </p>
            <Link to="/dashboard/cyber" className="link-inline">
              Open the cyber dashboard <ArrowRight size={14} />
            </Link>
          </div>
          <div className="panel coverage-block__chart">
            {regions.length ? (
              <DoughnutChart labels={regions.map(([n]) => n)} values={regions.map(([, n]) => n)} height={280} label="KEV by region" />
            ) : (
              <div className="loader">{kev.error ? kev.error.message : 'Loading…'}</div>
            )}
          </div>
        </div>
        {countries.length > 0 && (
          <div className="container" style={{ marginTop: '1.5rem' }}>
            <div className="panel" style={{ padding: '1.25rem' }}>
              <BarChart
                horizontal
                labels={countries.map(([n]) => n)}
                datasets={[{ label: 'KEV additions', data: countries.map(([, n]) => n), color: PALETTE.rose }]}
                height={320}
                label="KEV by vendor country"
              />
            </div>
          </div>
        )}
      </section>

      <section className="section">
        <div className="container coverage-block">
          <div className="panel coverage-block__chart">
            {owners.length ? (
              <BarChart
                horizontal
                labels={owners.map(([n]) => n)}
                datasets={[{ label: 'Objects launched', data: owners.map(([, n]) => n), color: PALETTE.violet }]}
                height={300}
                label="Recent launches by owner"
              />
            ) : (
              <div className="loader">{launches.error ? launches.error.message : 'Loading CelesTrak…'}</div>
            )}
          </div>
          <div>
            <span className="eyebrow">Space · last 30 days</span>
            <h2>New objects, by owner country</h2>
            <p className="muted">
              {launches.data
                ? `${formatNumber(launches.data.summary.count)} objects in CelesTrak’s “last 30 days” group, across ${formatNumber(launches.data.summary.ownerCount)} owners.`
                : 'Loading the launch catalogue…'}
            </p>
            <Link to="/dashboard/space" className="link-inline">
              Open the space dashboard <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container coverage-block">
          <div>
            <span className="eyebrow">Ocean · NOAA network</span>
            <h2>Water-level gauges by coast</h2>
            <p className="muted">
              {stations.data
                ? `${formatNumber(stations.data.length)} active stations. Pick a coast in the ocean dashboard to load that region’s tide gauge.`
                : 'Loading the station directory…'}
            </p>
            <ul className="coast-list">
              {coasts.map((coast) => (
                <li key={coast.id}>
                  <span>{coast.name}</span>
                  <strong>{coast.count}</strong>
                </li>
              ))}
            </ul>
            <Link to="/dashboard/ocean" className="link-inline">
              Open the ocean dashboard <ArrowRight size={14} />
            </Link>
          </div>
          <div className="panel coverage-block__chart">
            {coasts.length ? (
              <DoughnutChart labels={coasts.map((c) => c.name)} values={coasts.map((c) => c.count)} height={300} label="Stations by coast" />
            ) : (
              <div className="loader">{stations.error ? stations.error.message : 'Loading…'}</div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
