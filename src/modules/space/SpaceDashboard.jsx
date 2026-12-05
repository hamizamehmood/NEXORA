import { useMemo, useState } from 'react';
import { Globe2, Layers, MoveVertical, Orbit, Rocket, Satellite, Timer } from 'lucide-react';
import Panel from '../../components/Panel.jsx';
import StatCard from '../../components/StatCard.jsx';
import DataTable from '../../components/DataTable.jsx';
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
        tooltip: { callbacks: { label: (c) => `${c.raw.name}: ${c.raw.x.toFixed(1)}°, ${formatNumber(c.raw.y, 0)} km` } },
      },
      scales: {
        x: { title: { display: true, text: 'Inclination (°)' }, min: 0, max: 180 },
        y: { type: 'logarithmic', title: { display: true, text: 'Mean altitude (km, log)' } },
      },
    }),
    [],
  );

  const columns = useMemo(
    () => [
      { key: 'name', header: 'Object', render: (r) => <strong>{r.name}</strong> },
      { key: 'owner', header: 'Owner', render: (r) => r.owner || '—' },
      { key: 'region', header: 'Region', render: (r) => r.region || '—' },
      { key: 'id', header: 'NORAD', width: 80, render: (r) => <span className="mono">{r.id}</span> },
      { key: 'intlDesignator', header: 'Intl. ID', width: 100, render: (r) => <span className="mono muted">{r.intlDesignator}</span> },
      {
        key: 'orbitClass',
        header: 'Orbit',
        width: 80,
        sortValue: (r) => r.orbit.orbitClass,
        render: (r) => <span className={`tag tag--orbit-${r.orbit.orbitClass.toLowerCase()}`}>{r.orbit.orbitClass}</span>,
      },
      {
        key: 'perigee',
        header: 'Perigee / Apogee',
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
        header: 'Incl.',
        align: 'right',
        width: 70,
        sortValue: (r) => r.orbit.inclination,
        render: (r) => <span className="mono">{r.orbit.inclination.toFixed(1)}°</span>,
      },
      {
        key: 'period',
        header: 'Period',
        align: 'right',
        width: 90,
        sortValue: (r) => r.orbit.period,
        render: (r) => <span className="mono">{formatNumber(r.orbit.period, 1)} m</span>,
      },
      {
        key: 'EPOCH',
        header: 'Epoch',
        width: 100,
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
      <div className="module-toolbar">
        <label className="select-field">
          <Layers size={15} />
          <span>Catalogue group</span>
          <select value={group} onChange={(e) => setPreference('satelliteGroup', e.target.value)}>
            {SATELLITE_GROUPS.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </select>
        </label>
        <span className="muted small">
          CelesTrak refreshes element sets every ~2 hours; NEXORA re-downloads at most once per 2 hours per group.
        </span>
      </div>

      <div className="stat-grid">
        <StatCard tone="space" icon={Satellite} label="Tracked objects" value={formatNumber(sum?.count)} sub={groupLabel} loading={sats.loading} />
        <StatCard
          tone="cyan"
          icon={Orbit}
          label="Low Earth orbit"
          value={formatNumber(sum?.classes.LEO)}
          sub={sum ? `${Math.round((sum.classes.LEO / Math.max(1, sum.count)) * 100)}% of group` : ''}
          loading={sats.loading}
        />
        <StatCard
          tone="violet"
          icon={MoveVertical}
          label="Median mean altitude"
          value={sum?.medianAltitude != null ? `${formatNumber(sum.medianAltitude, 0)} km` : '—'}
          loading={sats.loading}
        />
        <StatCard
          tone="emerald"
          icon={Rocket}
          label="Newest launch year"
          value={sum?.years.length ? sum.years[sum.years.length - 1][0] : '—'}
          sub={sum?.years.length ? `${sum.years[sum.years.length - 1][1]} objects` : ''}
          loading={sats.loading}
        />
        <StatCard
          tone="rose"
          icon={Globe2}
          label="Owner countries"
          value={formatNumber(sum?.ownerCount)}
          sub={sum?.countries?.[0] ? `Most: ${sum.countries[0][0]} (${sum.countries[0][1]})` : 'SATCAT registry'}
          loading={sats.loading}
        />
        <StatCard
          tone="amber"
          icon={Timer}
          label="Freshest element set"
          value={sum?.newestEpoch ? timeAgo(parseUtc(sum.newestEpoch), now) : '—'}
          loading={sats.loading}
        />
      </div>

      <div className="panel-grid">
        <Panel
          title="Live sub-satellite map"
          subtitle={`Positions update every ${large ? 10 : 3} s · equirectangular projection`}
          icon={Globe2}
          resource={sats}
          sources={['celestrak']}
          span={2}
        >
          {(data) => <GroundTrack satellites={data.satellites} selected={selected} now={now} />}
        </Panel>

        <Panel title="Live tracker" subtitle="Selected object" icon={Satellite} resource={sats} sources={['celestrak']}>
          {() => <SatelliteTracker satellite={selected} now={now} />}
        </Panel>

        <Panel title="Orbit regimes" icon={Orbit} resource={sats} sources={['celestrak']}>
          {() => <DoughnutChart labels={classChart.labels} values={classChart.values} label="Orbit class distribution" />}
        </Panel>

        <Panel
          title="Objects by owner country"
          subtitle="CelesTrak SATCAT registry for this group"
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

        <Panel title="Objects by region" subtitle="Owner country grouped into regions" icon={Globe2} resource={sats} sources={['celestrak']}>
          {() =>
            regionChart ? (
              <DoughnutChart labels={regionChart.labels} values={regionChart.values} label="Objects by region" />
            ) : (
              <p className="muted">No regional registry data for this group.</p>
            )
          }
        </Panel>

        <Panel title="Altitude vs inclination" icon={MoveVertical} resource={sats} sources={['celestrak']} span={2}>
          {() => <ScatterChart datasets={scatter} options={scatterOptions} height={260} label="Altitude versus inclination" />}
        </Panel>

        <Panel title="Inclination histogram" icon={Orbit} resource={sats} sources={['celestrak']}>
          {() => <BarChart labels={inclinationChart.labels} datasets={inclinationChart.datasets} label="Inclination histogram" />}
        </Panel>

        <Panel title="Launch year profile" subtitle="From international designators" icon={Rocket} resource={sats} sources={['celestrak']} span={2}>
          {() => <BarChart labels={yearsChart.labels} datasets={yearsChart.datasets} label="Objects by launch year" />}
        </Panel>

        <Panel title="Orbital catalogue" subtitle="Click a row to track it live" icon={Layers} resource={sats} sources={['celestrak']} span={3}>
          {(data) => (
            <DataTable
              columns={columns}
              rows={data.satellites}
              searchKeys={['name', 'id', 'intlDesignator', 'owner', 'region']}
              searchPlaceholder="Search by name, NORAD ID, owner or region…"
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
