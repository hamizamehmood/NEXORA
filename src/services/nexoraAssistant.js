/**
 * Domain-grounded NEXORA Intelligence AI orchestrator.
 * - Injects real live Cyber, Space, and Ocean snapshot data into every prompt.
 * - Routes LLM chat to OpenRouter (8 best models) when API key is set.
 * - Includes an instant live built-in fallback analyst when no key is set so demos never fail.
 * - Automatically detects today/latest/time-duration/Excel requests and attaches real .xlsx exports.
 */
import { fetchRecentCves } from './api/nvd.js';
import { fetchKevCatalog, summarizeKev } from './api/kev.js';
import { fetchTopEpss } from './api/epss.js';
import { fetchSatelliteGroup, summarizeSatellites } from './api/celestrak.js';
import { DEFAULT_STATION_ID, fetchStationConditions, fetchStations } from './api/noaaTides.js';
import { fetchMarineConditions } from './api/openMeteoMarine.js';
import { propagate } from '../utils/orbit.js';
import { formatNumber, formatPercent } from '../utils/format.js';
import { chatWithOpenRouter, getSavedApiKey } from './openRouter.js';
import { detectExportRequest, generateIntelligenceExcel } from './excelExport.js';

let liveSnapshotCache = null;
let liveSnapshotAt = 0;
const SNAPSHOT_TTL = 120000; // 2 minutes — matches NEXORA auto-refresh

export async function getLiveIntelligenceSnapshot(force = false) {
  if (!force && liveSnapshotCache && Date.now() - liveSnapshotAt < SNAPSHOT_TTL) {
    return liveSnapshotCache;
  }

  const [cvesRes, kevRes, epssRes, stationsRes, recentSatRes, noaaListRes] = await Promise.allSettled([
    fetchRecentCves({ days: 7, sample: 200 }),
    fetchKevCatalog(),
    fetchTopEpss({ limit: 5 }),
    fetchSatelliteGroup('stations'),
    fetchSatelliteGroup('last-30-days'),
    fetchStations(),
  ]);

  const cves = cvesRes.status === 'fulfilled' ? cvesRes.value : null;
  const kevCat = kevRes.status === 'fulfilled' ? kevRes.value : null;
  const kevSum = kevCat ? summarizeKev(kevCat) : null;
  const topEpss = epssRes.status === 'fulfilled' ? epssRes.value : null;
  const satStations = stationsRes.status === 'fulfilled' ? stationsRes.value : [];
  const recentSats = recentSatRes.status === 'fulfilled' ? recentSatRes.value : [];
  const recentSatSum = recentSats.length ? summarizeSatellites(recentSats) : null;
  const noaaList = noaaListRes.status === 'fulfilled' ? noaaListRes.value : [];

  const sf = noaaList.find((s) => s.id === DEFAULT_STATION_ID) || noaaList[0] || null;
  let oceanCond = null;
  let oceanMarine = null;
  if (sf) {
    const [cR, mR] = await Promise.allSettled([
      fetchStationConditions(sf),
      fetchMarineConditions(sf.lat, sf.lng),
    ]);
    oceanCond = cR.status === 'fulfilled' ? cR.value : null;
    oceanMarine = mR.status === 'fulfilled' ? mR.value : null;
  }

  const iss = satStations.find((s) => s.id === 25544) || satStations[0] || null;
  const issPos = iss ? propagate(iss, new Date()) : null;

  liveSnapshotCache = {
    fetchedAt: new Date().toISOString(),
    cyber: {
      windowDays: cves?.days ?? 7,
      totalNewCves: cves?.total ?? null,
      criticalInSample: cves?.cves?.filter((c) => c.severity === 'CRITICAL').length ?? null,
      latestCves: (cves?.cves || []).slice(0, 5).map((c) => ({
        id: c.id,
        severity: c.severity,
        score: c.score,
        inKev: c.inKev,
        summary: c.description.slice(0, 140),
      })),
      kevTotal: kevSum?.total ?? null,
      kevAdded30d: kevSum?.added30d ?? null,
      kevRansomware: kevSum?.ransomware ?? null,
      topKevVendors: kevSum?.topVendors?.slice(0, 5) || [],
      latestKev: (kevCat?.vulnerabilities || []).slice(0, 4).map((v) => `${v.id} (${v.vendor} ${v.product}, added ${v.dateAdded})`),
      topEpss: topEpss?.items?.[0] ? `${topEpss.items[0].id} (${formatPercent(topEpss.items[0].epss, 1)})` : null,
    },
    space: {
      stationsCount: satStations.length,
      issName: iss?.name || 'ISS (ZARYA)',
      issLat: issPos ? Number(issPos.lat.toFixed(2)) : null,
      issLon: issPos ? Number(issPos.lon.toFixed(2)) : null,
      issAltKm: issPos ? Math.round(issPos.altitude) : null,
      issSpeedKmh: issPos ? Math.round(issPos.velocity * 3600) : null,
      launches30d: recentSatSum?.count ?? null,
      launchOwners: recentSatSum?.ownerCount ?? null,
      topOwners: recentSatSum?.countries?.slice(0, 5) || [],
    },
    ocean: {
      activeNoaaStations: noaaList.length,
      featuredStation: sf?.name || 'San Francisco, CA',
      waterLevelM: oceanCond?.waterLevel?.v ?? null,
      datum: oceanCond?.datum || 'MLLW',
      nextTide: oceanCond?.extremes?.[0]
        ? `${oceanCond.extremes[0].type} tide ${oceanCond.extremes[0].v.toFixed(2)} m`
        : null,
      windSpeedMs: oceanCond?.wind?.speed ?? null,
      waveHeightM: oceanMarine?.current?.wave_height ?? null,
      seaTempC: oceanCond?.waterTemp?.v ?? oceanMarine?.current?.sea_surface_temperature ?? null,
    },
  };
  liveSnapshotAt = Date.now();
  return liveSnapshotCache;
}

