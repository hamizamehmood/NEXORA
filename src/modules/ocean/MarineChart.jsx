import { useMemo } from 'react';
import { LineChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { timeAxis } from '../../charts/timeAxis.js';

const tick = (v) => new Date(v).toLocaleString('en-US', { weekday: 'short', hour: '2-digit', hour12: false });

export default function MarineChart({ hourly }) {
  const datasets = useMemo(() => {
    const pts = (key) => hourly.filter((h) => h[key] != null).map((h) => ({ x: h.t.getTime(), y: h[key] }));
    return [
      { label: 'Wave height (m)', data: pts('wave_height'), color: PALETTE.cyan, yAxisID: 'y' },
      { label: 'Swell height (m)', data: pts('swell_wave_height'), color: PALETTE.violet, fill: false, yAxisID: 'y' },
      {
        label: 'Sea surface temp (°C)',
        data: pts('sea_surface_temperature'),
        color: PALETTE.amber,
        fill: false,
        borderDash: [4, 4],
        yAxisID: 'y1',
      },
    ].filter((d) => d.data.length);
  }, [hourly]);

  const options = useMemo(
    () => ({
      parsing: false,
      animation: false,
      plugins: {
        legend: { display: true },
        tooltip: { callbacks: { title: (items) => (items[0] ? tick(items[0].parsed.x) : '') } },
      },
      scales: {
        x: timeAxis(datasets, { stepHours: 12, format: tick }),
        y: { beginAtZero: true, title: { display: true, text: 'Metres' } },
        y1: { position: 'right', grid: { display: false }, title: { display: true, text: '°C' } },
      },
    }),
    [datasets],
  );

  if (!datasets.length) return <p className="muted">No marine model coverage at this location.</p>;
  return <LineChart datasets={datasets} options={options} height={280} label="Marine forecast" />;
}
