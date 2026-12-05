import { useMemo } from 'react';
import ChartCanvas from './ChartCanvas.jsx';
import { SERIES_COLORS, alpha } from './chartTheme.js';
import { deepMerge } from '../utils/deepMerge.js';

const axisDefaults = {
  grid: { drawTicks: false },
  border: { display: false },
  ticks: { padding: 8 },
};

export function DoughnutChart({ labels, values, colors = SERIES_COLORS, height = 240, label, options, cutout = '68%' }) {
  const data = useMemo(
    () => ({
      labels,
      datasets: [
        {
          data: values,
          backgroundColor: labels.map((_, i) => colors[i % colors.length]),
          borderWidth: 0,
          hoverOffset: 6,
        },
      ],
    }),
    [labels, values, colors],
  );
  const opts = useMemo(
    () => deepMerge({ cutout, plugins: { legend: { position: 'right' } } }, options),
    [options, cutout],
  );
  return <ChartCanvas type="doughnut" data={data} options={opts} height={height} label={label} />;
}

export function BarChart({
  labels,
  datasets,
  height = 260,
  horizontal = false,
  stacked = false,
  label,
  options,
}) {
  const data = useMemo(
    () => ({
      labels,
      datasets: datasets.map((d, i) => {
        const color = d.color || SERIES_COLORS[i % SERIES_COLORS.length];
        return {
          borderRadius: 6,
          maxBarThickness: 34,
          ...d,
          backgroundColor: d.backgroundColor || alpha(color, 0.85),
          hoverBackgroundColor: color,
        };
      }),
    }),
    [labels, datasets],
  );
  const opts = useMemo(
    () =>
      deepMerge(
        {
          indexAxis: horizontal ? 'y' : 'x',
          plugins: { legend: { display: datasets.length > 1 } },
          scales: {
            x: { ...axisDefaults, stacked, grid: { display: horizontal, drawTicks: false } },
            y: { ...axisDefaults, stacked, beginAtZero: true, grid: { display: !horizontal, drawTicks: false } },
          },
        },
        options,
      ),
    [horizontal, stacked, datasets.length, options],
  );
  return <ChartCanvas type="bar" data={data} options={opts} height={height} label={label} />;
}

export function LineChart({ labels, datasets, height = 260, label, options, fill = true }) {
  const data = useMemo(
    () => ({
      labels,
      datasets: datasets.map((d, i) => {
        const color = d.color || SERIES_COLORS[i % SERIES_COLORS.length];
        return {
          borderColor: color,
          backgroundColor: alpha(color, 0.14),
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 2,
          tension: 0.35,
          fill,
          spanGaps: true,
          ...d,
        };
      }),
    }),
    [labels, datasets, fill],
  );
  const opts = useMemo(
    () =>
      deepMerge(
        {
          interaction: { mode: 'index', intersect: false },
          plugins: { legend: { display: datasets.length > 1 } },
          scales: {
            x: { ...axisDefaults, grid: { display: false }, ticks: { maxTicksLimit: 8, maxRotation: 0 } },
            y: { ...axisDefaults },
          },
        },
        options,
      ),
    [datasets.length, options],
  );
  return <ChartCanvas type="line" data={data} options={opts} height={height} label={label} />;
}

export function ScatterChart({ datasets, height = 300, label, options }) {
  const data = useMemo(
    () => ({
      datasets: datasets.map((d, i) => {
        const color = d.color || SERIES_COLORS[i % SERIES_COLORS.length];
        return {
          backgroundColor: alpha(color, 0.75),
          borderColor: color,
          pointRadius: 3,
          pointHoverRadius: 6,
          ...d,
        };
      }),
    }),
    [datasets],
  );
  const opts = useMemo(
    () =>
      deepMerge(
        {
          plugins: { legend: { display: datasets.length > 1 } },
          scales: { x: { ...axisDefaults }, y: { ...axisDefaults } },
        },
        options,
      ),
    [datasets.length, options],
  );
  return <ChartCanvas type="scatter" data={data} options={opts} height={height} label={label} />;
}
