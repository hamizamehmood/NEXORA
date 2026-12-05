import { Chart } from 'chart.js/auto';

export const PALETTE = {
  cyan: '#22d3ee',
  violet: '#8b5cf6',
  emerald: '#10b981',
  amber: '#f59e0b',
  rose: '#f43f5e',
  orange: '#f97316',
  sky: '#38bdf8',
  slate: '#64748b',
  lime: '#84cc16',
  pink: '#ec4899',
};

export const SERIES_COLORS = [
  PALETTE.cyan,
  PALETTE.violet,
  PALETTE.emerald,
  PALETTE.amber,
  PALETTE.rose,
  PALETTE.sky,
  PALETTE.orange,
  PALETTE.lime,
  PALETTE.pink,
  PALETTE.slate,
];

export const SEVERITY_COLORS = {
  CRITICAL: '#e11d48',
  HIGH: '#f97316',
  MEDIUM: '#f59e0b',
  LOW: '#10b981',
  UNSCORED: '#64748b',
};

export function alpha(hex, a) {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`;
}

function cssVar(name, fallback) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return value || fallback;
}

export function readThemeTokens() {
  return {
    text: cssVar('--text-muted', '#94a3b8'),
    strong: cssVar('--text', '#e2e8f0'),
    grid: cssVar('--chart-grid', 'rgba(148,163,184,0.12)'),
    surface: cssVar('--surface-raised', '#111a2e'),
    border: cssVar('--border', 'rgba(148,163,184,0.18)'),
  };
}

export function applyChartDefaults() {
  const t = readThemeTokens();
  Chart.defaults.font.family = "'Inter', system-ui, sans-serif";
  Chart.defaults.font.size = 12;
  Chart.defaults.color = t.text;
  Chart.defaults.borderColor = t.grid;
  Chart.defaults.maintainAspectRatio = false;
  Chart.defaults.responsive = true;
  Chart.defaults.plugins.legend.labels.usePointStyle = true;
  Chart.defaults.plugins.legend.labels.boxWidth = 8;
  Chart.defaults.plugins.tooltip.backgroundColor = t.surface;
  Chart.defaults.plugins.tooltip.titleColor = t.strong;
  Chart.defaults.plugins.tooltip.bodyColor = t.text;
  Chart.defaults.plugins.tooltip.borderColor = t.border;
  Chart.defaults.plugins.tooltip.borderWidth = 1;
  Chart.defaults.plugins.tooltip.padding = 10;
  Chart.defaults.plugins.tooltip.cornerRadius = 8;
  return t;
}

export { Chart };
