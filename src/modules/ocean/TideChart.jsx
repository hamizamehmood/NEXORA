import { useMemo } from 'react';
import { LineChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { timeAxis } from '../../charts/timeAxis.js';

const tick = (v) => new Date(v).toLocaleString('en-US', { weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false });

export default function TideChart({ observed, predicted, datum }) {
  const datasets = useMemo(() => {
    const sets = [];
    if (predicted.length) {
      sets.push({
        label: 'Predicted tide',
        data: predicted.map((p) => ({ x: p.t.getTime(), y: p.v })),
        color: PALETTE.violet,
        borderDash: [6, 4],
        fill: false,
        borderWidth: 1.5,
      });
    }
    if (observed.length) {
      sets.push({
        label: 'Observed water level',
        data: observed.map((p) => ({ x: p.t.getTime(), y: p.v })),
        color: PALETTE.cyan,
      });
    }
    return sets;
  }, [observed, predicted]);

  const options = useMemo(
    () => ({
      parsing: false,
      animation: false,
      plugins: {
        legend: { display: true },
        tooltip: {
          callbacks: {
            title: (items) => (items[0] ? new Date(items[0].parsed.x).toUTCString().slice(0, 22) + ' UTC' : ''),
            label: (c) => `${c.dataset.label}: ${c.parsed.y.toFixed(3)} m`,
          },
        },
      },
      scales: {
        x: timeAxis(datasets, { stepHours: 12, format: tick }),
        y: { title: { display: true, text: `Metres above ${datum}` } },
      },
    }),
    [datum, datasets],
  );

  if (!datasets.length) return <p className="muted">This station is not reporting water level data right now.</p>;
  return <LineChart datasets={datasets} options={options} height={300} label="Observed and predicted water level" />;
}
