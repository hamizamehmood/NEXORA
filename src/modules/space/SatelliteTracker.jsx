import { Compass, Gauge, MoveVertical, Navigation, Orbit, Timer } from 'lucide-react';
import { propagate } from '../../utils/orbit.js';
import { formatDateTime, formatNumber, parseUtc } from '../../utils/format.js';

function hemisphere(value, pos, neg) {
  return `${Math.abs(value).toFixed(2)}° ${value >= 0 ? pos : neg}`;
}

export default function SatelliteTracker({ satellite, now }) {
  if (!satellite) return <p className="muted">Select a spacecraft from the catalogue below to track it live.</p>;
  const pos = propagate(satellite, new Date(now));
  const o = satellite.orbit;
  const epoch = parseUtc(satellite.EPOCH);

  const items = [
    { icon: Navigation, label: 'Latitude', value: pos ? hemisphere(pos.lat, 'N', 'S') : '—' },
    { icon: Compass, label: 'Longitude', value: pos ? hemisphere(pos.lon, 'E', 'W') : '—' },
    { icon: MoveVertical, label: 'Height above Earth', value: pos ? `${formatNumber(pos.altitude, 1)} km` : '—' },
    {
      icon: Gauge,
      label: 'Current speed',
      value: pos ? `${formatNumber(pos.velocity * 3600, 0)} km/h` : '—',
    },
    { icon: Orbit, label: 'One full lap', value: o.period ? `${formatNumber(o.period, 1)} min` : '—' },
    { icon: Timer, label: 'Orbit updated', value: formatDateTime(epoch) },
  ];

  return (
    <div className="tracker">
      <div className="tracker__head">
        <div>
          <h4>{satellite.name}</h4>
          <p className="muted mono">
            NORAD #{satellite.id} · {satellite.owner || 'Owner unlisted'}
          </p>
        </div>
        <span className={`tag tag--orbit-${o.orbitClass.toLowerCase()}`}>{o.orbitClass}</span>
      </div>
      <div className="tracker__grid">
        {items.map((it) => (
          <div key={it.label} className="tracker__item">
            <it.icon size={15} />
            <span className="muted">{it.label}</span>
            <strong className="mono">{it.value}</strong>
          </div>
        ))}
      </div>
      <dl className="kv-grid kv-grid--3">
        <div>
          <dt>Lowest point</dt>
          <dd>{formatNumber(o.perigee, 0)} km</dd>
        </div>
        <div>
          <dt>Highest point</dt>
          <dd>{formatNumber(o.apogee, 0)} km</dd>
        </div>
        <div>
          <dt>Orbit tilt</dt>
          <dd>{formatNumber(o.inclination, 1)}°</dd>
        </div>
        <div>
          <dt>Speed (km/s)</dt>
          <dd>{pos ? `${formatNumber(pos.velocity, 2)} km/s` : '—'}</dd>
        </div>
        <div>
          <dt>Owner country</dt>
          <dd>{satellite.owner || '—'}</dd>
        </div>
        <div>
          <dt>World region</dt>
          <dd>{satellite.region || '—'}</dd>
        </div>
      </dl>
      <p className="muted small">
        Live position calculated right in your browser from CelesTrak orbital elements (two-body + Earth bulge J2).
      </p>
    </div>
  );
}
