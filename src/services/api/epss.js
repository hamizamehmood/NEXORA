import { buildUrl, fetchJson } from './http.js';
import { API_SOURCES } from './sources.js';

const BASE = API_SOURCES.epss.baseUrl;
const SOURCE = 'epss';
const BATCH = 60;

function normalize(row) {
  return {
    id: row.cve,
    epss: Number(row.epss),
    percentile: Number(row.percentile),
    date: row.date,
  };
}

const HIGH_RISK_THRESHOLD = 0.95;

/**
 * Highest-probability CVEs. The API does not honour `order`, so high-risk rows
 * are filtered server-side with `epss-gt` and ranked here.
 */
export async function fetchTopEpss({ limit = 25, force = false } = {}) {
  const [highRisk, all] = await Promise.all([
    fetchJson(buildUrl(BASE, { 'epss-gt': HIGH_RISK_THRESHOLD, limit: 2000 }), { sourceId: SOURCE, force }),
    fetchJson(buildUrl(BASE, { limit: 1 }), { sourceId: SOURCE, force }),
  ]);
  const items = (highRisk.data || [])
    .map(normalize)
    .sort((a, b) => b.epss - a.epss || b.percentile - a.percentile);
  return {
    total: all.total,
    highRiskCount: highRisk.total,
    highRiskThreshold: HIGH_RISK_THRESHOLD,
    scoreDate: all.data?.[0]?.date || items[0]?.date || null,
    items: items.slice(0, limit),
  };
}

/** EPSS scores for a list of CVE IDs, batched to keep URLs short. Returns a Map keyed by CVE. */
export async function fetchEpssFor(cveIds, { force = false } = {}) {
  const ids = [...new Set(cveIds.filter(Boolean))];
  const result = new Map();
  for (let i = 0; i < ids.length; i += BATCH) {
    const chunk = ids.slice(i, i + BATCH);
    const data = await fetchJson(buildUrl(BASE, { cve: chunk.join(','), limit: chunk.length }), {
      sourceId: SOURCE,
      force,
    });
    for (const row of data.data || []) result.set(row.cve, normalize(row));
  }
  return result;
}

export async function fetchEpssHistory(cveId, { force = false } = {}) {
  const data = await fetchJson(buildUrl(BASE, { cve: cveId, scope: 'time-series' }), {
    sourceId: SOURCE,
    force,
    retries: 1,
  });
  const row = data.data?.[0];
  if (!row) return null;
  const series = [normalize(row), ...(row['time-series'] || []).map((p) => normalize({ ...p, cve: cveId }))]
    .filter((p, idx, arr) => arr.findIndex((q) => q.date === p.date) === idx)
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  return { current: normalize(row), series };
}
