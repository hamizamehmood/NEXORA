import { useMemo } from 'react';
import { ScatterChart } from '../../charts/charts.jsx';
import { PALETTE, alpha } from '../../charts/chartTheme.js';
import { groundTrack, propagate } from '../../utils/orbit.js';

const OPTIONS = {
  animation: false,
  plugins: {
    legend: { display: true, position: 'bottom' },
    tooltip: {
      callbacks: {
        label: (ctx) => {
          const p = ctx.raw;
          const name = p.name ? `${p.name}: ` : '';
          return `${name}${p.y.toFixed(2)}°, ${p.x.toFixed(2)}°`;
        },
      },
    },
  },
  scales: {
    x: {
      min: -180,
      max: 180,
      ticks: { stepSize: 60, callback: (v) => `${v}°` },
      title: { display: true, text: 'Longitude' },
    },
    y: {
      min: -90,
      max: 90,
      ticks: { stepSize: 30, callback: (v) => `${v}°` },
      title: { display: true, text: 'Latitude' },
    },
  },
};

export default function GroundTrack({ satellites, selected, now }) {
  const datasets = useMemo(() => {
    const date = new Date(now);
    const points = [];
    for (const sat of satellites) {
      if (sat === selected) continue;
      const pos = propagate(sat, date);
      if (pos) points.push({ x: pos.lon, y: pos.lat, name: sat.name });
    }
    const sets = [
      {
        label: `Group objects (${points.length})`,
        data: points,
        color: PALETTE.cyan,
        pointRadius: satellites.length > 2000 ? 1.2 : 2.5,
        backgroundColor: alpha(PALETTE.cyan, 0.55),
      },
    ];
    if (selected) {
      const period = Math.min(selected.orbit.period || 95, 1440);
      groundTrack(selected, date, period, Math.max(0.5, period / 180)).forEach((segment, i) => {
        sets.push({
          label: i === 0 ? 'Next orbit ground track' : undefined,
          data: segment,
          showLine: true,
          pointRadius: 0,
          borderWidth: 2,
          color: PALETTE.amber,
          borderColor: alpha(PALETTE.amber, 0.85),
        });
      });
      const pos = propagate(selected, date);
      if (pos) {
        sets.push({
          label: selected.name,
          data: [{ x: pos.lon, y: pos.lat, name: selected.name }],
          color: PALETTE.rose,
          pointRadius: 7,
          pointStyle: 'rectRot',
          borderWidth: 2,
        });
      }
    }
    return sets;
  }, [satellites, selected, now]);

  const options = useMemo(
    () => ({
      ...OPTIONS,
      plugins: {
        ...OPTIONS.plugins,
        legend: { ...OPTIONS.plugins.legend, labels: { filter: (item) => Boolean(item.text) } },
      },
    }),
    [],
  );

  return <ScatterChart datasets={datasets} options={options} height={360} label="Satellite sub-points map" />;
}
