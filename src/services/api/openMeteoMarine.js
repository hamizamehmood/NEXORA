import { buildUrl, fetchJson } from './http.js';
import { API_SOURCES } from './sources.js';
import { parseUtc } from '../../utils/format.js';

const HOURLY = [
  'wave_height',
  'wave_period',
  'wave_direction',
  'swell_wave_height',
  'wind_wave_height',
  'sea_surface_temperature',
];
const CURRENT = [
  'wave_height',
  'wave_period',
  'wave_direction',
  'swell_wave_height',
  'sea_surface_temperature',
  'ocean_current_velocity',
  'ocean_current_direction',
];

export async function fetchMarineConditions(lat, lon, { force = false } = {}) {
  const url = buildUrl(API_SOURCES.openMeteoMarine.baseUrl, {
    latitude: Number(lat).toFixed(3),
    longitude: Number(lon).toFixed(3),
    hourly: HOURLY.join(','),
    current: CURRENT.join(','),
    past_days: 1,
    forecast_days: 3,
    timezone: 'GMT',
    cell_selection: 'sea',
  });
  const data = await fetchJson(url, { sourceId: 'openMeteoMarine', force });
  if (data.error) throw new Error(data.reason || 'Open-Meteo returned an error');

  const times = (data.hourly?.time || []).map(parseUtc);
  const hourly = times.map((t, i) => {
    const row = { t };
    for (const key of HOURLY) row[key] = data.hourly[key]?.[i] ?? null;
    return row;
  });
  const hasData = hourly.some((r) => r.wave_height != null || r.sea_surface_temperature != null);

  return {
    gridLat: data.latitude,
    gridLon: data.longitude,
    units: { ...data.hourly_units, ...data.current_units },
    current: data.current ? { ...data.current, t: parseUtc(data.current.time) } : null,
    hourly,
    hasData,
  };
}
