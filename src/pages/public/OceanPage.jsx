import { useMemo, useState } from 'react';
import { Anchor, Thermometer, Waves } from 'lucide-react';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';
import PublicDivisionPage from '../../components/PublicDivisionPage.jsx';
import LiveFrame from '../../components/LiveFrame.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import TideChart from '../../modules/ocean/TideChart.jsx';
import { useMarine, useStationConditions, useStations } from '../../modules/ocean/useOceanData.js';
import { DEFAULT_STATION_ID } from '../../services/api/noaaTides.js';
import { countByCoast } from '../../utils/geo.js';
import { compassPoint, formatNumber, formatTime, timeAgo } from '../../utils/format.js';

const brief = DIVISION_BRIEF.ocean;

const FEATURED_STATIONS = [
  { value: '9414290', label: 'San Francisco, CA' },
  { value: '8518750', label: 'New York, NY' },
  { value: '8724580', label: 'Key West, FL' },
  { value: '1612340', label: 'Honolulu, HI' },
];

export default function OceanPage() {
  const stations = useStations();
  const [selectedId, setSelectedId] = useState(DEFAULT_STATION_ID);

  const station = useMemo(() => {
    const list = stations.data || [];
    return (
      list.find((s) => s.id === selectedId) ||
      list.find((s) => s.id === DEFAULT_STATION_ID) ||
      list[0] ||
      null
    );
  }, [stations.data, selectedId]);

  const conditions = useStationConditions(station);
  const marine = useMarine(station?.lat, station?.lng);
  const coasts = useMemo(() => countByCoast(stations.data || []), [stations.data]);

  const c = conditions.data;
  const m = marine.data;
  const nextTide = c?.extremes?.[0];
  const seaTemp = c?.waterTemp?.v ?? m?.current?.sea_surface_temperature ?? null;

  const surge = useMemo(() => {
    if (!c?.waterLevel || !c.predicted?.length) return null;
    const t = c.waterLevel.t.getTime();
    const nearest = c.predicted.reduce((best, p) =>
      Math.abs(p.t.getTime() - t) < Math.abs(best.t.getTime() - t) ? p : best,
    );
    return Math.abs(nearest.t.getTime() - t) <= 1800000 ? c.waterLevel.v - nearest.v : null;
  }, [c]);

  const heroStats = [
    {
      label: `Water level · ${station?.name?.split(',')[0] || 'Pier'}`,
      value: c?.waterLevel ? `${formatNumber(c.waterLevel.v, 2)} m` : '—',
      sub:
        surge != null
          ? `${surge >= 0 ? '+' : ''}${formatNumber(surge, 2)} m vs predicted tide`
          : c?.waterLevel
            ? `Measured ${timeAgo(c.waterLevel.t)}`
            : 'NOAA live sensor',
      loading: conditions.loading || stations.loading,
    },
    {
      label: 'Next high / low tide',
      value: nextTide ? `${nextTide.type} ${formatNumber(nextTide.v, 2)} m` : '—',
      sub: nextTide ? `At ${formatTime(nextTide.t)}` : 'Harmonic forecast',
      loading: conditions.loading || stations.loading,
    },
    {
      label: 'Offshore waves',
      value: m?.current?.wave_height != null ? `${formatNumber(m.current.wave_height, 2)} m` : '—',
      sub:
        m?.current?.wave_height != null
          ? `${formatNumber(m.current.wave_period, 1)} s period · ${compassPoint(m.current.wave_direction)}`
          : 'Open-Meteo marine',
      loading: marine.loading || stations.loading,
    },
  ];

  return (
    <PublicDivisionPage
      brief={brief}
      heroStats={heroStats}
      liveTitle={`Live tide curve · ${station?.name || 'NOAA coastal gauge'}`}
      liveExplain="Solid line = real water height measured at the pier right now. Dashed line = what astronomy predicted. Any gap upward means wind or storm pressure is pushing extra water onto the coast."
      liveControls={
        <SegmentedControl
          options={FEATURED_STATIONS}
          value={selectedId}
          onChange={setSelectedId}
          label="Choose a coastal station"
        />
      }
      liveBlock={
        <div className="live-ocean-preview">
          <div className="live-stat-row">
            <div className="live-stat-pill">
              <strong>{c?.waterLevel ? `${formatNumber(c.waterLevel.v, 2)} m` : '—'}</strong>
              <span>Water height now</span>
            </div>
            <div className="live-stat-pill">
              <strong>
                {surge != null ? `${surge >= 0 ? '+' : ''}${formatNumber(surge, 2)} m` : '—'}
              </strong>
              <span>Surge above tide</span>
            </div>
            <div className="live-stat-pill">
              <strong>{seaTemp != null ? `${formatNumber(seaTemp, 1)} °C` : '—'}</strong>
              <span>Water temperature</span>
            </div>
            <div className="live-stat-pill">
              <strong>{c?.wind ? `${formatNumber(c.wind.speed, 1)} m/s` : '—'}</strong>
              <span>Wind {c?.wind ? `(${c.wind.cardinal || compassPoint(c.wind.direction)})` : ''}</span>
            </div>
          </div>

          {c?.observed?.length || c?.predicted?.length ? (
            <TideChart observed={c.observed} predicted={c.predicted} datum={c.datum} />
          ) : (
            <div className="loader">{conditions.error ? conditions.error.message : 'Loading live NOAA tide curve…'}</div>
          )}

          {c?.waterLevel && (
            <p className="muted small" style={{ marginTop: '0.75rem' }}>
              Last sensor reading {timeAgo(c.waterLevel.t)} · Reference baseline: {c.datum} · Station ID #{station?.id}
            </p>
          )}
        </div>
      }
      secondarySection={
        <div className="two-col-live">
          <LiveFrame
            title="NOAA gauges across US coastlines"
            explain="NEXORA loads the complete active NOAA water-level station directory and groups every gauge by coastline so you can inspect any harbour."
          >
            <ul className="coast-list">
              {coasts.map((coast) => (
                <li key={coast.id}>
                  <span>{coast.name}</span>
                  <strong>{coast.count} gauges</strong>
                </li>
              ))}
              {!coasts.length && (
                <li>
                  <span className="muted">{stations.error ? stations.error.message : 'Loading NOAA directory…'}</span>
                </li>
              )}
            </ul>
          </LiveFrame>

          <LiveFrame
            title="Upcoming high & low tides"
            explain="Exact upcoming peaks and troughs for the selected coastal pier over the next 48 hours."
          >
            {c?.extremes?.length ? (
              <ul className="tide-list">
                {c.extremes.slice(0, 6).map((e) => (
                  <li key={e.t.toISOString()} className={`tide-list__item tide-list__item--${e.type.toLowerCase()}`}>
                    <span>
                      <strong>{e.type} tide</strong>
                      <small className="muted" style={{ display: 'block' }}>
                        {formatTime(e.t)}
                      </small>
                    </span>
                    <span className="mono">{formatNumber(e.v, 2)} m</span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="loader">{conditions.error ? conditions.error.message : 'Loading tide schedule…'}</div>
            )}
          </LiveFrame>
        </div>
      }
      metricCards={[
        <article key="1" className="metric-explainer">
          <Waves size={22} />
          <h3>Water Height &amp; Surge</h3>
          <p>
            If real water height climbs above the predicted dashed curve, weather is pushing extra water ashore — an
            early visual signal of coastal flooding.
          </p>
        </article>,
        <article key="2" className="metric-explainer">
          <Anchor size={22} />
          <h3>Offshore Wave Height</h3>
          <p>
            Harbour piers sit in calm water, so Open-Meteo adds open-ocean wave height and swell period right outside
            the coast.
          </p>
        </article>,
        <article key="3" className="metric-explainer">
          <Thermometer size={22} />
          <h3>Temperature &amp; Wind</h3>
          <p>
            Live pier sensors report water temperature, air temperature, wind speed, and gusts — updated directly from
            NOAA CO-OPS.
          </p>
        </article>,
      ]}
    />
  );
}
