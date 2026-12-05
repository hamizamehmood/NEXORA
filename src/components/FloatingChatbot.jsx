import { useState } from 'react';
import { Bot, Sparkles, X } from 'lucide-react';
import NexoraChat from './NexoraChat.jsx';

export default function FloatingChatbot() {
  const [open, setOpen] = useState(false);

  return (
    <div className={`floating-bot ${open ? 'floating-bot--open' : ''}`}>
      {open && (
        <div className="floating-bot__panel" role="dialog" aria-label="NEXORA AI Chatbot">
          <NexoraChat mode="widget" onClose={() => setOpen(false)} />
        </div>
      )}

      <button
        type="button"
        className="floating-bot__launcher"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Close NEXORA AI assistant' : 'Open NEXORA AI assistant'}
        aria-expanded={open}
      >
        {open ? (
          <X size={22} />
        ) : (
          <>
            <span className="floating-bot__pulse" aria-hidden="true" />
            <Bot size={22} />
            <span className="floating-bot__label">
              <Sparkles size={12} /> Ask NEXORA AI
            </span>
          </>
        )}
      </button>
    </div>
  );
}
