import { buildUrl, fetchJson } from './http.js';
import { API_SOURCES } from './sources.js';

const BASE = API_SOURCES.nvd.baseUrl;
const SOURCE = 'nvd';

/** NVD expects extended ISO-8601 without a zone designator, interpreted as UTC. */
function nvdDate(date) {
  return date.toISOString().slice(0, 23);
}

function pickMetric(metrics = {}) {
  const order = [
    ['cvssMetricV40', '4.0'],
    ['cvssMetricV31', '3.1'],
    ['cvssMetricV30', '3.0'],
    ['cvssMetricV2', '2.0'],
  ];
  for (const [key, version] of order) {
    const list = metrics[key];
    if (!list?.length) continue;
    const metric = list.find((m) => m.type === 'Primary') || list[0];
    const data = metric.cvssData || {};
    return {
      version,
      score: data.baseScore ?? null,
      severity: (data.baseSeverity || metric.baseSeverity || '').toUpperCase() || null,
      vector: data.vectorString || null,
      attackVector: data.attackVector || data.accessVector || null,
      source: metric.source,
    };
  }
  return null;
}

function extractVendors(cve) {
  const vendors = new Set();
  for (const affected of cve.affected || []) {
    for (const item of affected.affectedData || []) {
      if (item.vendor && item.vendor !== 'n/a') vendors.add(item.vendor);
    }
  }
  if (!vendors.size) {
    for (const config of cve.configurations || []) {
      for (const node of config.nodes || []) {
        for (const match of node.cpeMatch || []) {
          const vendor = match.criteria?.split(':')[3];
          if (vendor && vendor !== '*') vendors.add(vendor.replace(/_/g, ' '));
        }
      }
    }
  }
  return [...vendors];
}

export function normalizeCve(item) {
  const cve = item.cve;
  const metric = pickMetric(cve.metrics);
  const description = cve.descriptions?.find((d) => d.lang === 'en')?.value || '';
  const cwes = [];
  for (const weakness of cve.weaknesses || []) {
    for (const d of weakness.description || []) {
      if (/^CWE-\d+$/.test(d.value) && !cwes.includes(d.value)) cwes.push(d.value);
    }
  }
  return {
    id: cve.id,
    published: cve.published,
    lastModified: cve.lastModified,
    status: cve.vulnStatus,
    description,
    score: metric?.score ?? null,
    severity: metric?.severity || 'UNSCORED',
    cvssVersion: metric?.version || null,
    vector: metric?.vector || null,
    attackVector: metric?.attackVector || null,
    cwes,
    vendors: extractVendors(cve),
    references: (cve.references || []).map((r) => r.url),
    inKev: Boolean(cve.cisaExploitAdd),
    kevDateAdded: cve.cisaExploitAdd || null,
    kevAction: cve.cisaRequiredAction || null,
  };
}

/**
 * CVEs published within the last `days` days. Returns the newest `sample`
 * records (NVD orders results by publication, oldest first) plus the window total.
 */
export async function fetchRecentCves({ days = 7, sample = 400, force = false } = {}) {
  const hour = 3600000;
  const end = new Date(Math.ceil(Date.now() / hour) * hour);
  const start = new Date(end.getTime() - days * 86400000);
  const params = { pubStartDate: nvdDate(start), pubEndDate: nvdDate(end) };

  const first = await fetchJson(buildUrl(BASE, { ...params, resultsPerPage: sample, startIndex: 0 }), {
    sourceId: SOURCE,
    force,
  });
  let page = first;
  if (first.totalResults > sample) {
    page = await fetchJson(
      buildUrl(BASE, { ...params, resultsPerPage: sample, startIndex: first.totalResults - sample }),
      { sourceId: SOURCE, force },
    );
  }
  const cves = (page.vulnerabilities || [])
    .map(normalizeCve)
    .sort((a, b) => (a.published < b.published ? 1 : -1));
  return {
    total: page.totalResults ?? first.totalResults,
    windowStart: start.toISOString(),
    windowEnd: end.toISOString(),
    days,
    cves,
    generatedAt: page.timestamp,
  };
}

export async function fetchCveById(cveId, { force = false } = {}) {
  const data = await fetchJson(buildUrl(BASE, { cveId }), { sourceId: SOURCE, force, retries: 1 });
  const item = data.vulnerabilities?.[0];
  return item ? normalizeCve(item) : null;
}

export const SEVERITY_ORDER = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW', 'UNSCORED'];

export function summarizeCves(cves) {
  const severity = Object.fromEntries(SEVERITY_ORDER.map((s) => [s, 0]));
  let scoreSum = 0;
  let scored = 0;
  const vendors = new Map();
  const cwes = new Map();
  const attackVectors = new Map();
  for (const cve of cves) {
    const key = SEVERITY_ORDER.includes(cve.severity) ? cve.severity : cve.severity === 'NONE' ? 'LOW' : 'UNSCORED';
    severity[key] += 1;
    if (cve.score != null) {
      scoreSum += cve.score;
      scored += 1;
    }
    for (const v of cve.vendors) vendors.set(v, (vendors.get(v) || 0) + 1);
    for (const c of cve.cwes) cwes.set(c, (cwes.get(c) || 0) + 1);
    if (cve.attackVector) attackVectors.set(cve.attackVector, (attackVectors.get(cve.attackVector) || 0) + 1);
  }
  return {
    severity,
    averageScore: scored ? scoreSum / scored : null,
    scoredCount: scored,
    vendors,
    cwes,
    attackVectors,
    kevCount: cves.filter((c) => c.inKev).length,
  };
}
