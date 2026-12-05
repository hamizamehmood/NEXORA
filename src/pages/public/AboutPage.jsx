import { Link } from 'react-router-dom';
import { ArrowRight, Code2, Eye, Globe2, Lock, RefreshCw, Server } from 'lucide-react';

const PRINCIPLES = [
  { icon: Eye, title: 'Truth over polish', text: 'Every number comes from a live provider. When a feed fails, NEXORA shows the error instead of inventing data.' },
  { icon: Lock, title: 'Privacy by architecture', text: 'There is no backend to breach. No accounts, no tracking, no secrets in the bundle.' },
  { icon: RefreshCw, title: 'Always current', text: 'A shared refresh manager keeps every module in sync on a 30-minute cycle by default.' },
  { icon: Globe2, title: 'Open data first', text: 'Built on public-interest datasets published by NIST, CISA, FIRST, CelesTrak, NOAA and Open-Meteo.' },
];

export default function AboutPage() {
  return (
    <div className="page">
      <section className="page-hero">
        <div className="container">
          <span className="eyebrow">About NEXORA</span>
          <h1>Situational awareness for a connected planet</h1>
          <p className="lead">
            Threats, infrastructure and environment no longer live in separate silos. NEXORA Intelligence brings cyber,
            space and ocean signals together so analysts, students and decision makers can see how the world is moving
            in real time.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container card-grid card-grid--2">
          {PRINCIPLES.map((p) => (
            <article key={p.title} className="cap-card">
              <span className="cap-card__icon">
                <p.icon size={20} />
              </span>
              <h3>{p.title}</h3>
              <p>{p.text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section section--alt">
        <div className="container about-arch">
          <div>
            <span className="eyebrow">Architecture</span>
            <h2>100% frontend</h2>
            <p className="muted">
              NEXORA is a single-page React application built with Vite. Modular service files call each third-party API
              directly from the browser using the native Fetch API. React hooks manage state, caching and automatic
              refresh; Chart.js renders analytics and Lucide provides iconography.
            </p>
            <ul className="check-list">
              <li>React Router for public website and dashboard navigation</li>
              <li>Per-provider services with timeout, retry, rate-limit and cache handling</li>
              <li>Central refresh manager and API health monitor</li>
              <li>LocalStorage used only for theme, refresh and layout preferences</li>
            </ul>
          </div>
          <div className="arch-diagram" aria-label="Architecture diagram">
            <div className="arch-diagram__node arch-diagram__node--browser">
              <Code2 size={18} /> Your browser · React + Vite bundle
            </div>
            <div className="arch-diagram__arrows">Fetch API · HTTPS · CORS</div>
            <div className="arch-diagram__row">
              <span>NVD</span>
              <span>CISA KEV</span>
              <span>FIRST EPSS</span>
              <span>CelesTrak</span>
              <span>NOAA CO-OPS</span>
              <span>Open-Meteo</span>
            </div>
            <div className="arch-diagram__none">
              <Server size={16} /> No backend · no proxy · no database
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="callout">
            <strong>Disclaimer</strong>
            <p>
              NEXORA is an informational tool. Tide, wave and orbital values are not certified for navigation, and
              vulnerability data should be validated against vendor advisories before operational action.
            </p>
          </div>
          <Link to="/dashboard" className="btn btn--primary">
            Launch Dashboard <ArrowRight size={16} />
          </Link>
        </div>
      </section>
    </div>
  );
}
