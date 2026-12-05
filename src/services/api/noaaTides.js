import { buildUrl, fetchJson } from './http.js';
import { API_SOURCES } from './sources.js';
import { parseUtc } from '../../utils/format.js';

const DATA = API_SOURCES.noaaTides.baseUrl;
const META = API_SOURCES.noaaMeta.baseUrl;
const DAY = 86400000;
const HOUR = 3600000;

export const DEFAULT_STATION_ID = '9414290';

class NoDataError extends Error {}

function noaaDate(date) {
  const iso = date.toISOString();
  return `${iso.slice(0, 4)}${iso.slice(5, 7)}${iso.slice(8, 10)} ${iso.slice(11, 16)}`;
}

async function getProduct(params, { force }) {
  const url = buildUrl(DATA, {
    units: 'metric',
    time_zone: 'gmt',
    format: 'json',
    application: 'NEXORA_Intelligence',
    ...params,
  });
  const data = await fetchJson(url, { sourceId: 'noaaTides', force });
  if (data.error) {
    const message = data.error.message || 'NOAA returned an error';
    if (/no data/i.test(message)) throw new NoDataError(message);
    throw new Error(message);
  }
  return data;
}

async function optional(promise) {
  try {
    return await promise;
  } catch (err) {
    if (err instanceof NoDataError) return null;
    throw err;
  }
}

export async function fetchStations({ force = false } = {}) {
  const data = await fetchJson(buildUrl(`${META}/stations.json`, { type: 'waterlevels' }), {
    sourceId: 'noaaMeta',
    force,
    ttlMs: DAY,
    timeoutMs: 45000,
  });
  return (data.stations || [])
    .map((s) => ({
      id: String(s.id),
      name: s.name,
      state: s.state || '',
      lat: Number(s.lat),
      lng: Number(s.lng),
      tidal: s.tidal !== false,
      greatLakes: Boolean(s.greatlakes),
    }))
    .sort((a, b) => (a.state + a.name).localeCompare(b.state + b.name));
}

function series(rows, key = 'v') {
  return (rows || [])
    .map((r) => ({ t: parseUtc(r.t), v: r[key] === '' ? null : Number(r[key]) }))
    .filter((p) => p.t && p.v != null && Number.isFinite(p.v));
}

function latest(data, key = 'v') {
  const row = data?.data?.[data.data.length - 1];
  if (!row || row[key] === '') return null;
  return { t: parseUtc(row.t), v: Number(row[key]), raw: row };
}

/**
 * Observed water level (48 h), predicted tide (48 h back, 24 h ahead),
 * upcoming high/low tides and latest meteorological/water readings.
 */
export async function fetchStationConditions(station, { force = false } = {}) {
  const id = station.id;
  const now = Math.floor(Date.now() / HOUR) * HOUR;
  const datum = station.greatLakes ? 'IGLD' : 'MLLW';
  const begin = noaaDate(new Date(now - 48 * HOUR));
  const end = noaaDate(new Date(now + 24 * HOUR));

  const [observed, predicted, hilo, waterTemp, airTemp, wind, pressure] = await Promise.all([
    optional(getProduct({ station: id, product: 'water_level', datum, begin_date: begin, end_date: end }, { force })),
    station.tidal && !station.greatLakes
      ? optional(
          getProduct(
            { station: id, product: 'predictions', datum, interval: '30', begin_date: begin, end_date: end },
            { force },
          ),
        )
      : null,
    station.tidal && !station.greatLakes
      ? optional(
          getProduct(
            {
              station: id,
              product: 'predictions',
              datum,
              interval: 'hilo',
              begin_date: noaaDate(new Date(now)),
              end_date: noaaDate(new Date(now + 48 * HOUR)),
            },
            { force },
          ),
        )
      : null,
    optional(getProduct({ station: id, product: 'water_temperature', date: 'latest' }, { force })),
    optional(getProduct({ station: id, product: 'air_temperature', date: 'latest' }, { force })),
    optional(getProduct({ station: id, product: 'wind', date: 'latest' }, { force })),
    optional(getProduct({ station: id, product: 'air_pressure', date: 'latest' }, { force })),
  ]);

  const windRow = wind?.data?.[wind.data.length - 1];
  const nowDate = new Date();
  return {
    station: observed?.metadata || { id, name: station.name, lat: station.lat, lon: station.lng },
    datum,
    observed: series(observed?.data),
    predicted: series(predicted?.predictions),
    extremes: (hilo?.predictions || [])
      .map((p) => ({ t: parseUtc(p.t), v: Number(p.v), type: p.type === 'H' ? 'High' : 'Low' }))
      .filter((p) => p.t && p.t >= nowDate),
    waterLevel: latest(observed),
    waterTemp: latest(waterTemp),
    airTemp: latest(airTemp),
    pressure: latest(pressure),
    wind: windRow
      ? {
          t: parseUtc(windRow.t),
          speed: Number(windRow.s),
          gust: Number(windRow.g),
          direction: Number(windRow.d),
          cardinal: windRow.dr,
        }
      : null,
  };
}
