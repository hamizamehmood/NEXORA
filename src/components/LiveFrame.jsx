import { useState } from 'react';
import { Maximize2 } from 'lucide-react';
import LiveDot from './LiveDot.jsx';
import DetailModal from './DetailModal.jsx';

/** Wraps a block of live website content with a live marker and a larger view. */
export default function LiveFrame({ title, explain, children }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="live-frame">
      <div className="live-frame__bar">
        <LiveDot />
        <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label={`Show a larger view of ${title}`} title="Larger view">
          <Maximize2 size={15} />
        </button>
      </div>
      {children}
      {open && (
        <DetailModal title={title} explain={explain} live onClose={() => setOpen(false)}>
          {children}
        </DetailModal>
      )}
    </div>
  );
}
