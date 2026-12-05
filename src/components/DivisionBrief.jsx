import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import LiveDot from './LiveDot.jsx';

export default function DivisionBrief({ brief, showTourLink = false }) {
  return (
    <section className={`division-brief division-brief--${brief.tone}`}>
      <div className="division-brief__top">
        <div className="division-brief__copy">
          <div className="division-brief__eyebrow">
            <LiveDot />
            <span>{brief.badge} · Plain-English Guide</span>
          </div>
          <h2>{brief.title}</h2>
          <p className="division-brief__question">{brief.question}</p>
          <p className="division-brief__summary">{brief.summary}</p>
          {brief.whyItMatters && (
            <p className="division-brief__callout">
              <strong>Why it matters:</strong> {brief.whyItMatters}
            </p>
          )}
          <div className="division-brief__actions">
            {showTourLink ? (
              <Link to={brief.dashboardPath} className="btn btn--primary btn--sm">
                Open full dashboard <ArrowRight size={14} />
              </Link>
            ) : (
              <Link to={brief.publicPath} className="btn btn--ghost btn--sm">
                View client overview page <ArrowRight size={14} />
              </Link>
            )}
          </div>
        </div>

        <div className="division-brief__feeds">
          <h3>How the live feeds work together</h3>
          <ul>
            {brief.feeds.map((feed) => (
              <li key={feed.name}>
                <div className="division-brief__feed-head">
                  <span className="division-brief__step">{feed.step}</span>
                  <strong>{feed.name}</strong>
                </div>
                <span>{feed.shows}</span>
                <em>{feed.action}</em>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {brief.glossary?.length > 0 && (
        <div className="division-brief__glossary">
          <div className="division-brief__glossary-label">
            <BookOpen size={14} />
            <span>Quick key to terms on this page</span>
          </div>
          <div className="glossary-grid">
            {brief.glossary.map((item) => (
              <div key={item.term} className="glossary-chip">
                <strong>{item.term}</strong>
                <span>{item.meaning}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
