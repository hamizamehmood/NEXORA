import { Link } from 'react-router-dom';
import { ArrowRight, Satellite, ShieldAlert, Waves } from 'lucide-react';
import { API_SOURCES } from '../../services/api/sources.js';

const DIVISIONS = [
  {
    id: 'cyber',
    icon: ShieldAlert,
    title: 'Cyber Intelligence Division',
    lead: 'Know which vulnerabilities matter before attackers act on them.',
    sources: ['nvd', 'kev', 'epss'],
    capabilities: [
      'Rolling feed of CVEs published in a configurable window (1–30 days)',
      'CVSS severity distribution, attack vectors and top weaknesses (CWE)',
      'CISA KEV catalogue with monthly trend, vendor exposure and ransomware linkage',
      'FIRST EPSS exploit probability for the newest CVEs and KEV entries',
      'CVE inspector correlating NVD, KEV and a 30-day EPSS trend for any CVE',
    ],
  },
  {
    id: 'space',
    icon: Satellite,
    title: 'Space Intelligence Division',
    lead: 'Understand who is in orbit, where, and how the catalogue is evolving.',
    sources: ['celestrak'],
    capabilities: [
      'Thirteen CelesTrak catalogue groups from space stations to Starlink',
      'Live sub-satellite map with next-orbit ground track of the selected object',
      'In-browser propagation of position, altitude and velocity',
      'Orbit regime classification (LEO, MEO, GEO, HEO) and inclination histogram',
      'Launch-year profile and searchable orbital catalogue',
    ],
  },
  {
    id: 'ocean',
    icon: Waves,
    title: 'Ocean Intelligence Division',
    lead: 'Coastal awareness from tide gauges to offshore swell.',
    sources: ['noaaTides', 'noaaMeta', 'openMeteoMarine'],
    capabilities: [
      'Directory of 300+ NOAA water level stations with instant search',
      'Observed water level against harmonic tide prediction, with surge residual',
      'Upcoming high and low tides for the next 48 hours',
      'Water and air temperature, wind and barometric pressure from station sensors',
      'Wave height, swell, period and sea surface temperature forecasts',
    ],
  },
];

export default function DivisionsPage() {
  return (
    <div className="page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">Divisions</span>
          <h1>Three domains of intelligence</h1>
          <p className="lead">
            NEXORA is organised into three specialised divisions. Each runs as an independent dashboard module with its
            own data services, analytics and visualisations, all synchronised by a shared refresh cycle.
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container division-detail-list">
          {DIVISIONS.map((d) => (
            <article key={d.id} className={`division-detail division-detail--${d.id}`}>
              <div className="division-detail__head">
                <span className="division-detail__icon">
                  <d.icon size={28} />
                </span>
                <div>
                  <h2>{d.title}</h2>
                  <p className="muted">{d.lead}</p>
                </div>
              </div>
              <div className="division-detail__body">
                <div>
                  <h4>Capabilities</h4>
                  <ul className="check-list">
                    {d.capabilities.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Live data sources</h4>
                  <ul className="source-list">
                    {d.sources.map((id) => (
                      <li key={id}>
                        <a href={API_SOURCES[id].docs} target="_blank" rel="noreferrer">
                          {API_SOURCES[id].name}
                        </a>
                        <small className="muted">{API_SOURCES[id].description}</small>
                      </li>
                    ))}
                  </ul>
                  <Link to={`/dashboard/${d.id}`} className="btn btn--primary btn--sm">
                    Open module <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
