/**
 * Geographic labels for live records.
 * Satellite owners come from CelesTrak SATCAT codes.
 * Coastal regions come from NOAA station state and the Great Lakes flag.
 * Vendor countries are the headquarters of the company named in the CISA KEV
 * catalogue. They are not the country of the victim.
 */

const OWNERS = {
  US: ['United States', 'North America'],
  CA: ['Canada', 'North America'],
  MEX: ['Mexico', 'North America'],
  PRC: ['China', 'East Asia'],
  CHNZ: ['China', 'East Asia'],
  JPN: ['Japan', 'East Asia'],
  KOR: ['South Korea', 'East Asia'],
  SKOR: ['South Korea', 'East Asia'],
  NKOR: ['North Korea', 'East Asia'],
  TWN: ['Taiwan', 'East Asia'],
  AC: ['AsiaSat (Hong Kong)', 'East Asia'],
  CIS: ['Russia', 'Eurasia'],
  RU: ['Russia', 'Eurasia'],
  SU: ['Russia', 'Eurasia'],
  KAZ: ['Kazakhstan', 'Eurasia'],
  BLR: ['Belarus', 'Eurasia'],
  UKR: ['Ukraine', 'Europe'],
  ESA: ['European Space Agency', 'Europe'],
  EUTE: ['Eutelsat', 'Europe'],
  EUME: ['EUMETSAT', 'Europe'],
  SES: ['SES (Luxembourg)', 'Europe'],
  IM: ['Inmarsat', 'Europe'],
  FR: ['France', 'Europe'],
  FGER: ['France / Germany', 'Europe'],
  GER: ['Germany', 'Europe'],
  UK: ['United Kingdom', 'Europe'],
  IT: ['Italy', 'Europe'],
  SPN: ['Spain', 'Europe'],
  NETH: ['Netherlands', 'Europe'],
  BEL: ['Belgium', 'Europe'],
  LUXE: ['Luxembourg', 'Europe'],
  NOR: ['Norway', 'Europe'],
  SWED: ['Sweden', 'Europe'],
  DEN: ['Denmark', 'Europe'],
  FIN: ['Finland', 'Europe'],
  SWTZ: ['Switzerland', 'Europe'],
  AUST: ['Austria', 'Europe'],
  CZE: ['Czechia', 'Europe'],
  POL: ['Poland', 'Europe'],
  HUN: ['Hungary', 'Europe'],
  GRSA: ['Greece', 'Europe'],
  PORT: ['Portugal', 'Europe'],
  IRL: ['Ireland', 'Europe'],
  IND: ['India', 'South Asia'],
  PAK: ['Pakistan', 'South Asia'],
  BGD: ['Bangladesh', 'South Asia'],
  RP: ['Philippines', 'Southeast Asia'],
  SING: ['Singapore', 'Southeast Asia'],
  MALA: ['Malaysia', 'Southeast Asia'],
  THAI: ['Thailand', 'Southeast Asia'],
  INDO: ['Indonesia', 'Southeast Asia'],
  VTNM: ['Vietnam', 'Southeast Asia'],
  ISRA: ['Israel', 'Middle East'],
  SAUD: ['Saudi Arabia', 'Middle East'],
  UAE: ['United Arab Emirates', 'Middle East'],
  TURK: ['Türkiye', 'Middle East'],
  IRAN: ['Iran', 'Middle East'],
  QAT: ['Qatar', 'Middle East'],
  AB: ['Arabsat', 'Middle East'],
  BRAZ: ['Brazil', 'South America'],
  ARGN: ['Argentina', 'South America'],
  CHLE: ['Chile', 'South America'],
  COL: ['Colombia', 'South America'],
  PER: ['Peru', 'South America'],
  VENZ: ['Venezuela', 'South America'],
  BOL: ['Bolivia', 'South America'],
  EGYP: ['Egypt', 'Africa'],
  NIG: ['Nigeria', 'Africa'],
  SAFR: ['South Africa', 'Africa'],
  ALG: ['Algeria', 'Africa'],
  KEN: ['Kenya', 'Africa'],
  AGO: ['Angola', 'Africa'],
  ETH: ['Ethiopia', 'Africa'],
  MOR: ['Morocco', 'Africa'],
  AUS: ['Australia', 'Oceania'],
  NZ: ['New Zealand', 'Oceania'],
  ISS: ['ISS partners', 'International'],
  ITSO: ['Intelsat', 'International'],
  GLOB: ['Globalstar', 'International'],
  ORB: ['Orbcomm', 'North America'],
  TBD: ['Not yet assigned', 'Unassigned'],
  N: ['Not yet assigned', 'Unassigned'],
};