function buildSystemPrompt(snapshot, excelReport) {
  return `You are NEXORA AI, the built-in intelligence assistant for the NEXORA Intelligence platform.

PLATFORM PURPOSE & SCOPE:
- NEXORA Intelligence is a 100% live, keyless public-intelligence platform covering THREE domains:
  1. CYBER: Software vulnerabilities (NIST NVD CVEs + 0-10 CVSS danger score), real-world active attacks (CISA KEV catalogue), and 30-day exploitation probability (FIRST EPSS).
  2. SPACE: Live orbital tracking & satellite ownership (CelesTrak GP element sets + SATCAT owner registry), real-time ISS & constellation ground tracks, LEO/MEO/GEO orbit analysis.
  3. OCEAN: US coastal water levels, harmonic tide forecasts, storm surge detection (NOAA CO-OPS gauges), and offshore waves/swell (Open-Meteo Marine).
- Website pages: Home (/), Cyber Tour (/cyber), Space Tour (/space), Ocean Tour (/ocean), Interactive Themed Coverage (/coverage), Data Sources (/sources), and Live Dashboard (/dashboard, /dashboard/cyber, /dashboard/space, /dashboard/ocean, /dashboard/monitor, /dashboard/assistant, /dashboard/settings).
- Auto-refresh cycle: every 2 minutes by default, directly in the browser, zero mock data.

STRICT RULES:
1. Answer ONLY questions related to Cyber, Space, Ocean, live metrics, Excel data exports, or the NEXORA website/dashboard. If a user asks an unrelated question (e.g. cooking, unrelated coding, random trivia), politely say you are specialized in NEXORA Intelligence (Cyber, Space, Ocean) and invite them to ask about live threats, satellites, coastal tides, or Excel reports.
2. Explain technical acronyms (CVE, CVSS, KEV, EPSS, LEO, MEO, GEO, MLLW, Storm Surge) in clear, friendly, plain English so non-technical clients understand immediately. If the user writes in Roman Urdu, reply clearly in friendly Roman Urdu / easy English mix.
3. Use ONLY the live numbers provided below — never invent numbers.
4. Keep answers well-structured, concise, and demo-ready with bullet points where helpful.

LIVE NEXORA TELEMETRY SNAPSHOT (${snapshot.fetchedAt}):
${JSON.stringify(snapshot, null, 2)}
${
  excelReport
    ? `\nEXCEL REPORT JUST GENERATED FOR THIS USER:\n- File: ${excelReport.filename}\n- Window: ${excelReport.durationLabel}\n- Total Rows: ${excelReport.totalRows}\n- Sheets: ${excelReport.sheets.map((s) => `${s.name} (${s.rows} rows)`).join(', ')}\n- Highlights: ${excelReport.highlights.join(' | ')}\nConfirm to the user that their Excel sheet is ready and summarize the key highlights cleanly.`
    : ''
}`;
}

