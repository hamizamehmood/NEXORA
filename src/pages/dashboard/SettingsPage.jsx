import { ExternalLink, Moon, Palette, RefreshCw, RotateCcw, Server, ShieldAlert, Sliders, Sun } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import { usePreferences } from '../../hooks/usePreferences.jsx';
import { useRefreshState } from '../../hooks/useRefresh.js';
import { REFRESH_INTERVAL_OPTIONS, refreshManager } from '../../services/refreshManager.js';
import { SATELLITE_GROUPS } from '../../services/api/celestrak.js';
import { DIVISIONS, SOURCE_LIST } from '../../services/api/sources.js';
import { formatDateTime } from '../../utils/format.js';

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="toggle-row">
      <span>
        <strong>{label}</strong>
        {description && <small className="muted">{description}</small>}
      </span>
      <input type="checkbox" className="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );
}

export default function SettingsPage() {
  const { preferences, setPreference, resetPreferences } = usePreferences();
  const refresh = useRefreshState();

  return (
    <div className="module module--settings">
      <Panel
        title="Purpose of this dashboard"
        icon={Server}
        live={false}
        explain="The public website introduces the three areas and shows a few live readings. This dashboard is where you filter, compare, and open the full detail."
      >
        <p>
          NEXORA watches three kinds of public information: software vulnerabilities, satellites, and US coastal water.
          Nothing here is typed in by hand. Every number is requested from the provider in the table below, directly from
          your browser, and refreshed every {refresh.intervalMinutes} minutes.
        </p>
        <p className="muted">
          A red dot means that box is live. The magnify icon opens the same box larger and repeats what the number means.
        </p>
      </Panel>

      <Panel title="APIs in use" icon={Server} live={false} explain="Each feed is public, needs no key, and is called from the browser. No data is stored on a NEXORA server.">
        <div className="api-catalog">
          {SOURCE_LIST.map((source) => (
            <article key={source.id} className="api-catalog__item">
              <header>
                <span className={`tag tag--${source.division}`}>{DIVISIONS[source.division].short}</span>
                <h4>{source.name}</h4>
              </header>
              <p>{source.tellsYou}</p>
              <dl>
                <div>
                  <dt>Where it appears</dt>
                  <dd>{source.usedIn}</dd>
                </div>
                <div>
                  <dt>Provider</dt>
                  <dd>{source.provider}</dd>
                </div>
                <div>
                  <dt>Address</dt>
                  <dd className="mono small break">{source.baseUrl}</dd>
                </div>
                <div>
                  <dt>Refresh rule</dt>
                  <dd>
                    {source.minIntervalMs
                      ? `Downloaded at most once every ${source.minIntervalMs / 3600000} hours, because the provider updates on that schedule. Positions still move between downloads.`
                      : source.minGapMs
                        ? `Calls are spaced ${source.minGapMs / 1000} seconds apart to respect the provider limit.`
                        : `Requested again on every refresh cycle.`}
                  </dd>
                </div>
              </dl>
              <a href={source.docs} target="_blank" rel="noreferrer" className="link-inline">
                Official documentation <ExternalLink size={12} />
              </a>
            </article>
          ))}
        </div>
      </Panel>

      <div className="panel-grid panel-grid--2">
        <Panel title="Appearance" icon={Palette}>
          <div className="setting">
            <span className="setting__label">Theme</span>
            <SegmentedControl
              label="Theme"
              value={preferences.theme}
              onChange={(v) => setPreference('theme', v)}
              options={[
                { value: 'dark', label: <><Moon size={14} /> Dark</> },
                { value: 'light', label: <><Sun size={14} /> Light</> },
              ]}
            />
          </div>
        </Panel>

        <Panel title="Automatic refresh" icon={RefreshCw}>
          <Toggle
            label="Auto-refresh live data"
            description="Every module re-queries its providers on this cycle."
            checked={refresh.enabled}
            onChange={(v) => refreshManager.updateSettings({ enabled: v })}
          />
          <div className="setting">
            <span className="setting__label">Interval</span>
            <SegmentedControl
              label="Refresh interval"
              value={refresh.intervalMinutes}
              onChange={(v) => refreshManager.updateSettings({ intervalMinutes: v })}
              options={REFRESH_INTERVAL_OPTIONS.map((m) => ({ value: m, label: `${m} min` }))}
            />
          </div>
          <Toggle
            label="Pause while tab is hidden"
            description="Defers scheduled refreshes until you return to the tab."
            checked={refresh.pauseWhenHidden}
            onChange={(v) => refreshManager.updateSettings({ pauseWhenHidden: v })}
          />
          <p className="muted small">
            Last refresh {formatDateTime(refresh.lastRefreshAt)} ({refresh.lastReason})
            {refresh.nextRefreshAt ? ` · next ${formatDateTime(refresh.nextRefreshAt)}` : ''}
          </p>
          <button type="button" className="btn btn--ghost btn--sm" onClick={() => refreshManager.resetSettings()}>
            <RotateCcw size={14} /> Restore 2-minute default
          </button>
        </Panel>

        <Panel
          title="Cyber data window"
          icon={ShieldAlert}
          live={false}
          explain="Choose how many days of recent NIST software flaw reports to load and analyse."
        >
          <div className="setting">
            <span className="setting__label">Days of new flaw reports</span>
            <SegmentedControl
              label="NVD window"
              value={preferences.nvdWindowDays}
              onChange={(v) => setPreference('nvdWindowDays', v)}
              options={[1, 3, 7, 14, 30].map((d) => ({ value: d, label: `${d} d` }))}
            />
          </div>
          <div className="setting">
            <span className="setting__label">Newest CVEs analysed</span>
            <SegmentedControl
              label="CVE sample size"
              value={preferences.nvdSampleSize}
              onChange={(v) => setPreference('nvdSampleSize', v)}
              options={[200, 400, 800, 1200].map((n) => ({ value: n, label: String(n) }))}
            />
          </div>
          <p className="muted small">Larger samples give richer statistics but download more data from NVD.</p>
        </Panel>

        <Panel title="Space & ocean divisions" icon={Sliders}>
          <div className="setting">
            <label className="setting__label" htmlFor="sat-group">
              Default satellite group
            </label>
            <select
              id="sat-group"
              className="input"
              value={preferences.satelliteGroup}
              onChange={(e) => setPreference('satelliteGroup', e.target.value)}
            >
              {SATELLITE_GROUPS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.label}
                </option>
              ))}
            </select>
          </div>
          <div className="setting">
            <label className="setting__label" htmlFor="station-id">
              NOAA station ID
            </label>
            <input
              id="station-id"
              className="input mono"
              value={preferences.oceanStationId}
              onChange={(e) => setPreference('oceanStationId', e.target.value.replace(/\D/g, '').slice(0, 7))}
              inputMode="numeric"
            />
          </div>
          <Toggle
            label="Compact tables"
            checked={preferences.compactTables}
            onChange={(v) => setPreference('compactTables', v)}
          />
          <button type="button" className="btn btn--ghost btn--sm" onClick={resetPreferences}>
            <RotateCcw size={14} /> Reset dashboard configuration
          </button>
        </Panel>
      </div>
      <p className="muted small settings-note">
        Preferences are stored in this browser&apos;s LocalStorage only. NEXORA stores no credentials, API keys or personal data.
      </p>
    </div>
  );
}
