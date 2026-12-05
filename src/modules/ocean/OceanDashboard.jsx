import { useMemo, useState } from 'react';
import { Anchor, ArrowDownToLine, ArrowUpToLine, ExternalLink, Globe2, MapPin, Thermometer, Waves, Wind } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatCard from '../../components/StatCard.jsx';
import DivisionBrief from '../../components/DivisionBrief.jsx';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';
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
      datasets: [{ label: 'Active gauges', data: top.map(([, n]) => n), color: PALETTE.cyan }],
    };
  }, [visibleStations]);

  const c = conditions.data;
  const m = marine.data;
  const nextTide = c?.extremes?.[0];
  const seaTemp = c?.waterTemp?.v ?? m?.current?.sea_surface_temperature ?? null;
  const seaTempSource = c?.waterTemp ? 'NOAA pier sensor' : m?.current?.sea_surface_temperature != null ? 'Open-Meteo marine model' : '';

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

  const surgeSummary =
    residual == null
      ? '—'
      : Math.abs(residual) < 0.04
        ? `${residual >= 0 ? '+' : ''}${formatNumber(residual, 2)} m (matches normal tide)`
        : residual > 0
          ? `+${formatNumber(residual, 2)} m higher than predicted`
          : `${formatNumber(residual, 2)} m lower than predicted`;

  return (
    <div className="module module--ocean">
      <DivisionBrief brief={DIVISION_BRIEF.ocean} />

      <div className="module-toolbar">
        {stations.data ? (
          <>
            <label className="select-field">
              <Globe2 size={15} />
              <span>Coastline</span>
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
                <option value="all">All US coasts ({stations.data.length})</option>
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
          label="Water height right now"
          value={c?.waterLevel ? `${formatNumber(c.waterLevel.v, 2)} m` : '—'}
          sub={
            c?.waterLevel
              ? `${trend ? `${trend[0].toUpperCase()}${trend.slice(1)}` : 'Measured'} · ${timeAgo(c.waterLevel.t)}`
              : 'No current observation'
          }
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="violet"
          icon={nextTide?.type === 'Low' ? ArrowDownToLine : ArrowUpToLine}
          label="Next high / low tide"
          value={nextTide ? `${nextTide.type} ${formatNumber(nextTide.v, 2)} m` : '—'}
          sub={nextTide ? `At ${formatTime(nextTide.t)} (${timeAgo(nextTide.t)})` : 'No harmonic predictions'}
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="amber"
          icon={Thermometer}
          label="Water temperature"
          value={seaTemp != null ? `${formatNumber(seaTemp, 1)} °C` : '—'}
          sub={seaTempSource || 'Sensor unavailable'}
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="cyan"
          icon={Wind}
          label="Coastal wind"
          value={c?.wind ? `${formatNumber(c.wind.speed, 1)} m/s` : '—'}
          sub={c?.wind ? `From ${c.wind.cardinal || compassPoint(c.wind.direction)} · gusts ${formatNumber(c.wind.gust, 1)} m/s` : 'No wind sensor at pier'}
          loading={conditions.loading || stations.loading}
        />
        <StatCard
          tone="emerald"
          icon={Anchor}
          label="Offshore wave height"
          value={m?.current?.wave_height != null ? `${formatNumber(m.current.wave_height, 2)} m` : '—'}
          sub={
            m?.current?.wave_height != null
              ? `${formatNumber(m.current.wave_period, 1)} s wave gap · from ${compassPoint(m.current.wave_direction)}`
              : 'Inland / outside marine grid'
          }
          loading={marine.loading || stations.loading}
        />
      </div>

      <div className="panel-grid">
        <Panel
          title="Real water height vs predicted tide"
          subtitle="Past 48 hours measured · next 24 hours forecast"
          explain="Solid line = real water height at the pier. Dashed line = normal tide expected from astronomy. Any jump upward signals storm surge."
          icon={Waves}
          resource={conditions}
          sources={['noaaTides']}
          span={2}
        >
          {(data) => <TideChart observed={data.observed} predicted={data.predicted} datum={data.datum} />}
        </Panel>

        <Panel
          title="Upcoming tide schedule"
          subtitle="Next 48 hours of high & low peaks"
          explain="Exact times and water heights for the next high and low tides at the selected harbour."
          icon={ArrowUpToLine}
          resource={conditions}
          sources={['noaaTides']}
        >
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

        <Panel
          title="Live pier & surge readings"
          subtitle="Direct sensor values & storm-surge check"
          explain="Combines physical NOAA pier sensors with Open-Meteo marine current and swell measurements."
          icon={Thermometer}
          resource={conditions}
          sources={['noaaTides', 'noaaMeta']}
        >
          {(data) => (
            <>
              <dl className="kv-grid">
                <div>
                  <dt>Selected pier</dt>
                  <dd>
                    {data.station.name} (#{data.station.id})
                  </dd>
                </div>
                <div>
                  <dt>Storm surge vs tide</dt>
                  <dd>{surgeSummary}</dd>
                </div>
                <div>
                  <dt>Height baseline</dt>
                  <dd>{data.datum} (avg low tide)</dd>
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
                  <dt>Air pressure</dt>
                  <dd>{data.pressure ? `${formatNumber(data.pressure.v, 1)} mb` : '—'}</dd>
                </div>
                <div>
                  <dt>Ocean current</dt>
                  <dd>
                    {m?.current?.ocean_current_velocity != null
                      ? `${formatNumber(m.current.ocean_current_velocity, 1)} km/h ${compassPoint(m.current.ocean_current_direction)}`
                      : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Offshore swell</dt>
                  <dd>{m?.current?.swell_wave_height != null ? `${formatNumber(m.current.swell_wave_height, 2)} m` : '—'}</dd>
                </div>
              </dl>
              <a
                className="link-inline"
                href={`https://tidesandcurrents.noaa.gov/stationhome.html?id=${data.station.id}`}
                target="_blank"
                rel="noreferrer"
              >
                Open official NOAA station page <ExternalLink size={12} />
              </a>
            </>
          )}
        </Panel>

        <Panel
          title="Offshore wave & swell forecast (72 h)"
          subtitle={m ? `Open-Meteo grid ${m.gridLat.toFixed(2)}°, ${m.gridLon.toFixed(2)}° · 24h past, 72h ahead` : 'Marine wave model'}
          explain="Tracks offshore wave height and swell size over the next three days so coastal operators can plan ahead."
          icon={Anchor}
          resource={marine}
          sources={['openMeteoMarine']}
          span={2}
        >
          {(data) => <MarineChart hourly={data.hourly} />}
        </Panel>

        <Panel
          title="Active NOAA gauges by coast"
          subtitle="Full US coastal sensor network"
          explain="Shows how NOAA’s 300+ live coastal stations are distributed across US coastlines."
          icon={Globe2}
          resource={stations}
          sources={['noaaMeta']}
        >
          {(data) => {
            const rows = countByCoast(data);
            return <DoughnutChart labels={rows.map((c) => c.name)} values={rows.map((c) => c.count)} label="Gauges by coast" />;
          }}
        </Panel>

        <Panel
          title="Gauges by state"
          subtitle={coastId === 'all' ? 'Top 12 states nationwide' : 'States inside your selected coastline'}
          explain="Counts how many physical NOAA water-level stations are active per state."
          icon={MapPin}
          resource={stations}
          sources={['noaaMeta']}
          span={2}
        >
          {() => <BarChart labels={stateChart.labels} datasets={stateChart.datasets} height={260} label="Gauges by state" />}
        </Panel>
      </div>
    </div>
  );
}
