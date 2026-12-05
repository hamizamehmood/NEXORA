import { parseUtc } from './format.js';

const MU = 398600.4418; // km^3/s^2
const EARTH_RADIUS = 6378.137; // km
const J2 = 1.08262668e-3;
const DEG = Math.PI / 180;
const TWO_PI = Math.PI * 2;

/** Orbital characteristics derived from a CelesTrak OMM/GP record. */
export function deriveOrbit(gp) {
  const meanMotion = Number(gp.MEAN_MOTION);
  const e = Number(gp.ECCENTRICITY) || 0;
  const n = (meanMotion * TWO_PI) / 86400;
  const a = Math.cbrt(MU / (n * n));
  const apogee = a * (1 + e) - EARTH_RADIUS;
  const perigee = a * (1 - e) - EARTH_RADIUS;
  const period = meanMotion > 0 ? 1440 / meanMotion : null;
  const inclination = Number(gp.INCLINATION);
  return {
    semiMajorAxis: a,
    apogee,
    perigee,
    meanAltitude: (apogee + perigee) / 2,
    period,
    inclination,
    eccentricity: e,
    orbitClass: classifyOrbit({ apogee, perigee, period, e, inclination }),
  };
}

export function classifyOrbit({ apogee, perigee, period, e, inclination }) {
  if (period && period > 1420 && period < 1460 && e < 0.05) {
    return inclination < 15 ? 'GEO' : 'GSO';
  }
  if (e > 0.25) return 'HEO';
  if (apogee < 2000) return 'LEO';
  if (perigee < 35000) return 'MEO';
  return 'High';
}

export function launchYear(objectId) {
  const match = /^(\d{4})-/.exec(objectId || '');
  return match ? Number(match[1]) : null;
}

function julianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

function gmst(date) {
  const jd = julianDate(date);
  const t = (jd - 2451545.0) / 36525;
  let theta =
    280.46061837 + 360.98564736629 * (jd - 2451545.0) + 0.000387933 * t * t - (t * t * t) / 38710000;
  theta = ((theta % 360) + 360) % 360;
  return theta * DEG;
}

function solveKepler(M, e) {
  let E = e < 0.8 ? M : Math.PI;
  for (let i = 0; i < 30; i += 1) {
    const delta = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
    E -= delta;
    if (Math.abs(delta) < 1e-10) break;
  }
  return E;
}

/**
 * Approximate position from GP mean elements using two-body motion with J2
 * secular drift of the node and perigee. Good to tens of kilometres near the
 * element epoch; it is not a substitute for SGP4.
 */
export function propagate(gp, date = new Date()) {
  const epoch = parseUtc(gp.EPOCH);
  if (!epoch) return null;
  const e = Number(gp.ECCENTRICITY) || 0;
  const i = Number(gp.INCLINATION) * DEG;
  const n = (Number(gp.MEAN_MOTION) * TWO_PI) / 86400;
  if (!n) return null;
  const a = Math.cbrt(MU / (n * n));
  const p = a * (1 - e * e);
  const dt = (date.getTime() - epoch.getTime()) / 1000;
  const j2Factor = 1.5 * n * J2 * (EARTH_RADIUS / p) ** 2;

  const raan = Number(gp.RA_OF_ASC_NODE) * DEG - j2Factor * Math.cos(i) * dt;
  const argp = Number(gp.ARG_OF_PERICENTER) * DEG + 0.5 * j2Factor * (5 * Math.cos(i) ** 2 - 1) * dt;
  const M = (((Number(gp.MEAN_ANOMALY) * DEG + n * dt) % TWO_PI) + TWO_PI) % TWO_PI;

  const E = solveKepler(M, e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2));
  const r = a * (1 - e * Math.cos(E));
  const u = argp + nu;

  const x = r * (Math.cos(raan) * Math.cos(u) - Math.sin(raan) * Math.sin(u) * Math.cos(i));
  const y = r * (Math.sin(raan) * Math.cos(u) + Math.cos(raan) * Math.sin(u) * Math.cos(i));
  const z = r * Math.sin(u) * Math.sin(i);

  let lon = Math.atan2(y, x) - gmst(date);
  lon = ((((lon + Math.PI) % TWO_PI) + TWO_PI) % TWO_PI) - Math.PI;
  const lat = Math.atan2(z, Math.sqrt(x * x + y * y));

  return {
    lat: lat / DEG,
    lon: lon / DEG,
    altitude: r - EARTH_RADIUS,
    velocity: Math.sqrt(MU * (2 / r - 1 / a)),
    epochAgeHours: dt / 3600,
  };
}

/** Ground track sampled over the given window, split where it wraps the antimeridian. */
export function groundTrack(gp, start = new Date(), minutes = 95, stepMinutes = 1) {
  const segments = [[]];
  let prevLon = null;
  for (let m = 0; m <= minutes; m += stepMinutes) {
    const pos = propagate(gp, new Date(start.getTime() + m * 60000));
    if (!pos) continue;
    if (prevLon != null && Math.abs(pos.lon - prevLon) > 180) segments.push([]);
    segments[segments.length - 1].push({ x: pos.lon, y: pos.lat });
    prevLon = pos.lon;
  }
  return segments.filter((s) => s.length > 1);
}
