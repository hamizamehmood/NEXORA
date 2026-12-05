import { ExternalLink, RotateCw } from 'lucide-react';
import { ErrorNotice, Loader } from './Feedback.jsx';
import { API_SOURCES } from '../services/api/sources.js';
import { timeAgo } from '../utils/format.js';

/**
 * Dashboard card. When given a `resource` from useApiResource it renders the
 * loading and error states itself and only calls `children` once data exists.
 */
export default function Panel({
  title,
  subtitle,
  icon: Icon,
  actions,
  resource,
  sources = [],
  className = '',
  span,
  children,
  bodyClassName = '',
}) {
  const hasData = resource ? resource.data != null : true;
  const content = typeof children === 'function' ? (hasData ? children(resource?.data) : null) : children;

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
              <h3>{title}</h3>
              {subtitle && <p>{subtitle}</p>}
            </div>
          </div>
          <div className="panel__actions">
            {resource?.refreshing && <RotateCw size={14} className="spin muted" aria-label="Refreshing" />}
            {actions}
          </div>
        </header>
      )}
      <div className={`panel__body ${bodyClassName}`}>
        {resource?.loading && !hasData && <Loader />}
        {resource?.error && !hasData && <ErrorNotice error={resource.error} onRetry={resource.reload} />}
        {resource?.error && hasData && (
          <ErrorNotice compact error={{ message: `Showing last good data. ${resource.error.message}` }} />
        )}
        {content}
      </div>
      {(sources.length > 0 || resource?.updatedAt) && (
        <footer className="panel__footer">
          <span className="panel__sources">
            {sources.map((id) => {
              const s = API_SOURCES[id];
              return s ? (
                <a key={id} href={s.docs} target="_blank" rel="noreferrer">
                  {s.name} <ExternalLink size={11} />
                </a>
              ) : null;
            })}
          </span>
          {resource?.updatedAt && <span className="muted">Updated {timeAgo(resource.updatedAt)}</span>}
        </footer>
      )}
    </section>
  );
}