export function ownerGeo(code) {
  if (!code) return { code: null, name: 'Unlisted', region: 'Unlisted' };
  const known = OWNERS[code];
  if (known) return { code, name: known[0], region: known[1] };
  return { code, name: code, region: 'Other' };
}

export const COASTS = [
  { id: 'pacific', name: 'US Pacific', states: ['CA', 'OR', 'WA'] },
  { id: 'alaska', name: 'Alaska', states: ['AK'] },
  { id: 'pacific-islands', name: 'Hawaii & Pacific islands', states: ['HI', 'GU', 'AS', 'MP'] },
  { id: 'gulf', name: 'Gulf of Mexico', states: ['TX', 'LA', 'MS', 'AL'] },
  { id: 'southeast', name: 'US Southeast', states: ['FL', 'GA', 'SC', 'NC'] },
  { id: 'atlantic', name: 'US Atlantic', states: ['ME', 'NH', 'MA', 'RI', 'CT', 'NY', 'NJ', 'DE', 'MD', 'VA'] },
  { id: 'great-lakes', name: 'Great Lakes', states: [] },
  { id: 'caribbean', name: 'Caribbean', states: ['PR', 'VI'] },
  { id: 'other', name: 'Other & inland', states: [] },
];

export function stationCoast(station) {
  if (!station) return COASTS[COASTS.length - 1];
  if (station.greatLakes) return COASTS.find((c) => c.id === 'great-lakes');
  return COASTS.find((c) => c.states.includes(station.state)) || COASTS.find((c) => c.id === 'other');
}

export function countByCoast(stations) {
  const counts = new Map(COASTS.map((c) => [c.id, 0]));
  for (const station of stations) {
    const coast = stationCoast(station);
    counts.set(coast.id, counts.get(coast.id) + 1);
  }
  return COASTS.map((c) => ({ ...c, count: counts.get(c.id) })).filter((c) => c.count > 0);
}

