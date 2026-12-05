import { Link } from 'react-router-dom';
import { ArrowRight, Satellite, ShieldAlert, Waves } from 'lucide-react';
import { API_SOURCES } from '../../services/api/sources.js';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';
import { useGsapHero, useGsapReveal } from '../../hooks/useGsapReveal.js';

const DIVISIONS = [
  {
    id: 'cyber',
    icon: ShieldAlert,
    title: 'Cyber Intelligence Division',
    lead: DIVISION_BRIEF.cyber.question,
    image: DIVISION_BRIEF.cyber.image,
    imageAlt: DIVISION_BRIEF.cyber.imageAlt,
    sources: ['nvd', 'kev', 'epss'],
    capabilities: [
      'Rolling feed of newly reported software flaws with 0–10 danger scores',
      'Instant breakdown of Critical, High, Medium, and Low severity bugs',
      'CISA active-attack catalogue with ransomware tracking and patch deadlines',
      '30-day attack probability (EPSS) to prioritise what IT teams fix first',
      'Single-flaw inspector correlating official NIST, CISA, and FIRST data',
    ],
  },
  {
    id: 'space',
    icon: Satellite,
    title: 'Space Intelligence Division',
    lead: DIVISION_BRIEF.space.question,
    image: DIVISION_BRIEF.space.image,
    imageAlt: DIVISION_BRIEF.space.imageAlt,
    sources: ['celestrak'],
    capabilities: [
      '13 official CelesTrak catalogues — Space Stations, GPS, Weather, Starlink & recent launches',
      'Live sub-satellite world map with next-orbit ground track for any selected spacecraft',
      'Real-time latitude, longitude, altitude, and speed (km/h) calculated in your browser',
      'Official owner country & regional breakdown straight from SATCAT',
      'Clear orbit height zones (LEO, MEO, GEO) and launch-year growth profile',
    ],
  },
  {
    id: 'ocean',
    icon: Waves,
    title: 'Ocean Intelligence Division',
    lead: DIVISION_BRIEF.ocean.question,
    image: DIVISION_BRIEF.ocean.image,
    imageAlt: DIVISION_BRIEF.ocean.imageAlt,
    sources: ['noaaTides', 'noaaMeta', 'openMeteoMarine'],
    capabilities: [
      '300+ active NOAA water-level gauges grouped by US coastline for fast filtering',
      'Measured water height vs predicted astronomical tide — spot storm surge immediately',
      'Upcoming high and low tide schedule for the next 48 hours',
      'Live pier sensor readings: water temperature, air temperature, wind & pressure',
      'Offshore wave height, swell period, and 72-hour marine forecast from Open-Meteo',
    ],
  },
];

export default function DivisionsPage() {
  const heroRef = useGsapHero();
  const pageRef = useGsapReveal({ childSelector: '.reveal-child' });

  return (
    <div className="page" ref={pageRef}>
      <section className="page-hero" ref={heroRef}>
        <div className="container">
          <span className="eyebrow hero-reveal">Divisions</span>
          <h1 className="hero-reveal">Three live intelligence domains, explained simply</h1>
          <p className="lead hero-reveal">
            Each division runs on its own official public APIs, translates technical numbers into plain English, and
            syncs automatically every 2 minutes.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container division-detail-list">
          {DIVISIONS.map((d) => (
            <article key={d.id} className={`division-detail division-detail--${d.id} reveal-child`}>
              <div className="division-detail__banner">
                <img src={d.image} alt={d.imageAlt} />
              </div>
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
                  <h4>What you can see &amp; do</h4>
                  <ul className="check-list">
                    {d.capabilities.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h4>Live public data feeds</h4>
                  <ul className="source-list">
                    {d.sources.map((id) => (
                      <li key={id}>
                        <a href={API_SOURCES[id].docs} target="_blank" rel="noreferrer">
                          {API_SOURCES[id].name}
                        </a>
                        <small className="muted">{API_SOURCES[id].tellsYou || API_SOURCES[id].description}</small>
                      </li>
                    ))}
                  </ul>
                  <div className="division-detail__ctas">
                    <Link to={`/dashboard/${d.id}`} className="btn btn--primary btn--sm">
                      Open dashboard <ArrowRight size={14} />
                    </Link>
                    <Link to={`/${d.id}`} className="btn btn--ghost btn--sm">
                      Plain-English tour
                    </Link>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
