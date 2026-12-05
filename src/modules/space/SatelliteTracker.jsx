import { Compass, Gauge, MoveVertical, Navigation, Orbit, Timer } from 'lucide-react';
import { propagate } from '../../utils/orbit.js';
import { formatDateTime, formatNumber, parseUtc } from '../../utils/format.js';

function hemisphere(value, pos, neg) {
  return `${Math.abs(value).toFixed(3)}° ${value >= 0 ? pos : neg}`;
}

export default function SatelliteTracker({ satellite, now }) {
  if (!satellite) return <p className="muted">Select a satellite from the catalogue.</p>;
  const pos = propagate(satellite, new Date(now));
  const o = satellite.orbit;
  const epoch = parseUtc(satellite.EPOCH);

  const items = [
    { icon: Navigation, label: 'Latitude', value: pos ? hemisphere(pos.lat, 'N', 'S') : '—' },
    { icon: Compass, label: 'Longitude', value: pos ? hemisphere(pos.lon, 'E', 'W') : '—' },
    { icon: MoveVertical, label: 'Altitude', value: pos ? `${formatNumber(pos.altitude, 1)} km` : '—' },
    { icon: Gauge, label: 'Velocity', value: pos ? `${formatNumber(pos.velocity, 3)} km/s` : '—' },
    { icon: Orbit, label: 'Period', value: o.period ? `${formatNumber(o.period, 1)} min` : '—' },
    { icon: Timer, label: 'Element epoch', value: formatDateTime(epoch) },
  ];

  return (
    <div className="tracker">
      <div className="tracker__head">
        <div>
          <h4>{satellite.name}</h4>
          <p className="muted mono">
            NORAD {satellite.id} · {satellite.intlDesignator}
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
          <dt>Perigee</dt>
          <dd>{formatNumber(o.perigee, 0)} km</dd>
        </div>
        <div>
          <dt>Apogee</dt>
          <dd>{formatNumber(o.apogee, 0)} km</dd>
        </div>
        <div>
          <dt>Inclination</dt>
          <dd>{formatNumber(o.inclination, 2)}°</dd>
        </div>
        <div>
          <dt>Eccentricity</dt>
          <dd>{o.eccentricity.toFixed(5)}</dd>
        </div>
        <div>
          <dt>Rev at epoch</dt>
          <dd>{formatNumber(satellite.REV_AT_EPOCH)}</dd>
        </div>
        <div>
          <dt>Element age</dt>
          <dd>{pos ? `${formatNumber(pos.epochAgeHours, 1)} h` : '—'}</dd>
        </div>
        <div>
          <dt>Owner</dt>
          <dd>{satellite.owner || '—'}</dd>
        </div>
        <div>
          <dt>Region</dt>
          <dd>{satellite.region || '—'}</dd>
        </div>
        <div>
          <dt>Launch site</dt>
          <dd>{satellite.launchSite || '—'}</dd>
        </div>
      </dl>
      <p className="muted small">
        Position propagated in-browser from CelesTrak mean elements (two-body + J2). Accuracy degrades as element age
        grows.
      </p>
    </div>
  );
}
