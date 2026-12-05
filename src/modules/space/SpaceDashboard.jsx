import { useMemo, useState } from 'react';
import { Globe2, Layers, MoveVertical, Orbit, Rocket, Satellite, Timer } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatCard from '../../components/StatCard.jsx';
import DataTable from '../../components/DataTable.jsx';
import DivisionBrief from '../../components/DivisionBrief.jsx';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';
import { BarChart, DoughnutChart, ScatterChart } from '../../charts/charts.jsx';
import { PALETTE, SERIES_COLORS } from '../../charts/chartTheme.js';
import { SATELLITE_GROUPS } from '../../services/api/celestrak.js';
import { usePreferences } from '../../hooks/usePreferences.jsx';
import { useNow } from '../../hooks/useNow.js';
import { formatNumber, parseUtc, timeAgo } from '../../utils/format.js';
import { useSatelliteGroup } from './useSpaceData.js';
import GroundTrack from './GroundTrack.jsx';
import SatelliteTracker from './SatelliteTracker.jsx';

const CLASS_ORDER = ['LEO', 'MEO', 'GEO', 'GSO', 'HEO', 'High'];

export default function SpaceDashboard() {
  const { preferences, setPreference } = usePreferences();
  const group = preferences.satelliteGroup;
  const sats = useSatelliteGroup(group);
  const [selectedId, setSelectedId] = useState(null);
  const satellites = sats.data?.satellites;
  const large = (satellites?.length || 0) > 2000;
  const now = useNow(large ? 10000 : 3000);

  const selected = useMemo(() => {
    if (!satellites?.length) return null;
    return satellites.find((s) => s.id === selectedId) || satellites.find((s) => s.id === 25544) || satellites[0];
  }, [satellites, selectedId]);

  const sum = sats.data?.summary;

  const classChart = useMemo(() => {
    if (!sum) return null;
    const labels = CLASS_ORDER.filter((c) => sum.classes[c] > 0);
    return { labels, values: labels.map((c) => sum.classes[c]) };
  }, [sum]);

  const inclinationChart = useMemo(() => {
    if (!sum) return null;
    return {
      labels: sum.inclinationBins.map((_, i) => `${i * 10}°`),
      datasets: [{ label: 'Objects', data: sum.inclinationBins, color: PALETTE.violet }],
    };
  }, [sum]);

  const yearsChart = useMemo(() => {
    if (!sum) return null;
    const years = sum.years.slice(-25);
    return {
      labels: years.map(([y]) => String(y)),
      datasets: [{ label: 'Objects launched', data: years.map(([, n]) => n), color: PALETTE.cyan }],
    };
  }, [sum]);

  const scatter = useMemo(() => {
    if (!satellites) return null;
    const byClass = new Map();
    for (const s of satellites) {
      const list = byClass.get(s.orbit.orbitClass) || [];
      list.push({ x: s.orbit.inclination, y: Math.max(100, s.orbit.meanAltitude), name: s.name });
      byClass.set(s.orbit.orbitClass, list);
    }
    return CLASS_ORDER.filter((c) => byClass.has(c)).map((c, i) => ({
      label: c,
      data: byClass.get(c),
      color: SERIES_COLORS[i],
      pointRadius: large ? 1.5 : 3,
    }));
  }, [satellites, large]);

  const scatterOptions = useMemo(
    () => ({
      animation: false,
      plugins: {
        legend: { display: true, position: 'bottom' },
        tooltip: { callbacks: { label: (c) => `${c.raw.name}: ${c.raw.x.toFixed(1)}° tilt, ${formatNumber(c.raw.y, 0)} km high` } },
      },
      scales: {
        x: { title: { display: true, text: 'Orbit tilt from Equator (°)' }, min: 0, max: 180 },
        y: { type: 'logarithmic', title: { display: true, text: 'Average height above Earth (km, log)' } },
      },
    }),
    [],
  );

  const columns = useMemo(
    () => [
      { key: 'name', header: 'Spacecraft', render: (r) => <strong>{r.name}</strong> },
      { key: 'owner', header: 'Owner country', render: (r) => r.owner || '—' },
      { key: 'region', header: 'World region', render: (r) => r.region || '—' },
      { key: 'id', header: 'NORAD ID', width: 88, render: (r) => <span className="mono">{r.id}</span> },
      {
        key: 'orbitClass',
        header: 'Orbit zone',
        width: 90,
        sortValue: (r) => r.orbit.orbitClass,
        render: (r) => <span className={`tag tag--orbit-${r.orbit.orbitClass.toLowerCase()}`}>{r.orbit.orbitClass}</span>,
      },
      {
        key: 'perigee',
        header: 'Low / High altitude',
        align: 'right',
        sortValue: (r) => r.orbit.perigee,
        render: (r) => (
          <span className="mono nowrap">
            {formatNumber(r.orbit.perigee, 0)} / {formatNumber(r.orbit.apogee, 0)} km
          </span>
        ),
      },
      {
        key: 'inclination',
        header: 'Tilt',
        align: 'right',
        width: 72,
        sortValue: (r) => r.orbit.inclination,
        render: (r) => <span className="mono">{r.orbit.inclination.toFixed(1)}°</span>,
      },
      {
        key: 'period',
        header: 'One lap',
        align: 'right',
        width: 90,
        sortValue: (r) => r.orbit.period,
        render: (r) => <span className="mono">{formatNumber(r.orbit.period, 1)} min</span>,
      },
      {
        key: 'EPOCH',
        header: 'Orbit data age',
        width: 112,
        render: (r) => <span className="muted nowrap">{timeAgo(parseUtc(r.EPOCH))}</span>,
      },
    ],
    [],
  );

  const countryChart = useMemo(() => {
    if (!sum?.countries?.length) return null;
    return {
      labels: sum.countries.map(([name]) => name),
      datasets: [{ label: 'Objects', data: sum.countries.map(([, n]) => n), color: PALETTE.cyan }],
    };
  }, [sum]);

  const regionChart = useMemo(() => {
    if (!sum?.regions?.length) return null;
    return { labels: sum.regions.map(([name]) => name), values: sum.regions.map(([, n]) => n) };
  }, [sum]);

  const groupLabel = SATELLITE_GROUPS.find((g) => g.id === group)?.label || group;

  return (
    <div className="module module--space">
      <DivisionBrief brief={DIVISION_BRIEF.space} />

      <div className="module-toolbar">
        <label className="select-field">
          <Layers size={15} />
          <span>Satellite catalogue</span>
          <select value={group} onChange={(e) => setPreference('satelliteGroup', e.target.value)}>
            {SATELLITE_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <span className="muted small">
          Pick any group above (Space Stations, Weather, GPS, Recent Launches, Starlink). Positions update live every {large ? 10 : 3}s in your browser.
        </span>
      </div>

      <div className="stat-grid">
        <StatCard
          tone="space"
          icon={Satellite}
          label="Tracked objects"
          value={formatNumber(sum?.count)}
          sub={`Active in "${groupLabel}"`}
          loading={sats.loading}
        />
        <StatCard
          tone="cyan"
          icon={Orbit}
          label="Low Earth Orbit (LEO)"
          value={formatNumber(sum?.classes.LEO)}
          sub={sum ? `${Math.round((sum.classes.LEO / Math.max(1, sum.count)) * 100)}% under 2,000 km high` : ''}
          loading={sats.loading}
        />
        <StatCard
          tone="violet"
          icon={MoveVertical}
          label="Typical orbit height"
          value={sum?.medianAltitude != null ? `${formatNumber(sum.medianAltitude, 0)} km` : '—'}
          sub="Median altitude above Earth"
          loading={sats.loading}
        />
        <StatCard
          tone="emerald"
          icon={Rocket}
          label="Most recent launch year"
          value={sum?.years.length ? sum.years[sum.years.length - 1][0] : '—'}
          sub={sum?.years.length ? `${sum.years[sum.years.length - 1][1]} objects from that year` : ''}
          loading={sats.loading}
        />
        <StatCard
          tone="rose"
          icon={Globe2}
          label="Owner countries"
          value={formatNumber(sum?.ownerCount)}
          sub={sum?.countries?.[0] ? `Largest: ${sum.countries[0][0]} (${sum.countries[0][1]})` : 'SATCAT registry'}
          loading={sats.loading}
        />
        <StatCard
          tone="amber"
          icon={Timer}
          label="Freshest orbit reading"
          value={sum?.newestEpoch ? timeAgo(parseUtc(sum.newestEpoch), now) : '—'}
          sub="Latest CelesTrak element update"
          loading={sats.loading}
        />
      </div>

      <div className="panel-grid">
        <Panel
          title="Live world ground-track map"
          subtitle={`Moves live every ${large ? 10 : 3} seconds · highlighted path = next 95 minutes`}
          explain="Every dot shows the exact point on Earth directly below a satellite right now. Click any row in the table below to track a different satellite."
          icon={Globe2}
          resource={sats}
          sources={['celestrak']}
          span={2}
        >
          {(data) => <GroundTrack satellites={data.satellites} selected={selected} now={now} />}
        </Panel>

        <Panel
          title="Live spacecraft telemetry"
          subtitle="Selected satellite details"
          explain="Live coordinates, height, speed, and registered owner for the highlighted object on the map."
          icon={Satellite}
          resource={sats}
          sources={['celestrak']}
        >
          {() => <SatelliteTracker satellite={selected} now={now} />}
        </Panel>

        <Panel
          title="Orbit height zones"
          subtitle="LEO vs MEO vs GEO breakdown"
          explain="Shows whether this catalogue operates close to Earth (LEO), in mid-altitude navigation bands (MEO), or fixed over one region (GEO)."
          icon={Orbit}
          resource={sats}
          sources={['celestrak']}
        >
          {() => <DoughnutChart labels={classChart.labels} values={classChart.values} label="Orbit height zones" />}
        </Panel>

        <Panel
          title="Who owns these satellites? (by country)"
          subtitle="Official CelesTrak SATCAT owner registry"
          explain="Counts every spacecraft in this catalogue by the nation or international agency that registered it."
          icon={Globe2}
          resource={sats}
          sources={['celestrak']}
          span={2}
        >
          {() =>
            countryChart ? (
              <BarChart horizontal labels={countryChart.labels} datasets={countryChart.datasets} height={320} label="Objects by owner country" />
            ) : (
              <p className="muted">SATCAT has no owner records for this group.</p>
            )
          }
        </Panel>

        <Panel
          title="Ownership by world region"
          subtitle="Owner countries grouped into continents"
          explain="Executive roll-up showing which regions operate the most objects in the selected satellite group."
          icon={Globe2}
          resource={sats}
          sources={['celestrak']}
        >
          {() =>
            regionChart ? (
              <DoughnutChart labels={regionChart.labels} values={regionChart.values} label="Objects by region" />
            ) : (
              <p className="muted">No regional registry data for this group.</p>
            )
          }
        </Panel>

        <Panel
          title="Height vs orbit tilt map"
          subtitle="How high and how steep each orbit is"
          explain="Each dot is one satellite. Clusters near 98° tilt are sun-synchronous Earth-imaging orbits; dots near 0° tilt sit over the Equator."
          icon={MoveVertical}
          resource={sats}
          sources={['celestrak']}
          span={2}
        >
          {() => <ScatterChart datasets={scatter} options={scatterOptions} height={260} label="Height versus tilt" />}
        </Panel>

        <Panel
          title="Orbit tilt angles"
          subtitle="Count by angle relative to the Equator"
          explain="0° orbits stay over the Equator; 51.6° is the Space Station; ~90°–98° passes over the North and South Poles."
          icon={Orbit}
          resource={sats}
          sources={['celestrak']}
        >
          {() => <BarChart labels={inclinationChart.labels} datasets={inclinationChart.datasets} label="Orbit tilt distribution" />}
        </Panel>

        <Panel
          title="When were these satellites launched?"
          subtitle="Launch years across the last 25 years"
          explain="Shows how old or new the spacecraft in this group are — tall recent bars highlight rapid constellation growth."
          icon={Rocket}
          resource={sats}
          sources={['celestrak']}
          span={2}
        >
          {() => <BarChart labels={yearsChart.labels} datasets={yearsChart.datasets} label="Objects by launch year" />}
        </Panel>

        <Panel
          title="Full live orbital catalogue"
          subtitle="Click any row to highlight & track it on the world map above"
          explain="Search by satellite name (like ISS, NOAA, GPS), NORAD ID, owner country, or region."
          icon={Layers}
          resource={sats}
          sources={['celestrak']}
          span={3}
        >
          {(data) => (
            <DataTable
              columns={columns}
              rows={data.satellites}
              searchKeys={['name', 'id', 'intlDesignator', 'owner', 'region']}
              searchPlaceholder="Search by spacecraft name, NORAD ID, owner country or region…"
              onRowClick={(r) => setSelectedId(r.id)}
              selectedKey={selected?.id}
              pageSize={10}
            />
          )}
        </Panel>
      </div>
    </div>
  );
}
