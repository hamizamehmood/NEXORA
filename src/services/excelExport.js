/**
 * Live NEXORA Excel (.xlsx) generator & natural-language time/domain request detector.
 * Fetches real data directly from NIST NVD, CISA KEV, FIRST EPSS, CelesTrak, NOAA, and Open-Meteo.
 */
import { fetchRecentCves } from './api/nvd.js';
import { fetchKevCatalog } from './api/kev.js';
import { fetchEpssFor } from './api/epss.js';
import { fetchSatelliteGroup } from './api/celestrak.js';
import { DEFAULT_STATION_ID, fetchStationConditions, fetchStations } from './api/noaaTides.js';
import { fetchMarineConditions } from './api/openMeteoMarine.js';
import { propagate } from '../utils/orbit.js';
import { parseUtc } from '../utils/format.js';

function autoWidth(rows) {
  if (!rows.length) return [];
  const keys = Object.keys(rows[0]);
  return keys.map((key) => {
    const maxLen = Math.min(
      52,
      Math.max(
        key.length + 2,
        ...rows.slice(0, 60).map((r) => String(r[key] ?? '').length + 2),
      ),
    );
    return { wch: maxLen };
  });
}

function appendSheet(XLSX, wb, name, rows) {
  const safeRows = rows.length ? rows : [{ Notice: 'No records returned for this window.' }];
  const ws = XLSX.utils.json_to_sheet(safeRows);
  ws['!cols'] = autoWidth(safeRows);
  XLSX.utils.book_append_sheet(wb, ws, name.slice(0, 31));
}

function isoDate(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  return String(value).replace('T', ' ').slice(0, 19);
}

/**
 * Detects whether the user is requesting an Excel export or time-range/today's dataset.
 * Works with English and Roman Urdu prompts.
 */
