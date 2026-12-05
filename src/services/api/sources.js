/**
 * Registry of every third-party API NEXORA calls directly from the browser.
 * All of them are keyless and serve CORS headers, so no backend or proxy is
 * involved.
 */
export const API_SOURCES = {
  nvd: {
    id: 'nvd',
    name: 'NIST NVD CVE API 2.0',
    provider: 'National Institute of Standards and Technology',
    division: 'cyber',
    baseUrl: 'https://services.nvd.nist.gov/rest/json/cves/2.0',
    docs: 'https://nvd.nist.gov/developers/vulnerabilities',
    description: 'Authoritative catalogue of published CVE records with CVSS severity, weaknesses and references.',
    probe: { url: 'https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2021-44228' },
    minGapMs: 6500,
  },
  kev: {
    id: 'kev',
    name: 'CISA Known Exploited Vulnerabilities',
    provider: 'CISA (official cisagov/kev-data GitHub mirror)',
    division: 'cyber',
    baseUrl: 'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json',
    docs: 'https://www.cisa.gov/known-exploited-vulnerabilities-catalog',
    description: 'Vulnerabilities confirmed to be exploited in the wild, with remediation due dates.',
    probe: {
      url: 'https://raw.githubusercontent.com/cisagov/kev-data/main/known_exploited_vulnerabilities.json',
      method: 'HEAD',
    },
  },
  epss: {
    id: 'epss',
    name: 'FIRST EPSS API',
    provider: 'Forum of Incident Response and Security Teams',
    division: 'cyber',
    baseUrl: 'https://api.first.org/data/v1/epss',
    docs: 'https://www.first.org/epss/api',
    description: 'Exploit Prediction Scoring System: daily probability that a CVE will be exploited in the next 30 days.',
    probe: { url: 'https://api.first.org/data/v1/epss?limit=1' },
  },
  celestrak: {
    id: 'celestrak',
    name: 'CelesTrak GP Element Sets',
    provider: 'CelesTrak',
    division: 'space',
    baseUrl: 'https://celestrak.org/NORAD/elements/gp.php',
    docs: 'https://celestrak.org/NORAD/documentation/gp-data-formats.php',
    description: 'General perturbations orbital elements for active satellites, stations and debris.',
    probe: { url: 'https://celestrak.org/NORAD/elements/gp.php?CATNR=25544&FORMAT=json' },
    // CelesTrak updates GP data every 2 hours and asks clients not to re-download faster.
    minIntervalMs: 2 * 60 * 60 * 1000,
  },
  noaaTides: {
    id: 'noaaTides',
    name: 'NOAA CO-OPS Data API',
    provider: 'NOAA Center for Operational Oceanographic Products and Services',
    division: 'ocean',
    baseUrl: 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter',
    docs: 'https://api.tidesandcurrents.noaa.gov/api/prod/',
    description: 'Observed water levels, tide predictions, water temperature and meteorology from coastal stations.',
    probe: {
      url: 'https://api.tidesandcurrents.noaa.gov/api/prod/datagetter?date=latest&station=9414290&product=water_level&datum=MLLW&units=metric&time_zone=gmt&format=json&application=NEXORA_Intelligence',
    },
  },
  noaaMeta: {
    id: 'noaaMeta',
    name: 'NOAA CO-OPS Metadata API',
    provider: 'NOAA Center for Operational Oceanographic Products and Services',
    division: 'ocean',
    baseUrl: 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi',
    docs: 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/',
    description: 'Directory of active water level stations with coordinates.',
    probe: { url: 'https://api.tidesandcurrents.noaa.gov/mdapi/prod/webapi/stations/9414290.json' },
  },
  openMeteoMarine: {
    id: 'openMeteoMarine',
    name: 'Open-Meteo Marine API',
    provider: 'Open-Meteo',
    division: 'ocean',
    baseUrl: 'https://marine-api.open-meteo.com/v1/marine',
    docs: 'https://open-meteo.com/en/docs/marine-weather-api',
    description: 'Wave height, period, direction, swell and sea surface temperature forecasts.',
    probe: { url: 'https://marine-api.open-meteo.com/v1/marine?latitude=37.8&longitude=-122.6&current=wave_height' },
  },
};

export const SOURCE_LIST = Object.values(API_SOURCES);

export const DIVISIONS = {
  cyber: {
    id: 'cyber',
    name: 'Cyber Intelligence',
    short: 'Cyber',
    path: '/dashboard/cyber',
    tagline: 'Vulnerability exposure, active exploitation and exploit likelihood.',
  },
  space: {
    id: 'space',
    name: 'Space Intelligence',
    short: 'Space',
    path: '/dashboard/space',
    tagline: 'Orbital catalogue analytics and live satellite tracking.',
  },
  ocean: {
    id: 'ocean',
    name: 'Ocean Intelligence',
    short: 'Ocean',
    path: '/dashboard/ocean',
    tagline: 'Coastal water levels, tides and marine conditions.',
  },
};
