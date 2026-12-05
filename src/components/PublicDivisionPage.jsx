import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import LiveFrame from './LiveFrame.jsx';
import LiveDot from './LiveDot.jsx';
import { useGsapHero, useGsapReveal } from '../hooks/useGsapReveal.js';

/**
 * Shared layout for /cyber, /space, and /ocean public showcase tabs.
 */
export default function PublicDivisionPage({
  brief,
  heroStats,
  liveTitle,
  liveExplain,
  liveControls,
  liveBlock,
  secondarySection,
  metricCards,
  extra,
}) {
  const heroRef = useGsapHero();
  const sectionRef = useGsapReveal({ childSelector: '.reveal-child' });

  return (
    <div className={`public-division public-division--${brief.tone}`} ref={sectionRef}>
      <section className="public-division__hero" ref={heroRef}>
        <div className="container public-division__hero-grid">
          <div className="public-division__hero-copy">
            <span className={`eyebrow eyebrow--${brief.tone} hero-reveal`}>
              <LiveDot /> {brief.badge} · Public Telemetry
            </span>
            <h1 className="hero-reveal">{brief.title}</h1>
            <p className="public-division__question hero-reveal">{brief.question}</p>
            <p className="lead hero-reveal">{brief.summary}</p>
            <div className="public-division__ctas hero-reveal">
              <Link to={brief.dashboardPath} className="btn btn--primary btn--lg">
                Open Live Dashboard <ArrowRight size={18} />
              </Link>
              <Link to="/coverage" className="btn btn--ghost btn--lg">
                See Geographic Coverage
              </Link>
            </div>
          </div>

          <div className="public-division__photo-wrap hero-reveal">
            <div className="public-division__photo">
              <img src={brief.image} alt={brief.imageAlt} className="parallax-media" />
              <div className="public-division__photo-overlay">
                <span className="public-division__photo-badge">
                  <LiveDot /> Real-time feed
                </span>
                <p>{brief.photoCaption || brief.imageAlt}</p>
              </div>
            </div>
            {heroStats?.length > 0 && (
              <div className="public-division__hero-stats">
                {heroStats.map((stat) => (
                  <div key={stat.label} className="hero-mini-stat">
                    <span>{stat.label}</span>
                    <strong>{stat.loading ? <span className="shimmer" /> : stat.value}</strong>
                    {stat.sub && <small>{stat.sub}</small>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section__head reveal-child">
            <span className={`eyebrow eyebrow--${brief.tone}`}>
              <Sparkles size={14} /> How it works in plain English
            </span>
            <h2>From raw public feed to clear decision</h2>
            <p className="muted">{brief.whyItMatters}</p>
          </div>
          <div className="feed-story-grid reveal-stagger">
            {brief.feeds.map((feed) => (
              <article key={feed.name} className="feed-story-card">
                <span className="feed-story-card__step">{feed.step}</span>
                <h3>{feed.name}</h3>
                <p>
                  <strong>What it shows:</strong> {feed.shows}
                </p>
                <p>
                  <strong>Why it matters:</strong> {feed.action}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--alt">
        <div className="container reveal-child">
          <div className="section__head section__head--row">
            <div>
              <span className={`eyebrow eyebrow--${brief.tone}`}>
                <LiveDot /> Real-time data stream
              </span>
              <h2>Live snapshot from the official API</h2>
              <p className="muted">
                Every row and chart below is pulled straight from the public provider when you open this page. Click the
                magnify icon to expand any box for presentations.
              </p>
            </div>
            {liveControls && <div className="section__controls">{liveControls}</div>}
          </div>
          <LiveFrame title={liveTitle} explain={liveExplain}>
            {liveBlock}
          </LiveFrame>
        </div>
      </section>

      {secondarySection && (
        <section className="section">
          <div className="container reveal-child">{secondarySection}</div>
        </section>
      )}

      {metricCards?.length > 0 && (
        <section className="section section--alt">
          <div className="container">
            <div className="section__head reveal-child">
              <span className={`eyebrow eyebrow--${brief.tone}`}>
                <BookOpen size={14} /> Easy-to-read guide
              </span>
              <h2>What the numbers mean</h2>
              <p className="muted">No security, aerospace, or oceanography degree needed — here is how to read every metric.</p>
            </div>
            <div className="metric-cards reveal-stagger">{metricCards}</div>
          </div>
        </section>
      )}

      {extra}

      <section className="section cta reveal-child">
        <div className="container cta__inner">
          <h2>Ready for full filters, charts & deep inspection?</h2>
          <p>
            Launch the interactive {brief.badge.toLowerCase()} dashboard to search full tables, compare regions, and
            magnify any live chart during your demo.
          </p>
          <div className="cta__actions">
            <Link to={brief.dashboardPath} className="btn btn--primary btn--lg">
              Open {brief.badge} Dashboard <ArrowRight size={18} />
            </Link>
            <Link to="/dashboard" className="btn btn--ghost btn--lg">
              All-in-One Overview
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
