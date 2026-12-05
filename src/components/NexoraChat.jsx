import { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Check,
  Download,
  ExternalLink,
  FileSpreadsheet,
  KeyRound,
  RotateCcw,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import {
  BEST_OPENROUTER_MODELS,
  fetchOpenRouterBestModels,
  getSavedApiKey,
  getSavedModel,
  saveApiKey,
  saveModel,
} from '../services/openRouter.js';
import { askNexoraAssistant } from '../services/nexoraAssistant.js';
import { generateIntelligenceExcel } from '../services/excelExport.js';
import { usePreferences } from '../hooks/usePreferences.jsx';
import { formatNumber } from '../utils/format.js';

const QUICK_PROMPTS = [
  { label: "Today's Cyber Excel", prompt: "Give me today's latest Cyber data in Excel with full details" },
  { label: 'Last 7d All Data (.xlsx)', prompt: 'Export last 7 days data for Cyber, Space and Ocean in Excel sheet' },
  { label: 'Live Space & ISS (.xlsx)', prompt: 'Download latest Space satellites and live ISS data in Excel' },
  { label: 'Ocean Tides & Waves (.xlsx)', prompt: 'Give me latest Ocean water levels, tides and waves in Excel' },
  { label: 'Explain Cyber metrics', prompt: 'Explain NEXORA Cyber metrics (CVE, CVSS, KEV, EPSS) in simple words' },
  { label: 'What is NEXORA?', prompt: 'What is the purpose of NEXORA and what live data does it track?' },
];

const WELCOME_MSG = {
  id: 'welcome',
  role: 'assistant',
  modelUsed: 'NEXORA AI',
  timestamp: new Date().toISOString(),
  content:
    'Hello! I am **NEXORA AI** — your live intelligence assistant for **Cyber**, **Space**, and **Ocean**.\n\n• Ask anything about live threats, satellites, coastal tides, or how NEXORA works.\n• Ask for **today’s latest data** or any **time duration** (e.g. `Last 7 days Cyber Excel` or `Today all domains sheet`) and I will generate a detailed **Excel (.xlsx)** file right away.',
};

/** Lightweight safe formatter for **bold**, `code`, and bullet lines. */
function FormattedMessage({ text }) {
  const lines = String(text || '').split('\n');
  return (
    <div className="chat-msg__text">
      {lines.map((line, i) => {
        if (!line.trim()) return <div key={i} className="chat-msg__spacer" />;
        const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
        return (
          <p key={i}>
            {parts.map((part, idx) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={idx}>{part.slice(2, -2)}</strong>;
              }
              if (part.startsWith('`') && part.endsWith('`')) {
                return (
                  <code key={idx} className="mono">
                    {part.slice(1, -1)}
                  </code>
                );
              }
              if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
                return <em key={idx}>{part.slice(1, -1)}</em>;
              }
              return <span key={idx}>{part}</span>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function NexoraChat({
  mode = 'embedded',
  selectedModelProp,
  onModelChangeProp,
  onClose,
  showExcelBuilder = false,
}) {
  const { preferences } = usePreferences();
  const [models, setModels] = useState(BEST_OPENROUTER_MODELS);
  const [internalModel, setInternalModel] = useState(() => getSavedModel());
  const selectedModel = selectedModelProp ?? internalModel;

  const [apiKey, setApiKey] = useState(() => getSavedApiKey());
  const [keyInput, setKeyInput] = useState(() => getSavedApiKey());
  const [keyOpen, setKeyOpen] = useState(false);
  const [keySavedToast, setKeySavedToast] = useState(false);

  const [messages, setMessages] = useState([WELCOME_MSG]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  // Quick Excel Builder state (used in dashboard embedded view)
  const [excelDomain, setExcelDomain] = useState('all');
  const [excelDays, setExcelDays] = useState(7);
  const [exporting, setExporting] = useState(false);

  const scrollRef = useRef(null);

  useEffect(() => {
    fetchOpenRouterBestModels().then(setModels);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy]);

  const handleModelChange = (nextId) => {
    saveModel(nextId);
    setInternalModel(nextId);
    onModelChangeProp?.(nextId);
  };

  const handleSaveKey = (e) => {
    e.preventDefault();
    const cleaned = keyInput.trim();
    saveApiKey(cleaned);
    setApiKey(cleaned);
    setKeySavedToast(true);
    setTimeout(() => setKeySavedToast(false), 2000);
    if (cleaned) setKeyOpen(false);
  };

  const handleClearKey = () => {
    saveApiKey('');
    setApiKey('');
    setKeyInput('');
  };

  const sendPrompt = async (rawText) => {
    const text = (rawText ?? input).trim();
    if (!text || busy) return;

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);

    try {
      const history = messages
        .filter((m) => m.id !== 'welcome')
        .map((m) => ({ role: m.role, content: m.content }));

      const res = await askNexoraAssistant({
        text,
        history,
        model: selectedModel,
        apiKey,
        stationId: preferences.oceanStationId,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.content,
          modelUsed: res.modelUsed,
          viaOpenRouter: res.viaOpenRouter,
          excelReport: res.excelReport,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: `Could not complete that request: ${err.message}. Please try again.`,
          modelUsed: 'System',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  const runQuickExcel = async () => {
    if (exporting || busy) return;
    setExporting(true);
    const domains = excelDomain === 'all' ? ['cyber', 'space', 'ocean'] : [excelDomain];
    const durationLabel =
      excelDays === 1 ? 'Today (Last 24 Hours)' : `Last ${excelDays} Days`;

    try {
      const report = await generateIntelligenceExcel({
        domains,
        days: excelDays,
        durationLabel,
        stationId: preferences.oceanStationId,
        autoDownload: true,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `x-${Date.now()}`,
          role: 'assistant',
          modelUsed: 'NEXORA Excel Engine',
          content: `Generated live **${domains.map((d) => d[0].toUpperCase() + d.slice(1)).join(' + ')}** Excel report for **${durationLabel}**.\n\n${report.highlights.map((h) => `• ${h}`).join('\n')}`,
          excelReport: report,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `xe-${Date.now()}`,
          role: 'assistant',
          modelUsed: 'NEXORA Excel Engine',
          content: `Excel export failed: ${err.message}`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setExporting(false);
    }
  };

  const activeModelObj = models.find((m) => m.id === selectedModel) || models[0];

  return (
    <div className={`nexora-chat nexora-chat--${mode}`}>
      <header className="nexora-chat__header">
        <div className="nexora-chat__brand">
          <span className="nexora-chat__avatar">
            <Bot size={18} />
          </span>
          <div>
            <h3>
              NEXORA AI Assistant
              <span className={`nexora-chat__status ${apiKey ? 'is-live' : ''}`}>
                {apiKey ? 'AI Connected' : 'Live Built-in Mode'}
              </span>
            </h3>
            <p>Cyber · Space · Ocean · Live Excel (.xlsx) Export</p>
          </div>
        </div>

        <div className="nexora-chat__tools">
          <button
            type="button"
            className={`icon-btn ${keyOpen || apiKey ? 'nexora-chat__key-active' : ''}`}
            onClick={() => setKeyOpen((v) => !v)}
            title="Configure AI API Key"
            aria-label="Configure AI API Key"
          >
            <KeyRound size={15} />
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setMessages([WELCOME_MSG])}
            title="Reset conversation"
            aria-label="Reset conversation"
          >
            <RotateCcw size={15} />
          </button>
          {onClose && (
            <button type="button" className="icon-btn" onClick={onClose} aria-label="Close chat">
              <X size={16} />
            </button>
          )}
        </div>
      </header>

      {/* Model bar — 8 best AI models */}
      <div className="nexora-chat__modelbar">
        <label className="nexora-chat__model-select">
          <Sparkles size={13} />
          <span>AI Model (8 Best):</span>
          <select value={selectedModel} onChange={(e) => handleModelChange(e.target.value)} aria-label="AI Model">
            {models.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} · {m.provider} ({m.tier})
              </option>
            ))}
          </select>
        </label>
        {activeModelObj?.contextLength && (
          <span className="nexora-chat__ctx mono">
            {Math.round(activeModelObj.contextLength / 1000)}k ctx
          </span>
        )}
      </div>

      {/* Collapsible AI API key drawer */}
      {keyOpen && (
        <form className="nexora-chat__keydrawer" onSubmit={handleSaveKey}>
          <div className="nexora-chat__keyhead">
            <strong>AI API Key</strong>
            <a href="https://openrouter.ai/keys" target="_blank" rel="noreferrer" className="link-inline" style={{ marginTop: 0 }}>
              Get API key <ExternalLink size={11} />
            </a>
          </div>
          <p className="muted small">
            Paste your API key to unlock full reasoning across all 8 AI models (stored only in your browser). Without a
            key, NEXORA’s live built-in engine &amp; Excel exports still work.
          </p>
          <div className="nexora-chat__keyrow">
            <input
              type="password"
              className="input mono"
              value={keyInput}
              onChange={(e) => setKeyInput(e.target.value)}
              placeholder="Paste API key…"
              aria-label="AI API Key"
            />
            <button type="submit" className="btn btn--primary btn--sm">
              {keySavedToast ? (
                <>
                  <Check size={13} /> Saved
                </>
              ) : (
                'Save Key'
              )}
            </button>
            {apiKey && (
              <button type="button" className="btn btn--ghost btn--sm" onClick={handleClearKey}>
                Clear
              </button>
            )}
          </div>
        </form>
      )}

      {/* Optional 1-click Excel generator strip inside dashboard */}
      {showExcelBuilder && (
        <div className="nexora-chat__excelbar">
          <FileSpreadsheet size={15} />
          <span className="nexora-chat__excelbar-label">Instant Excel:</span>
          <select value={excelDomain} onChange={(e) => setExcelDomain(e.target.value)} aria-label="Excel domain">
            <option value="all">All 3 Domains</option>
            <option value="cyber">Cyber Only</option>
            <option value="space">Space Only</option>
            <option value="ocean">Ocean Only</option>
          </select>
          <select value={excelDays} onChange={(e) => setExcelDays(Number(e.target.value))} aria-label="Excel time window">
            <option value={1}>Today (24h)</option>
            <option value={3}>Last 3 Days</option>
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
          <button type="button" className="btn btn--primary btn--sm" onClick={runQuickExcel} disabled={exporting || busy}>
            <Download size={13} /> {exporting ? 'Building…' : 'Export .xlsx'}
          </button>
        </div>
      )}

      {/* Message stream */}
      <div className="nexora-chat__messages" ref={scrollRef}>
        {messages.map((msg) => (
          <div key={msg.id} className={`chat-msg chat-msg--${msg.role}`}>
            <div className="chat-msg__bubble">
              {msg.role === 'assistant' && (
                <div className="chat-msg__meta">
                  <span>{msg.modelUsed || 'NEXORA AI'}</span>
                  {msg.viaOpenRouter && <span className="chat-msg__badge">AI Live</span>}
                </div>
              )}
              <FormattedMessage text={msg.content} />
              {msg.excelReport && (
                <div className="excel-card">
                  <div className="excel-card__top">
                    <span className="excel-card__icon">
                      <FileSpreadsheet size={18} />
                    </span>
                    <div className="excel-card__info">
                      <strong>{msg.excelReport.filename}</strong>
                      <span>
                        {msg.excelReport.durationLabel} · {formatNumber(msg.excelReport.totalRows)} rows ·{' '}
                        {msg.excelReport.sheets.length} sheets
                      </span>
                    </div>
                  </div>
                  <div className="excel-card__sheets">
                    {msg.excelReport.sheets.map((sh) => (
                      <span key={sh.name} className="excel-card__chip">
                        {sh.name} ({sh.rows})
                      </span>
                    ))}
                  </div>
                  <a
                    href={msg.excelReport.downloadUrl}
                    download={msg.excelReport.filename}
                    className="btn btn--primary btn--sm excel-card__btn"
                  >
                    <Download size={14} /> Download Excel (.xlsx)
                  </a>
                </div>
              )}
            </div>
          </div>
        ))}

        {busy && (
          <div className="chat-msg chat-msg--assistant">
            <div className="chat-msg__bubble chat-msg__typing">
              <span />
              <span />
              <span />
              <small>Fetching live data &amp; drafting response…</small>
            </div>
          </div>
        )}
      </div>

      {/* Quick prompt suggestions */}
      <div className="nexora-chat__chips">
        {QUICK_PROMPTS.slice(0, mode === 'widget' ? 4 : 6).map((chip) => (
          <button
            key={chip.label}
            type="button"
            className="nexora-chat__chip"
            onClick={() => sendPrompt(chip.prompt)}
            disabled={busy}
          >
            {chip.label}
          </button>
        ))}
      </div>

      {/* Input form */}
      <form
        className="nexora-chat__composer"
        onSubmit={(e) => {
          e.preventDefault();
          sendPrompt();
        }}
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about Cyber, Space, Ocean — or request an Excel sheet…"
          aria-label="Message NEXORA AI"
          disabled={busy}
        />
        <button type="submit" className="btn btn--primary btn--sm" disabled={busy || !input.trim()} aria-label="Send message">
          <Send size={15} />
        </button>
      </form>
    </div>
  );
}
