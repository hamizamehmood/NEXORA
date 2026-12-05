/** Plain-language labels, glossary items, and story copy shared across public pages and dashboards. */

export const DIVISION_BRIEF = {
  cyber: {
    tone: 'cyber',
    badge: 'Cyber Intelligence',
    title: 'Software flaw & active attack intelligence',
    question: 'Which security holes are new, which ones hackers already exploit, and which ones should be patched next?',
    summary:
      'NEXORA combines three official public security feeds into one clear workflow: newly reported flaws (NIST), flaws confirmed in real-world attacks (CISA), and a 30-day attack likelihood forecast (FIRST).',
    whyItMatters:
      'Thousands of software bugs appear every month. Most are never attacked — this view highlights the small fraction that actually put organisations at risk today.',
    feeds: [
      {
        step: '01',
        name: 'NIST NVD (New Flaws)',
        shows: 'Every newly published software flaw plus a 0–10 danger score.',
        action: 'Shows how much new risk entered the ecosystem this week.',
      },
      {
        step: '02',
        name: 'CISA KEV (Active Attacks)',
        shows: 'Flaws confirmed to be actively exploited in the real world.',
        action: 'Patch these immediately — attackers are already using them.',
      },
      {
        step: '03',
        name: 'FIRST EPSS (30-Day Odds)',
        shows: 'Predicted probability (0% to 100%) of exploitation in the next 30 days.',
        action: 'Helps IT teams prioritise patches when time is limited.',
      },
    ],
    glossary: [
      { term: 'Flaw ID (CVE)', meaning: 'A unique public tracking code for one software security bug, e.g. CVE-2025-1234.' },
      { term: 'Danger Score (CVSS)', meaning: 'Severity rating from 0 (low) to 10 (critical) based on technical impact.' },
      { term: 'CISA Attack List (KEV)', meaning: 'US government catalogue of flaws proven to be exploited by real hackers.' },
      { term: 'Attack Chance (EPSS)', meaning: 'Statistical forecast of how likely a flaw is to be attacked within 30 days.' },
    ],
    image: '/images/cyber-ops.jpg',
    imageAlt: 'Security operations centre monitoring live global threat alerts',
    photoCaption: 'Live vulnerability correlation · NIST NVD + CISA KEV + FIRST EPSS',
    dashboardPath: '/dashboard/cyber',
    publicPath: '/cyber',
  },
  space: {
    tone: 'space',
    badge: 'Space Intelligence',
    title: 'Live orbital tracking & satellite ownership',
    question: 'What satellites are overhead right now, who owns them, and how high and fast are they moving?',
    summary:
      'CelesTrak publishes official orbital catalogues for space stations, weather satellites, navigation constellations, and recent launches. NEXORA computes every satellite’s live position directly in your browser.',
    whyItMatters:
      'Low Earth orbit is getting crowded quickly. Seeing ownership, launch trends, and live ground tracks makes orbital activity immediately understandable.',
    feeds: [
      {
        step: '01',
        name: 'CelesTrak Orbit Sets (GP)',
        shows: 'Exact orbital math: height, tilt, speed, and time per lap around Earth.',
        action: 'Powers live sub-satellite map dots and next-orbit ground tracks.',
      },
      {
        step: '02',
        name: 'CelesTrak Owner Registry (SATCAT)',
        shows: 'The country or organisation that registered each spacecraft.',
        action: 'Answers “who owns this satellite?” using official catalogue records.',
      },
      {
        step: '03',
        name: 'In-Browser Orbit Engine',
        shows: 'Real-time latitude, longitude, altitude, and velocity updated every few seconds.',
        action: 'Tracks the ISS and 13 satellite catalogues without any backend server.',
      },
    ],
    glossary: [
      { term: 'LEO (Low Earth Orbit)', meaning: '160–2,000 km high. Fast laps (~90 min). Home to the ISS and Starlink.' },
      { term: 'MEO & GEO', meaning: 'Medium (GPS ~20,000 km) and Geostationary (~35,786 km, hovers over one spot).' },
      { term: 'Orbit Tilt (Inclination)', meaning: 'Angle of the orbit relative to the Equator; 90° passes over the poles.' },
      { term: 'Ground Track', meaning: 'The path directly underneath a satellite as it flies across Earth’s surface.' },
    ],
    image: '/images/satellite.jpg',
    imageAlt: 'Earth observation satellite orbiting above the planet with solar arrays deployed',
    photoCaption: 'Live orbital propagation · CelesTrak GP & SATCAT registry',
    dashboardPath: '/dashboard/space',
    publicPath: '/space',
  },
  ocean: {
    tone: 'ocean',
    badge: 'Ocean Intelligence',
    title: 'Coastal water levels, tides & marine weather',
    question: 'How high is the water right now, is a storm pushing it above normal tide, and how rough are waves offshore?',
    summary:
      'NOAA operates hundreds of physical water-level gauges along US coasts. NEXORA pairs those live pier sensors with harmonic tide forecasts and Open-Meteo offshore wave models.',
    whyItMatters:
      'Comparing real-time measured water height against the astronomical tide prediction reveals coastal flooding and storm surge immediately.',
    feeds: [
      {
        step: '01',
        name: 'NOAA Tide & Sensor Gauges',
        shows: 'Measured water height, upcoming high/low tides, wind speed, and water temperature.',
        action: 'Shows exact real-time conditions at the pier you choose.',
      },
      {
        step: '02',
        name: 'NOAA Station Network',
        shows: '300+ active stations grouped across Atlantic, Pacific, Gulf, Great Lakes, Alaska & islands.',
        action: 'Lets you switch coasts and compare gauges nationwide in one click.',
      },
      {
        step: '03',
        name: 'Open-Meteo Marine Model',
        shows: 'Offshore wave height, swell period, direction, and sea surface temperature.',
        action: 'Fills in open-water wave conditions that harbour gauges do not measure.',
      },
    ],
    glossary: [
      { term: 'Water Level (MLLW)', meaning: 'Height in metres measured above the average lowest low tide baseline.' },
      { term: 'Storm Surge (Residual)', meaning: 'Difference between real water height and predicted tide — positive means extra water pushed onshore.' },
      { term: 'High / Low Tide', meaning: 'Normal daily rise and fall of the sea driven by the Moon and Sun.' },
      { term: 'Significant Wave Height', meaning: 'Average height of the tallest one-third of offshore waves.' },
    ],
    image: '/images/ocean-coast.jpg',
    imageAlt: 'Coastal monitoring pier overlooking rolling ocean swells and shoreline waves',
    photoCaption: 'Live coastal telemetry · NOAA CO-OPS + Open-Meteo Marine',
    dashboardPath: '/dashboard/ocean',
    publicPath: '/ocean',
  },
};