export function detectExportRequest(text) {
  const q = (text || '').toLowerCase();

  const wantsExcel = /\b(excel|xlsx|xls|spreadsheet|sheet|csv|export|download|report|file)\b/.test(q);
  const wantsTimeData =
    /\b(today|today's|todays|aaj|latest|recent|last\s+\d+|past\s+\d+|this week|this month|24\s*h|24\s*hours|7\s*days|14\s*days|30\s*days|din|hafta|mahina|time duration|duration)\b/.test(
      q,
    );
  const asksForData = /\b(data|records|list|vulnerabilities|cves|kev|satellites|tides|waves|readings|all data|sara data|detail|details)\b/.test(
    q,
  );

  const shouldExport = wantsExcel || (wantsTimeData && asksForData);
  if (!shouldExport) return null;

  // Detect domains
  const hasCyber = /\b(cyber|cve|kev|epss|nist|cisa|flaw|vulnerab|ransomware|attack|hack|security)\b/.test(q);
  const hasSpace = /\b(space|satellite|orbit|iss|celestrak|leo|geo|launch|spacecraft)\b/.test(q);
  const hasOcean = /\b(ocean|tide|wave|water|noaa|coast|sea|marine|surge|swell|beach|harbour|harbor)\b/.test(q);
  const hasAll = /\b(all\s*3|all\s*domains|all\s*data|three\s*domains|3no|teeno|everything|combined)\b/.test(q);

  let domains = [];
  if (hasAll || (!hasCyber && !hasSpace && !hasOcean)) {
    domains = ['cyber', 'space', 'ocean'];
  } else {
    if (hasCyber) domains.push('cyber');
    if (hasSpace) domains.push('space');
    if (hasOcean) domains.push('ocean');
  }

  // Detect duration in days
  let days = 7;
  let durationLabel = 'Last 7 Days';

  const customDays = q.match(/(?:last|past|pichle|pichlay)\s+(\d{1,3})\s*(?:day|days|din)/);
  const customHours = q.match(/(?:last|past)\s+(\d{1,3})\s*(?:hour|hours|hr|hrs|h)/);

  if (/\b(today|today's|todays|aaj|24\s*h|24\s*hours)\b/.test(q)) {
    days = 1;
    durationLabel = 'Today (Last 24 Hours)';
  } else if (customDays) {
    days = Math.max(1, Math.min(365, Number(customDays[1])));
    durationLabel = `Last ${days} Days`;
  } else if (customHours) {
    const hrs = Math.max(1, Number(customHours[1]));
    days = Math.max(1, Math.ceil(hrs / 24));
    durationLabel = `Last ${hrs} Hours`;
  } else if (/\b(this week|7\s*days|weekly|hafta)\b/.test(q)) {
    days = 7;
    durationLabel = 'Last 7 Days';
  } else if (/\b(14\s*days|2\s*weeks|fortnight)\b/.test(q)) {
    days = 14;
    durationLabel = 'Last 14 Days';
  } else if (/\b(this month|30\s*days|monthly|mahina)\b/.test(q)) {
    days = 30;
    durationLabel = 'Last 30 Days';
  } else if (/\b(90\s*days|3\s*months|quarter)\b/.test(q)) {
    days = 90;
    durationLabel = 'Last 90 Days';
  } else if (/\b(year|12\s*months|365\s*days|annual)\b/.test(q)) {
    days = 365;
    durationLabel = 'Last 12 Months';
  } else if (/\blatest\b/.test(q)) {
    days = 3;
    durationLabel = 'Latest (Last 3 Days)';
  }

  return { domains, days, durationLabel };
}

/**
 * Fetches live data for the chosen domains + time window, generates a styled .xlsx workbook,
 * triggers browser download, and returns metadata for rendering inside chat.
 */
export async function generateIntelligenceExcel({
  domains = ['cyber', 'space', 'ocean'],
  days = 7,
  durationLabel = 'Last 7 Days',
  stationId = DEFAULT_STATION_ID,
  autoDownload = true,
} = {}) {
  const XLSX = await import('xlsx');
  const wb = XLSX.utils.book_new();
  const generatedAt = new Date();
  const summaryRows = [];
  const sheetList = [];
  const highlights = [];
  let totalRows = 0;

  // 1. CYBER
  if (domains.includes('cyber')) {
    const nvdDays = Math.min(days, 30);
    const [cveRes, kevRes] = await Promise.allSettled([
      fetchRecentCves({ days: nvdDays, sample: 400 }),
      fetchKevCatalog(),
    ]);

    const cves = cveRes.status === 'fulfilled' ? cveRes.value.cves || [] : [];
    const totalWindowCves = cveRes.status === 'fulfilled' ? cveRes.value.total : cves.length;
    const kevCatalog = kevRes.status === 'fulfilled' ? kevRes.value : null;

    // Fetch EPSS scores for top 120 CVEs
    let epssMap = new Map();
    if (cves.length) {
      try {
        epssMap = await fetchEpssFor(cves.slice(0, 120).map((c) => c.id));
      } catch {
        // non-blocking
      }
    }

    const cveRows = cves.map((c) => {
      const epss = epssMap.get(c.id);
      return {
        'Flaw ID (CVE)': c.id,
        'Severity': c.severity,
        'Danger Score (0-10)': c.score ?? 'Unscored',
        '30-Day Attack Chance (%)': epss ? Number((epss.epss * 100).toFixed(2)) : '',
        'In CISA Active Attacks?': c.inKev ? 'YES' : 'No',
        'Vendors': c.vendors?.join(', ') || 'Not specified',
        'Attack Vector': c.attackVector || '',
        'Weakness (CWE)': c.cwes?.join(', ') || '',
        'Published (UTC)': isoDate(c.published),
        'Plain Description': c.description,
      };
    });

    appendSheet(XLSX, wb, 'Cyber_New_CVEs', cveRows);
    sheetList.push({ name: 'Cyber_New_CVEs', rows: cveRows.length });
    totalRows += cveRows.length;

    const cutoffMs = generatedAt.getTime() - days * 86400000;
    const allKev = kevCatalog?.vulnerabilities || [];
    let filteredKev = allKev.filter((v) => {
      const d = parseUtc(v.dateAdded);
      return d && d.getTime() >= cutoffMs;
    });
    const kevNote = filteredKev.length
      ? `Added in ${durationLabel}`
      : `0 added in exact ${durationLabel}; showing latest 50 CISA KEV entries`;
    if (!filteredKev.length) filteredKev = allKev.slice(0, 50);

    const kevRows = filteredKev.map((v) => ({
      'Flaw ID (CVE)': v.id,
      'Vendor': v.vendor,
      'Product': v.product,
      'Vulnerability Name': v.name,
      'Ransomware Linked?': v.ransomware ? 'Known' : 'Unknown',
      'Date Added to CISA': v.dateAdded,
      'Patch Due Date': v.dueDate,
      'Required Action': v.requiredAction,
      'Description': v.description,
    }));

    appendSheet(XLSX, wb, 'Cyber_CISA_Attacks', kevRows);
    sheetList.push({ name: 'Cyber_CISA_Attacks', rows: kevRows.length });
    totalRows += kevRows.length;

    const critCount = cves.filter((c) => c.severity === 'CRITICAL').length;
    summaryRows.push({
      Division: 'Cyber',
      Source: 'NIST NVD + CISA KEV + FIRST EPSS',
      Window: `${durationLabel} (NVD window ${nvdDays}d)`,
      'Records Exported': cveRows.length + kevRows.length,
      'Key Highlight': `${totalWindowCves} total CVEs published (${critCount} Critical in sample); ${kevRows.length} CISA KEV records (${kevNote})`,
    });
    highlights.push(`Cyber: ${cveRows.length} newest CVEs (${critCount} Critical) + ${kevRows.length} CISA active-attack records`);
  }

  // 2. SPACE
  if (domains.includes('space')) {
    const [stationsRes, recentRes] = await Promise.allSettled([
      fetchSatelliteGroup('stations'),
      fetchSatelliteGroup('last-30-days'),
    ]);

    const nowDate = new Date();
    const stations = stationsRes.status === 'fulfilled' ? stationsRes.value : [];
    const recent = recentRes.status === 'fulfilled' ? recentRes.value : [];

    const toSatRow = (s) => {
      const pos = propagate(s, nowDate);
      return {
        'Spacecraft Name': s.name,
        'NORAD ID': s.id,
        'Intl Designator': s.intlDesignator || '',
        'Owner Country / Operator': s.owner || 'Unlisted',
        'World Region': s.region || '',
        'Orbit Zone': s.orbit.orbitClass,
        'Launch Date': s.launchDate || s.launchYear || '',
        'Live Latitude (°)': pos ? Number(pos.lat.toFixed(3)) : '',
        'Live Longitude (°)': pos ? Number(pos.lon.toFixed(3)) : '',
        'Live Altitude (km)': pos ? Number(pos.altitude.toFixed(1)) : Number(s.orbit.meanAltitude.toFixed(1)),
        'Live Speed (km/h)': pos ? Math.round(pos.velocity * 3600) : '',
        'Orbit Tilt (°)': Number(s.orbit.inclination.toFixed(2)),
        'One Lap (min)': Number(s.orbit.period.toFixed(1)),
        'Perigee (km)': Math.round(s.orbit.perigee),
        'Apogee (km)': Math.round(s.orbit.apogee),
        'Orbit Element Epoch': s.EPOCH || '',
      };
    };

    const stationRows = stations.map(toSatRow);
    const cutoffMs = generatedAt.getTime() - days * 86400000;
    const recentFiltered =
      days < 30
        ? recent.filter((s) => {
            const d = s.launchDate ? parseUtc(s.launchDate) : null;
            return !d || d.getTime() >= cutoffMs;
          })
        : recent;
    const recentRows = (recentFiltered.length ? recentFiltered : recent).map(toSatRow);

    appendSheet(XLSX, wb, 'Space_Stations_Live', stationRows);
    sheetList.push({ name: 'Space_Stations_Live', rows: stationRows.length });
    totalRows += stationRows.length;

    appendSheet(XLSX, wb, 'Space_Recent_Launches', recentRows);
    sheetList.push({ name: 'Space_Recent_Launches', rows: recentRows.length });
    totalRows += recentRows.length;

    const iss = stations.find((s) => s.id === 25544);
    const issPos = iss ? propagate(iss, nowDate) : null;
    summaryRows.push({
      Division: 'Space',
      Source: 'CelesTrak GP + SATCAT Registry',
      Window: `${durationLabel} (live snapshot)`,
      'Records Exported': stationRows.length + recentRows.length,
      'Key Highlight': issPos
        ? `ISS live at ${issPos.lat.toFixed(2)}°, ${issPos.lon.toFixed(2)}° (${Math.round(issPos.altitude)} km); ${recentRows.length} recent launches`
        : `${stationRows.length} stations + ${recentRows.length} recent orbital launches`,
    });
    highlights.push(`Space: ${stationRows.length} live space stations + ${recentRows.length} recent launches with live coordinates & owner countries`);
  }

  // 3. OCEAN
  if (domains.includes('ocean')) {
    const stationsList = await fetchStations().catch(() => []);
    const targetStation =
      stationsList.find((s) => s.id === stationId) ||
      stationsList.find((s) => s.id === DEFAULT_STATION_ID) ||
      stationsList[0] || {
        id: DEFAULT_STATION_ID,
        name: 'San Francisco, CA',
        state: 'CA',
        lat: 37.806,
        lng: -122.465,
        tidal: true,
        greatLakes: false,
      };

    const [condRes, marineRes] = await Promise.allSettled([
      fetchStationConditions(targetStation),
      fetchMarineConditions(targetStation.lat, targetStation.lng),
    ]);

    const cond = condRes.status === 'fulfilled' ? condRes.value : null;
    const marine = marineRes.status === 'fulfilled' ? marineRes.value : null;

    const waterRows = (cond?.observed || []).map((pt) => ({
      'Station Name': targetStation.name,
      'Station ID': targetStation.id,
      'Timestamp (UTC)': isoDate(pt.t),
      'Measured Water Level (m)': Number(pt.v.toFixed(3)),
      'Reference Datum': cond?.datum || 'MLLW',
    }));

    const tideRows = (cond?.extremes || []).map((e) => ({
      'Station Name': targetStation.name,
      'Tide Type': e.type,
      'Timestamp (UTC)': isoDate(e.t),
      'Predicted Height (m)': Number(e.v.toFixed(3)),
      'Reference Datum': cond?.datum || 'MLLW',
    }));

    const waveRows = (marine?.hourly || []).map((h) => ({
      'Station Reference': targetStation.name,
      'Timestamp (UTC)': isoDate(h.t),
      'Wave Height (m)': h.wave_height ?? '',
      'Wave Period (s)': h.wave_period ?? '',
      'Wave Direction (°)': h.wave_direction ?? '',
      'Swell Height (m)': h.swell_wave_height ?? '',
      'Sea Surface Temp (°C)': h.sea_surface_temperature ?? '',
    }));

    appendSheet(XLSX, wb, 'Ocean_Water_Levels', waterRows);
    sheetList.push({ name: 'Ocean_Water_Levels', rows: waterRows.length });
    totalRows += waterRows.length;

    appendSheet(XLSX, wb, 'Ocean_Upcoming_Tides', tideRows);
    sheetList.push({ name: 'Ocean_Upcoming_Tides', rows: tideRows.length });
    totalRows += tideRows.length;

    appendSheet(XLSX, wb, 'Ocean_Marine_Waves', waveRows);
    sheetList.push({ name: 'Ocean_Marine_Waves', rows: waveRows.length });
    totalRows += waveRows.length;

    summaryRows.push({
      Division: 'Ocean',
      Source: 'NOAA CO-OPS + Open-Meteo Marine',
      Window: `${durationLabel} (48h sensor log + 72h forecast)`,
      'Records Exported': waterRows.length + tideRows.length + waveRows.length,
      'Key Highlight': cond?.waterLevel
        ? `${targetStation.name}: ${cond.waterLevel.v.toFixed(2)} m latest water level; ${stationsList.length} US stations active`
        : `${targetStation.name} tide & offshore wave telemetry`,
    });
    highlights.push(
      `Ocean: ${waterRows.length} measured water readings, ${tideRows.length} tide peaks & ${waveRows.length} hourly marine wave rows (${targetStation.name})`,
    );
  }

  // Insert Executive Summary sheet at the very front
  const metaHeader = [
    {
      Division: 'NEXORA REPORT',
      Source: '100% Live Public APIs',
      Window: durationLabel,
      'Records Exported': totalRows,
      'Key Highlight': `Generated ${isoDate(generatedAt)}`,
    },
    ...summaryRows,
  ];
  const summarySheet = XLSX.utils.json_to_sheet(metaHeader);
  summarySheet['!cols'] = autoWidth(metaHeader);
  XLSX.utils.book_append_sheet(wb, summarySheet, 'NEXORA_Summary');
  // Move NEXORA_Summary to first tab
  wb.SheetNames.unshift(wb.SheetNames.pop());

  const dateStamp = generatedAt.toISOString().slice(0, 10);
  const domainTag = domains.length === 3 ? 'All_Domains' : domains.map((d) => d[0].toUpperCase() + d.slice(1)).join('_');
  const durationTag = durationLabel.replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');
  const filename = `NEXORA_${domainTag}_${durationTag}_${dateStamp}.xlsx`;

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const downloadUrl = URL.createObjectURL(blob);

  if (autoDownload && typeof document !== 'undefined') {
    const a = document.createElement('a');
    a.href = downloadUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
  }

  return {
    filename,
    downloadUrl,
    totalRows,
    sheets: [{ name: 'NEXORA_Summary', rows: metaHeader.length }, ...sheetList],
    durationLabel,
    domains,
    highlights,
    generatedAt: generatedAt.toISOString(),
  };
}
