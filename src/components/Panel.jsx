import { useState } from 'react';
import { ExternalLink, Maximize2, RotateCw } from 'lucide-react';
import { ErrorNotice, Loader } from './Feedback.jsx';
import LiveDot from './LiveDot.jsx';
import DetailModal from './DetailModal.jsx';
import { API_SOURCES } from '../services/api/sources.js';
import { timeAgo } from '../utils/format.js';

function renderBody(children, data) {
  return typeof children === 'function' ? children(data) : children;
}

/**
 * Dashboard card. A red dot means the card is filled from a live API.
 * The magnify button opens the same card larger, with a plain-language note.
 */
export default function Panel({
  title,
  subtitle,
  explain,
  icon: Icon,
  actions,
  resource,
  sources = [],
  live,
  className = '',
  span,
  children,
  bodyClassName = '',
}) {
  const [open, setOpen] = useState(false);
  const hasData = resource ? resource.data != null : true;
  const isLive = live ?? sources.length > 0;
  const sourceNotes = sources.map((id) => API_SOURCES[id]?.tellsYou).filter(Boolean);
  const explainText = explain || sourceNotes.join(' ');

  const canDuplicate = typeof children === 'function';
  const inline = !hasData || (open && !canDuplicate) ? null : renderBody(children, resource?.data);

  return (
    <section className={`panel ${span ? `panel--span-${span}` : ''} ${className}`}>
      {(title || actions) && (
        <header className="panel__header">
          <div className="panel__title">
            {Icon && (
              <span className="panel__icon">
                <Icon size={16} />
              </span>
            )}
            <div>
              <h3>
                {title}
                {isLive && <LiveDot />}
              </h3>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="panel__actions">
            {resource?.refreshing && <RotateCw size={14} className="spin muted" aria-label="Refreshing" />}
            {actions}
            {title && (
              <button
                type="button"
                className="icon-btn"
                onClick={() => setOpen(true)}
                aria-label={`Show a larger view of ${title}`}
                title="Larger view and explanation"
              >
                <Maximize2 size={15} />
              </button>
            )}
          </div>
        </header>
      )}
      {explainText && <p className="panel__explain">{explainText}</p>}
      <div className={`panel__body ${bodyClassName}`}>
        {resource?.loading && !hasData && <Loader />}
        {resource?.error && !hasData && <ErrorNotice error={resource.error} onRetry={resource.reload} />}
        {resource?.error && hasData && (
          <ErrorNotice compact error={{ message: `Showing the last successful reading. ${resource.error.message}` }} />
        )}
        {inline}
      </div>
      {(sources.length > 0 || resource?.updatedAt) && (
        <footer className="panel__footer">
          <span className="panel__sources">
            {sources.map((id) => {
              const source = API_SOURCES[id];
              return source ? (
                <a key={id} href={source.docs} target="_blank" rel="noreferrer">
                  {source.name} <ExternalLink size={11} />
                </a>
              ) : null;
            })}
          </span>
          {resource?.updatedAt && <span className="muted">Updated {timeAgo(resource.updatedAt)}</span>}
        </footer>
      )}
      {open && (
        <DetailModal title={title} explain={explainText} live={isLive} onClose={() => setOpen(false)}>
          {hasData ? renderBody(children, resource?.data) : null}
        </DetailModal>
      )}
    </section>
  );
}