/** Smart live built-in analyst used when no OpenRouter API key is entered yet (or on network fallback). */
function buildBuiltInReply(userText, snapshot, excelReport) {
  const q = (userText || '').toLowerCase();

  if (excelReport) {
    return [
      `Your live **NEXORA Excel report** is ready and has been downloaded automatically:`,
      `• **File:** \`${excelReport.filename}\``,
      `• **Window:** ${excelReport.durationLabel} · **${formatNumber(excelReport.totalRows)}** detailed rows across **${excelReport.sheets.length}** sheets`,
      ...excelReport.highlights.map((h) => `• ${h}`),
      `\nClick the **Download Excel (.xlsx)** button below anytime to save another copy, or ask for a different time duration (e.g. *"Today's Cyber Excel"* or *"Last 30 days all data"*).`,
    ].join('\n');
  }

  const asksCyber = /\b(cyber|cve|kev|epss|nist|cisa|flaw|vulnerab|ransomware|attack|hack|security)\b/.test(q);
  const asksSpace = /\b(space|satellite|orbit|iss|celestrak|leo|geo|launch)\b/.test(q);
  const asksOcean = /\b(ocean|tide|wave|water|noaa|coast|sea|marine|surge)\b/.test(q);
  const asksAbout = /\b(nexora|website|purpose|what is|kya hai|kia hy|about|how|help|explain|overview|summary)\b/.test(q);

  if (asksCyber && !asksSpace && !asksOcean) {
    const c = snapshot.cyber;
    return [
      `**Live Cyber Intelligence Briefing** (NIST NVD + CISA KEV + FIRST EPSS):`,
      `• **New flaws (${c.windowDays} days):** ${formatNumber(c.totalNewCves)} published (${formatNumber(c.criticalInSample)} Critical in latest sample)`,
      `• **Confirmed active attacks (CISA KEV):** ${formatNumber(c.kevTotal)} total (+${c.kevAdded30d ?? '—'} added in last 30 days, ${formatNumber(c.kevRansomware)} linked to ransomware)`,
      c.topEpss ? `• **Highest 30-day attack risk (EPSS):** ${c.topEpss}` : '',
      c.latestKev.length ? `• **Newest CISA alerts:** ${c.latestKev.slice(0, 3).join(' · ')}` : '',
      `\nNeed this in Excel? Just ask: **"Today's Cyber Excel"** or **"Last 7 days Cyber report"**.`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (asksSpace && !asksCyber && !asksOcean) {
    const s = snapshot.space;
    return [
      `**Live Space Intelligence Briefing** (CelesTrak GP & SATCAT):`,
      s.issLat != null
        ? `• **${s.issName} live right now:** ${s.issLat}°, ${s.issLon}° at **${s.issAltKm} km** altitude moving at **${formatNumber(s.issSpeedKmh)} km/h**`
        : `• **Tracked Space Stations:** ${formatNumber(s.stationsCount)} active objects`,
      s.launches30d != null
        ? `• **Launched in last 30 days:** ${formatNumber(s.launches30d)} objects across **${formatNumber(s.launchOwners)}** owner countries`
        : '',
      s.topOwners.length
        ? `• **Top owners (30d):** ${s.topOwners.map(([name, n]) => `${name} (${n})`).join(', ')}`
        : '',
      `\nWant a spreadsheet? Ask: **"Export live Space satellites Excel"**.`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (asksOcean && !asksCyber && !asksSpace) {
    const o = snapshot.ocean;
    return [
      `**Live Ocean Intelligence Briefing** (NOAA CO-OPS + Open-Meteo Marine):`,
      `• **Active US coastal gauges:** ${formatNumber(o.activeNoaaStations)} live piers`,
      `• **Featured station (${o.featuredStation}):** Water height **${o.waterLevelM != null ? `${o.waterLevelM.toFixed(2)} m` : '—'}** (${o.datum})`,
      o.nextTide ? `• **Next tide:** ${o.nextTide}` : '',
      o.waveHeightM != null ? `• **Offshore waves:** ${o.waveHeightM.toFixed(2)} m` : '',
      o.seaTempC != null ? `• **Water temperature:** ${o.seaTempC.toFixed(1)} °C` : '',
      `\nNeed the tide & wave readings in Excel? Ask: **"Download Ocean Excel sheet"**.`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  if (asksAbout) {
    const c = snapshot.cyber;
    const s = snapshot.space;
    const o = snapshot.ocean;
    return [
      `**NEXORA Intelligence** combines 100% live public APIs across **3 domains** in plain English (auto-refreshed every 2 minutes):`,
      `• **Cyber:** ${formatNumber(c.totalNewCves)} recent flaws (${c.windowDays}d) & ${formatNumber(c.kevTotal)} confirmed active attacks from NIST, CISA & FIRST.`,
      `• **Space:** Live ISS tracking (${s.issAltKm ? `${s.issAltKm} km high` : 'live'}) & ${formatNumber(s.launches30d)} objects launched in the last 30 days from CelesTrak.`,
      `• **Ocean:** ${formatNumber(o.activeNoaaStations)} live US coastal gauges from NOAA plus Open-Meteo offshore wave forecasts.`,
      `\nYou can ask me to explain any metric, check live numbers, or **export Today / Last 7 Days / Last 30 Days data to Excel (.xlsx)**!`,
    ].join('\n');
  }

  return [
    `I am **NEXORA AI**, specialized in **Cyber, Space, and Ocean live intelligence** plus instant **Excel (.xlsx) reporting**.`,
    `Here is a quick live pulse right now:`,
    `• **Cyber:** ${formatNumber(snapshot.cyber.totalNewCves)} flaws (${snapshot.cyber.windowDays}d) · ${formatNumber(snapshot.cyber.kevTotal)} CISA active attacks`,
    `• **Space:** ${snapshot.space.issName} at ${snapshot.space.issAltKm ?? '—'} km · ${formatNumber(snapshot.space.launches30d)} launches (30d)`,
    `• **Ocean:** ${snapshot.ocean.featuredStation} water height ${snapshot.ocean.waterLevelM != null ? `${snapshot.ocean.waterLevelM.toFixed(2)} m` : '—'}`,
    `\nTry asking: *"Explain Cyber metrics"*, *"Where is the ISS?"*, or **"Give me today's Cyber & Ocean data in Excel"**. *(Add your AI API key via the key icon above to unlock full conversational reasoning with all 8 AI models.)*`,
  ].join('\n');
}

/**
 * Main chat entry point used by both the Website Bottom-Right Widget and the Dashboard Chatbox.
 */
export async function askNexoraAssistant({ text, history = [], model, apiKey, stationId }) {
  const exportIntent = detectExportRequest(text);
  const [snapshot, excelReport] = await Promise.all([
    getLiveIntelligenceSnapshot(),
    exportIntent
      ? generateIntelligenceExcel({
          domains: exportIntent.domains,
          days: exportIntent.days,
          durationLabel: exportIntent.durationLabel,
          stationId,
          autoDownload: true,
        })
      : Promise.resolve(null),
  ]);

  const activeKey = (apiKey || getSavedApiKey()).trim();
  const systemPrompt = buildSystemPrompt(snapshot, excelReport);

  if (activeKey) {
    try {
      const result = await chatWithOpenRouter({
        apiKey: activeKey,
        model,
        systemPrompt,
        messages: [...history, { role: 'user', content: text }],
      });
      return {
        content: result.content,
        modelUsed: result.model,
        viaOpenRouter: true,
        excelReport,
        snapshot,
      };
    } catch (err) {
      const fallback = buildBuiltInReply(text, snapshot, excelReport);
      return {
        content: `${fallback}\n\n*(AI gateway note: ${err.message} — answered using NEXORA’s live built-in engine.)*`,
        modelUsed: 'NEXORA Live Engine (fallback)',
        viaOpenRouter: false,
        warning: err.message,
        excelReport,
        snapshot,
      };
    }
  }

  return {
    content: buildBuiltInReply(text, snapshot, excelReport),
    modelUsed: 'NEXORA Live Engine',
    viaOpenRouter: false,
    excelReport,
    snapshot,
  };
}
