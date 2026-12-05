import { useEffect, useRef } from 'react';
import { Chart, applyChartDefaults } from './chartTheme.js';
import { usePreferences } from '../hooks/usePreferences.jsx';

/**
 * Thin React wrapper around a Chart.js instance. The chart is rebuilt when the
 * type or colour theme changes and updated in place when data/options change.
 */
export default function ChartCanvas({ type, data, options, plugins, height = 260, label }) {
  const canvasRef = useRef(null);
  const chartRef = useRef(null);
  const latest = useRef({ data, options });
  const { preferences } = usePreferences();

  useEffect(() => {
    latest.current = { data, options };
  });

  useEffect(() => {
    applyChartDefaults();
    chartRef.current = new Chart(canvasRef.current, {
      type,
      data: latest.current.data,
      options: latest.current.options,
      plugins,
    });
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type, preferences.theme]);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    chart.data = data;
    chart.options = options || {};
    chart.update('none');
  }, [data, options]);

  return (
    <div className="chart-box" style={{ height }}>
      <canvas ref={canvasRef} role="img" aria-label={label} />
    </div>
  );
}