/** Headquarters country for vendors that recur in the CISA KEV catalogue. */
const VENDORS = {
  microsoft: ['United States', 'North America'],
  apple: ['United States', 'North America'],
  google: ['United States', 'North America'],
  alphabet: ['United States', 'North America'],
  cisco: ['United States', 'North America'],
  adobe: ['United States', 'North America'],
  oracle: ['United States', 'North America'],
  vmware: ['United States', 'North America'],
  broadcom: ['United States', 'North America'],
  'palo alto networks': ['United States', 'North America'],
  fortinet: ['United States', 'North America'],
  ivanti: ['United States', 'North America'],
  citrix: ['United States', 'North America'],
  'cloud software group': ['United States', 'North America'],
  f5: ['United States', 'North America'],
  'juniper networks': ['United States', 'North America'],
  juniper: ['United States', 'North America'],
  dell: ['United States', 'North America'],
  'hewlett packard enterprise': ['United States', 'North America'],
  'hp inc': ['United States', 'North America'],
  hp: ['United States', 'North America'],
  ibm: ['United States', 'North America'],
  intel: ['United States', 'North America'],
  qualcomm: ['United States', 'North America'],
  nvidia: ['United States', 'North America'],
  amazon: ['United States', 'North America'],
  aws: ['United States', 'North America'],
  meta: ['United States', 'North America'],
  facebook: ['United States', 'North America'],
  mozilla: ['United States', 'North America'],
  'red hat': ['United States', 'North America'],
  netgear: ['United States', 'North America'],
  sonicwall: ['United States', 'North America'],
  watchguard: ['United States', 'North America'],
  'progress software': ['United States', 'North America'],
  progress: ['United States', 'North America'],
  solarwinds: ['United States', 'North America'],
  connectwise: ['United States', 'North America'],
  kaseya: ['United States', 'North America'],
  'n-able': ['United States', 'North America'],
  gitlab: ['United States', 'North America'],
  apache: ['United States', 'North America'],
  synacor: ['United States', 'North America'],
  plex: ['United States', 'North America'],
  wordpress: ['United States', 'North America'],
  arista: ['United States', 'North America'],
  ubiquiti: ['United States', 'North America'],
  smartertools: ['United States', 'North America'],
  langflow: ['United States', 'North America'],
  berriai: ['United States', 'North America'],
  mitel: ['Canada', 'North America'],
  sangoma: ['Canada', 'North America'],
  jfrog: ['Israel', 'Middle East'],
  mikrotik: ['Latvia', 'Europe'],
  danfoss: ['Denmark', 'Europe'],
  simplehelp: ['United Kingdom', 'Europe'],
  papercut: ['Australia', 'Oceania'],
  linux: ['Open source', 'International'],
  drupal: ['Open source', 'International'],
  atlassian: ['Australia', 'Oceania'],
  sap: ['Germany', 'Europe'],
  siemens: ['Germany', 'Europe'],
  'schneider electric': ['France', 'Europe'],
  schneider: ['France', 'Europe'],
  nokia: ['Finland', 'Europe'],
  ericsson: ['Sweden', 'Europe'],
  philips: ['Netherlands', 'Europe'],
  canonical: ['United Kingdom', 'Europe'],
  jetbrains: ['Czechia', 'Europe'],
  qnap: ['Taiwan', 'East Asia'],
  'd-link': ['Taiwan', 'East Asia'],
  dlink: ['Taiwan', 'East Asia'],
  zyxel: ['Taiwan', 'East Asia'],
  asus: ['Taiwan', 'East Asia'],
  acer: ['Taiwan', 'East Asia'],
  'tp-link': ['China', 'East Asia'],
  tplink: ['China', 'East Asia'],
  huawei: ['China', 'East Asia'],
  hikvision: ['China', 'East Asia'],
  dahua: ['China', 'East Asia'],
  xiaomi: ['China', 'East Asia'],
  tenda: ['China', 'East Asia'],
  totolink: ['China', 'East Asia'],
  zte: ['China', 'East Asia'],
  lenovo: ['China', 'East Asia'],
  samsung: ['South Korea', 'East Asia'],
  lg: ['South Korea', 'East Asia'],
  sony: ['Japan', 'East Asia'],
  'trend micro': ['Japan', 'East Asia'],
  ricoh: ['Japan', 'East Asia'],
  fujitsu: ['Japan', 'East Asia'],
  nec: ['Japan', 'East Asia'],
  'check point': ['Israel', 'Middle East'],
  cyberark: ['Israel', 'Middle East'],
  zoho: ['India', 'South Asia'],
  manageengine: ['India', 'South Asia'],
};

const VENDOR_KEYS = Object.keys(VENDORS).sort((a, b) => b.length - a.length);

const GEO_TAIL = new Set(['Other', 'Other vendors', 'Unlisted', 'Unassigned']);

/** Keeps unclassified buckets at the end so named countries lead the charts. */
export function presentGeo(entries) {
  return [...entries].sort((a, b) => Number(GEO_TAIL.has(a[0])) - Number(GEO_TAIL.has(b[0])) || b[1] - a[1]);
}

export function vendorGeo(vendor) {
  const key = String(vendor || '').trim().toLowerCase();
  if (!key) return { country: 'Unlisted', region: 'Unlisted' };
  if (VENDORS[key]) return { country: VENDORS[key][0], region: VENDORS[key][1] };
  const hit = VENDOR_KEYS.find((name) => key.startsWith(name));
  if (hit) return { country: VENDORS[hit][0], region: VENDORS[hit][1] };
  return { country: 'Other vendors', region: 'Other' };
}
