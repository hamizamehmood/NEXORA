import { useMemo, useState } from 'react';
import { Anchor, ArrowDownToLine, ArrowUpToLine, ExternalLink, Globe2, MapPin, Thermometer, Waves, Wind } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatCard from '../../components/StatCard.jsx';
import { Loader } from '../../components/Feedback.jsx';
import { BarChart, DoughnutChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { countByCoast, stationCoast } from '../../utils/geo.js';
import { usePreferences } from '../../hooks/usePreferences.jsx';
import { DEFAULT_STATION_ID } from '../../services/api/noaaTides.js';
import { compassPoint, formatDateTime, formatNumber, formatTime, timeAgo } from '../../utils/format.js';
import { useMarine, useStationConditions, useStations } from './useOceanData.js';
import StationPicker from './StationPicker.jsx';
import TideChart from './TideChart.jsx';
import MarineChart from './MarineChart.jsx';

export function useSelectedStation() {
  const { preferences } = usePreferences();
  const stations = useStations();
  const station = useMemo(() => {
    const list = stations.data || [];
    return (
      list.find((s) => s.id === preferences.oceanStationId) || list.find((s) => s.id === DEFAULT_STATION_ID) || list[0] || null
    );
  }, [stations.data, preferences.oceanStationId]);
  return { stations, station };
}

export default function OceanDashboard() {
  const { setPreference } = usePreferences();
  const { stations, station } = useSelectedStation();
  const [coastId, setCoastId] = useState('all');
  const conditions = useStationConditions(station);
  const marine = useMarine(station?.lat, station?.lng);
  const coasts = useMemo(() => countByCoast(stations.data || []), [stations.data]);
  const visibleStations = useMemo(() => {
    const list = stations.data || [];
    if (coastId === 'all') return list;
    return list.filter((item) => stationCoast(item).id === coastId);
  }, [stations.data, coastId]);
  const stateChart = useMemo(() => {
    const counts = new Map();
    for (const item of visibleStations) {
      const key = item.state || '—';
      counts.set(key, (counts.get(key) || 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);
    return {
      labels: top.map(([name]) => name),
      datasets: [{ label: 'Stations', data: top.map(([, n]) => n), color: PALETTE.cyan }],
    };
  }, [visibleStations]);

  const c = conditions.data;
  const m = marine.data;
  const nextTide = c?.extremes?.[0];
  const seaTemp = c?.waterTemp?.v ?? m?.current?.sea_surface_temperature ?? null;
  const seaTempSource = c?.waterTemp ? 'NOAA station sensor' : m?.current?.sea_surface_temperature != null ? 'Open-Meteo marine model' : '';

  const trend = useMemo(() => {
    const obs = c?.observed;
    if (!obs || obs.length < 6) return null;
    const diff = obs[obs.length - 1].v - obs[obs.length - 6].v;
    if (Math.abs(diff) < 0.01) return 'steady';
    return diff > 0 ? 'rising' : 'falling';
  }, [c]);

  const residual = useMemo(() => {
    if (!c?.waterLevel || !c.predicted.length) return null;
    const t = c.waterLevel.t.getTime();
    const nearest = c.predicted.reduce((best, p) =>
      Math.abs(p.t.getTime() - t) < Math.abs(best.t.getTime() - t) ? p : best,
    );
    return Math.abs(nearest.t.getTime() - t) <= 1800000 ? c.waterLevel.v - nearest.v : null;
  }, [c]);

  return (
    <div className="module module--ocean">
      <div className="module-toolbar">
        {stations.data ? (
          <>
            <label className="select-field">
              <Globe2 size={15} />
              <span>Coast</span>
              <select
                value={coastId}
                aria-label="Coastal region"
                onChange={(e) => {
                  const next = e.target.value;
                  setCoastId(next);
                  const list = stations.data || [];
                  const inCoast = next === 'all' ? list : list.filter((item) => stationCoast(item).id === next);
                  if (inCoast.length && !inCoast.some((item) => item.id === station?.id)) {
                    setPreference('oceanStationId', inCoast[0].id);
                  }
                }}
              >
                <option value="all">All coasts ({stations.data.length})</option>
                {coasts.map((coast) => (
                  <option key={coast.id} value={coast.id}>
                    {coast.name} ({coast.count})
                  </option>
                ))}
              </select>
            </label>
            <StationPicker
              stations={visibleStations}
              value={station?.id || ''}
              onChange={(id) => setPreference('oceanStationId', id)}
            />
          </>
        ) : stations.error ? (
          <span className="text-danger small">Station directory unavailable: {stations.error.message}</span>
        ) : (
          <Loader inline label="Loading NOAA station directory…" />
        )}
        {station && (
          <span className="muted small">
            <MapPin size={13} /> {station.name}
            {station.state ? `, ${station.state}` : ''} · {station.lat.toFixed(3)}°, {station.lng.toFixed(3)}°
          </span>
        )}
      </div>

      <div className="stat-grid">
        <StatCard
          tone="ocean"
          icon={Waves}
          label="Water level"
          value={c?.waterLevel ? `${formatNumber(c.waterLevel.v, 2)} m` : '—'}
          sub={c?.waterLevel ? `${trend || ''} · ${c.datum} · ${timeAgo(c.waterLevel.t)}` : 'No current observation'}
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="violet"
          icon={nextTide?.type === 'Low' ? ArrowDownToLine : ArrowUpToLine}
          label="Next tide"
          value={nextTide ? `${nextTide.type} ${formatNumber(nextTide.v, 2)} m` : '—'}
          sub={nextTide ? `${formatTime(nextTide.t)} (${timeAgo(nextTide.t)})` : 'No predictions for this station'}
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="amber"
          icon={Thermometer}
          label="Sea temperature"
          value={seaTemp != null ? `${formatNumber(seaTemp, 1)} °C` : '—'}
          sub={seaTempSource}
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="cyan"
          icon={Wind}
          label="Wind"
          value={c?.wind ? `${formatNumber(c.wind.speed, 1)} m/s` : '—'}
          sub={c?.wind ? `${c.wind.cardinal || compassPoint(c.wind.direction)} · gust ${formatNumber(c.wind.gust, 1)} m/s` : 'No anemometer data'}
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="emerald"
          icon={Anchor}
          label="Significant wave height"
          value={m?.current?.wave_height != null ? `${formatNumber(m.current.wave_height, 2)} m` : '—'}
          sub={
            m?.current?.wave_height != null
              ? `${formatNumber(m.current.wave_period, 1)} s from ${compassPoint(m.current.wave_direction)}`
              : 'Outside marine model coverage'
          }
          loading={marine.loading || stations.loading}
        />
      </div>

      <div className="panel-grid">
        <Panel title="Gauge network by coast" subtitle="NOAA water-level stations" icon={Globe2} resource={stations} sources={['noaaMeta']}>
          {(data) => {
            const rows = countByCoast(data);
            return <DoughnutChart labels={rows.map((c) => c.name)} values={rows.map((c) => c.count)} label="Stations by coast" />;
          }}
        </Panel>
        <Panel
          title="Stations by state"
          subtitle={coastId === 'all' ? 'Top 12 states in the full network' : 'States inside the selected coast'}
          icon={MapPin}
          resource={stations}
          sources={['noaaMeta']}
          span={2}
        >
          {() => <BarChart labels={stateChart.labels} datasets={stateChart.datasets} height={260} label="Stations by state" />}
        </Panel>
        <Panel
          title="Water level vs tide prediction"
          subtitle="Past 48 hours observed · 24 hours predicted ahead"
          icon={Waves}
          resource={conditions}
          sources={['noaaTides']}
          span={2}
        >
          {(data) => <TideChart observed={data.observed} predicted={data.predicted} datum={data.datum} />}
        </Panel>

        <Panel title="Tide schedule" subtitle="Upcoming highs and lows (48 h)" icon={ArrowUpToLine} resource={conditions} sources={['noaaTides']}>
          {(data) =>
            data.extremes.length ? (
              <ul className="tide-list">
                {data.extremes.map((e) => (
                  <li key={e.t.toISOString()} className={`tide-list__item tide-list__item--${e.type.toLowerCase()}`}>
                    {e.type === 'High' ? <ArrowUpToLine size={16} /> : <ArrowDownToLine size={16} />}
                    <span>
                      <strong>{e.type} tide</strong>
                      <small className="muted">{formatDateTime(e.t)}</small>
                    </span>
                    <span className="mono">{formatNumber(e.v, 2)} m</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="muted">NOAA does not publish harmonic tide predictions for this station.</p>
            )
          }
        </Panel>

        <Panel title="Station readings" subtitle="Latest sensor values" icon={Thermometer} resource={conditions} sources={['noaaTides', 'noaaMeta']}>
          {(data) => (
            <>
              <dl className="kv-grid">
                <div>
                  <dt>Station</dt>
                  <dd>
                    {data.station.name} ({data.station.id})
                  </dd>
                </div>
                <div>
                  <dt>Datum</dt>
                  <dd>{data.datum}</dd>
                </div>
                <div>
                  <dt>Storm surge / residual</dt>
                  <dd>{residual != null ? `${residual >= 0 ? '+' : ''}${formatNumber(residual, 3)} m` : '—'}</dd>
                </div>
                <div>
                  <dt>Water temperature</dt>
                  <dd>{data.waterTemp ? `${formatNumber(data.waterTemp.v, 1)} °C` : '—'}</dd>
                </div>
                <div>
                  <dt>Air temperature</dt>
                  <dd>{data.airTemp ? `${formatNumber(data.airTemp.v, 1)} °C` : '—'}</dd>
                </div>
                <div>
                  <dt>Barometric pressure</dt>
                  <dd>{data.pressure ? `${formatNumber(data.pressure.v, 1)} mb` : '—'}</dd>
                </div>
                <div>
                  <dt>Current (model)</dt>
                  <dd>
                    {m?.current?.ocean_current_velocity != null
                      ? `${formatNumber(m.current.ocean_current_velocity, 1)} km/h ${compassPoint(m.current.ocean_current_direction)}`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Swell (model)</dt>
                  <dd>{m?.current?.swell_wave_height != null ? `${formatNumber(m.current.swell_wave_height, 2)} m` : '—'}</dd>
                </div>
              </dl>
              <a
                className="link-inline"
                href={`https://tidesandcurrents.noaa.gov/stationhome.html?id=${data.station.id}`}
                target="_blank"
                rel="noreferrer"
              >
                NOAA station page <ExternalLink size={12} />
              </a>
            </>
          )}
        </Panel>

        <Panel
          title="Marine forecast"
          subtitle={m ? `Model grid ${m.gridLat.toFixed(2)}°, ${m.gridLon.toFixed(2)}° · 24 h back, 72 h ahead` : ''}
          icon={Anchor}
          resource={marine}
          sources={['openMeteoMarine']}
          span={2}
        >
          {(data) => <MarineChart hourly={data.hourly} />}
        </Panel>
      </div>
    </div>
  );
}
