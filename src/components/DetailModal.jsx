import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import LiveDot from './LiveDot.jsx';

export default function DetailModal({ title, explain, live = false, onClose, children }) {
  useEffect(() => {
    const onKey = (event) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  return createPortal(
    <div className="detail-modal" role="presentation" onMouseDown={onClose}>
      <div
        className="detail-modal__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="detail-modal__header">
          <div>
            {live && <LiveDot />}
            <h2 id="detail-title">{title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close details">
            <X size={18} />
          </button>
        </header>
        {explain && <p className="detail-modal__explain">{explain}</p>}
        <div className="detail-modal__body">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
