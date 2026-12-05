# NEXORA Intelligence

Unified **Cyber**, **Space** and **Ocean** intelligence platform. A 100% frontend React application: every
third-party API is called directly from the browser with the native Fetch API. No backend, no proxy, no
database, no API keys, no mock data.

## Stack

React 19 · Vite · JavaScript · React Router · SCSS · Chart.js · Lucide React · Fetch API

## Commands

```bash
npm install
npm run dev       # http://localhost:5173
npm run build     # production bundle in dist/
npm run preview   # serve the production bundle
```

## Live data sources (all keyless, CORS-enabled)

| Division | Provider | Used for |
| --- | --- | --- |
| Cyber | NIST NVD CVE API 2.0 | Recently published CVEs, CVSS, CWE, CVE lookup |
| Cyber | CISA KEV (official `cisagov/kev-data` GitHub mirror) | Known exploited vulnerabilities |
| Cyber | FIRST EPSS API | Exploit probability scores and 30-day trends |
| Space | CelesTrak GP element sets | Satellite catalogues, in-browser orbit propagation |
| Ocean | NOAA CO-OPS Data + Metadata APIs | Water level, tide predictions, station sensors |
| Ocean | Open-Meteo Marine API | Waves, swell, sea surface temperature, currents |

## Architecture

```
src/
├── components/        Reusable UI (Panel, StatCard, DataTable, Sidebar, …)
├── pages/             Public website pages + dashboard Overview / API Monitor / Settings
├── layouts/           PublicLayout, DashboardLayout
├── modules/           cyber/, space/, ocean/ division dashboards and their data hooks
├── services/
│   ├── api/           One service file per provider + shared fetch client (http.js)
│   ├── refreshManager.js   Global auto-refresh scheduler (30 min default)
│   └── apiHealth.js        Per-provider latency/availability tracking and diagnostics
├── hooks/             useApiResource, useRefresh, useApiHealth, usePreferences, useNow
├── charts/            Chart.js wrapper and reusable chart components
├── styles/            SCSS design system (dark/light themes)
└── utils/             Formatting, LocalStorage helpers, orbital mechanics
```

- **Automatic refresh:** `refreshManager` ticks every 30 minutes (configurable in Settings); every
  `useApiResource` hook re-fetches on each tick. Manual refresh is available in the top bar.
- **API monitoring:** every request is timed and recorded; the API Monitor page shows status, latency
  history, error details and on-demand diagnostics.
- **Rate limits respected:** NVD calls are spaced 6.5 s apart; CelesTrak groups are re-downloaded at most
  once per 2 hours, matching CelesTrak's update cadence.
- **LocalStorage** holds only theme, refresh settings and dashboard configuration.
