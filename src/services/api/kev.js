import { fetchJson } from './http.js';
import { API_SOURCES } from './sources.js';
import { countBy, parseUtc, topEntries } from '../../utils/format.js';
import { presentGeo, vendorGeo } from '../../utils/geo.js';

const SOURCE = 'kev';

export async function fetchKevCatalog({ force = false } = {}) {
  const raw = await fetchJson(API_SOURCES.kev.baseUrl, { sourceId: SOURCE, force });
  const vulnerabilities = (raw.vulnerabilities || [])
    .map((v) => ({
      id: v.cveID,
      vendor: v.vendorProject,
      product: v.product,
      name: v.vulnerabilityName,
      dateAdded: v.dateAdded,
      description: v.shortDescription,
      requiredAction: v.requiredAction,
      dueDate: v.dueDate,
      ransomware: v.knownRansomwareCampaignUse === 'Known',
      cwes: v.cwes || [],
    }))
    .sort((a, b) => (a.dateAdded < b.dateAdded ? 1 : a.dateAdded > b.dateAdded ? -1 : a.id < b.id ? 1 : -1));
  return {
    title: raw.title,
    catalogVersion: raw.catalogVersion,
    dateReleased: raw.dateReleased,
    count: raw.count ?? vulnerabilities.length,
    vulnerabilities,
  };
}

function monthKey(date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

export function summarizeKev(catalog, now = new Date()) {
  const list = catalog.vulnerabilities;
  const day = 86400000;
  const within = (days) => list.filter((v) => now - parseUtc(v.dateAdded) <= days * day).length;
  const today = now.toISOString().slice(0, 10);

  const months = [];
  for (let i = 11; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(monthKey(d));
  }
  const monthly = Object.fromEntries(months.map((m) => [m, 0]));
  for (const v of list) {
    const key = v.dateAdded?.slice(0, 7);
    if (key in monthly) monthly[key] += 1;
  }

  const recentWindow = list.filter((v) => now - parseUtc(v.dateAdded) <= 365 * day);

  return {
    total: catalog.count,
    added7d: within(7),
    added30d: within(30),
    added365d: recentWindow.length,
    ransomware: list.filter((v) => v.ransomware).length,
    openDeadlines: list.filter((v) => v.dueDate >= today).length,
    monthly,
    topVendors: topEntries(countBy(recentWindow, (v) => v.vendor), 10),
    topVendorsAllTime: topEntries(countBy(list, (v) => v.vendor), 10),
    topCwes: topEntries(
      countBy(
        recentWindow.flatMap((v) => v.cwes),
        (c) => c,
      ),
      8,
    ),
    countries: presentGeo(topEntries(countBy(recentWindow, (v) => vendorGeo(v.vendor).country), 10)),
    regions: presentGeo(topEntries(countBy(recentWindow, (v) => vendorGeo(v.vendor).region), 8)),
  };
}
