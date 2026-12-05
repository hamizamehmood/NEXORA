import { buildUrl, fetchJson } from './http.js';
import { API_SOURCES } from './sources.js';
import { deriveOrbit, launchYear } from '../../utils/orbit.js';

const SOURCE = 'celestrak';
const TWO_HOURS = 2 * 60 * 60 * 1000;

/** CelesTrak named groups offered in the dashboard (query parameters, not data). */
export const SATELLITE_GROUPS = [
  { id: 'stations', label: 'Space Stations' },
  { id: 'visual', label: '100 (or so) Brightest' },
  { id: 'last-30-days', label: 'Launched in Last 30 Days' },
  { id: 'weather', label: 'Weather' },
  { id: 'noaa', label: 'NOAA' },
  { id: 'resource', label: 'Earth Resources' },
  { id: 'science', label: 'Space & Earth Science' },
  { id: 'gps-ops', label: 'GPS Operational' },
  { id: 'galileo', label: 'Galileo' },
  { id: 'geo', label: 'Active Geosynchronous' },
  { id: 'iridium-NEXT', label: 'Iridium NEXT' },
  { id: 'oneweb', label: 'OneWeb' },
  { id: 'starlink', label: 'Starlink (large dataset)' },
];

function normalize(gp) {
  return {
    ...gp,
    id: gp.NORAD_CAT_ID,
    name: gp.OBJECT_NAME,
    intlDesignator: gp.OBJECT_ID,
    launchYear: launchYear(gp.OBJECT_ID),
    orbit: deriveOrbit(gp),
  };
}

export async function fetchSatelliteGroup(group = 'stations', { force = false } = {}) {
  const url = buildUrl(API_SOURCES.celestrak.baseUrl, { GROUP: group, FORMAT: 'json' });
  const data = await fetchJson(url, { sourceId: SOURCE, force, ttlMs: TWO_HOURS, timeoutMs: 45000 });
  if (!Array.isArray(data)) {
    throw new Error('CelesTrak returned no element sets for this group');
  }
  return data.map(normalize).filter((s) => Number.isFinite(s.orbit.semiMajorAxis));
}

export function summarizeSatellites(sats) {
  const classes = { LEO: 0, MEO: 0, GEO: 0, GSO: 0, HEO: 0, High: 0 };
  const years = new Map();
  let newest = null;
  for (const s of sats) {
    classes[s.orbit.orbitClass] += 1;
    if (s.launchYear) years.set(s.launchYear, (years.get(s.launchYear) || 0) + 1);
    if (!newest || s.EPOCH > newest) newest = s.EPOCH;
  }
  const inclinationBins = new Array(18).fill(0);
  for (const s of sats) {
    const bin = Math.min(17, Math.max(0, Math.floor(s.orbit.inclination / 10)));
    inclinationBins[bin] += 1;
  }
  const altitudes = sats.map((s) => s.orbit.meanAltitude).filter(Number.isFinite);
  return {
    count: sats.length,
    classes,
    years: [...years.entries()].sort((a, b) => a[0] - b[0]),
    inclinationBins,
    medianAltitude: altitudes.length ? altitudes.sort((a, b) => a - b)[Math.floor(altitudes.length / 2)] : null,
    newestEpoch: newest,
  };
}
