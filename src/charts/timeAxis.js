const HOUR = 3600000;

/** Linear x-axis config for epoch-millisecond data, snapped to whole `stepHours` boundaries. */
export function timeAxis(datasets, { stepHours = 12, format } = {}) {
  let min = Infinity;
  let max = -Infinity;
  for (const d of datasets) {
    for (const p of d.data) {
      if (p.x < min) min = p.x;
      if (p.x > max) max = p.x;
    }
  }
  if (!Number.isFinite(min)) return { type: 'linear' };
  const step = stepHours * HOUR;
  return {
    type: 'linear',
    min: Math.floor(min / step) * step,
    max: Math.ceil(max / step) * step,
    ticks: {
      stepSize: step,
      maxRotation: 0,
      autoSkip: true,
      callback: format,
    },
  };
}
