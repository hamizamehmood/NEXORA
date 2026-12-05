import { useEffect, useState } from 'react';
import { CheckCircle2, Database, FileSpreadsheet, Satellite, ShieldAlert, Sparkles, Waves } from 'lucide-react';
import NexoraChat from '../../components/NexoraChat.jsx';
import LiveDot from '../../components/LiveDot.jsx';
import {
  BEST_OPENROUTER_MODELS,
  fetchOpenRouterBestModels,
  getSavedModel,
  saveModel,
} from '../../services/openRouter.js';
import { getLiveIntelligenceSnapshot } from '../../services/nexoraAssistant.js';
import { formatNumber } from '../../utils/format.js';

export default function AssistantPage() {
  const [models, setModels] = useState(BEST_OPENROUTER_MODELS);
  const [selectedModel, setSelectedModel] = useState(() => getSavedModel());
  const [snapshot, setSnapshot] = useState(null);

  useEffect(() => {
    fetchOpenRouterBestModels().then(setModels);
    getLiveIntelligenceSnapshot().then(setSnapshot).catch(() => {});
  }, []);

  const chooseModel = (id) => {
    saveModel(id);
    setSelectedModel(id);
  };

  return (
    <div className="module module--assistant">
      <div className="assistant-layout">
        <div className="assistant-layout__main">
          <NexoraChat
            mode="embedded"
            selectedModelProp={selectedModel}
            onModelChangeProp={chooseModel}
            showExcelBuilder
          />
        </div>

        <aside className="assistant-layout__side">
          <section className="panel assistant-card">
            <header className="assistant-card__head">
              <Database size={16} />
              <div>
                <h3>
                  Live Context Injected <LiveDot />
                </h3>
                <p>Real-time readings NEXORA AI sees right now</p>
              </div>
            </header>
            <ul className="assistant-context-list">
              <li>
                <ShieldAlert size={15} className="tone-cyber" />
                <div>
                  <strong>Cyber (NIST + CISA)</strong>
                  <span>
                    {snapshot
                      ? `${formatNumber(snapshot.cyber.totalNewCves)} flaws (${snapshot.cyber.windowDays}d) · ${formatNumber(snapshot.cyber.kevTotal)} KEV`
                      : 'Loading live feed…'}
                  </span>
                </div>
              </li>
              <li>
                <Satellite size={15} className="tone-space" />
                <div>
                  <strong>Space (CelesTrak)</strong>
                  <span>
                    {snapshot
                      ? `ISS ${snapshot.space.issAltKm ?? '—'} km · ${formatNumber(snapshot.space.launches30d)} launches (30d)`
                      : 'Loading live feed…'}
                  </span>
                </div>
              </li>
              <li>
                <Waves size={15} className="tone-ocean" />
                <div>
                  <strong>Ocean (NOAA + Marine)</strong>
                  <span>
                    {snapshot
                      ? `${formatNumber(snapshot.ocean.activeNoaaStations)} US piers · ${snapshot.ocean.waterLevelM != null ? `${snapshot.ocean.waterLevelM.toFixed(2)} m` : 'live'}`
                      : 'Loading live feed…'}
                  </span>
                </div>
              </li>
            </ul>
          </section>

          <section className="panel assistant-card">
            <header className="assistant-card__head">
              <Sparkles size={16} />
              <div>
                <h3>8 Best AI Models</h3>
                <p>Click any model to switch instantly</p>
              </div>
            </header>
            <div className="model-roster">
              {models.map((m) => {
                const active = m.id === selectedModel;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => chooseModel(m.id)}
                    className={`model-roster__item ${active ? 'active' : ''}`}
                  >
                    <div className="model-roster__top">
                      <strong>{m.name}</strong>
                      <span className={`model-roster__tier model-roster__tier--${m.tier.toLowerCase().replace(/\s+/g, '-')}`}>
                        {m.tier}
                      </span>
                    </div>
                    <div className="model-roster__sub">
                      <span>{m.provider}</span>
                      <span>·</span>
                      <span>{Math.round((m.contextLength || 128000) / 1000)}k ctx</span>
                      {active && <CheckCircle2 size={13} className="model-roster__check" />}
                    </div>
                    <small>{m.tagline}</small>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="panel assistant-card">
            <header className="assistant-card__head">
              <FileSpreadsheet size={16} />
              <div>
                <h3>Natural-Language Excel Prompts</h3>
                <p>Try asking any of these in chat</p>
              </div>
            </header>
            <ul className="assistant-tips">
              <li>&ldquo;Give me today&rsquo;s Cyber data in Excel&rdquo;</li>
              <li>&ldquo;Export last 14 days all domains to Excel sheet&rdquo;</li>
              <li>&ldquo;Download live Space satellites and ISS report&rdquo;</li>
              <li>&ldquo;Ocean water level &amp; waves Excel sheet&rdquo;</li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  );
}
