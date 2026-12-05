import { useMemo, useState } from 'react';
import { Globe2, Orbit, Satellite } from 'lucide-react';
import { DIVISION_BRIEF } from '../../config/divisionCopy.js';
import PublicDivisionPage from '../../components/PublicDivisionPage.jsx';
import LiveFrame from '../../components/LiveFrame.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import { BarChart, DoughnutChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { useSatelliteGroup } from '../../modules/space/useSpaceData.js';
import { useNow } from '../../hooks/useNow.js';
import { propagate } from '../../utils/orbit.js';
import { formatNumber } from '../../utils/format.js';

const brief = DIVISION_BRIEF.space;

const ORBIT_FILTERS = [
  { value: 'ALL', label: 'All orbits' },
  { value: 'LEO', label: 'Low (LEO)' },
  { value: 'MEO', label: 'Medium (MEO)' },
  { value: 'GEO', label: 'High (GEO/GSO)' },
];

export default function SpacePage() {
  const recent = useSatelliteGroup('last-30-days');
  const stations = useSatelliteGroup('stations');
  const now = useNow(3000);
  const [orbitFilter, setOrbitFilter] = useState('ALL');

  const sum = recent.data?.summary;
  const iss = useMemo(
    () => stations.data?.satellites?.find((s) => s.id === 25544) || stations.data?.satellites?.[0] || null,
    [stations.data],
  );
  const issPos = iss ? propagate(iss, new Date(now)) : null;

  const filteredSats = useMemo(() => {
    const list = recent.data?.satellites || [];
    return list
      .filter((sat) => {
        if (orbitFilter === 'ALL') return true;
        if (orbitFilter === 'GEO') return sat.orbit.orbitClass === 'GEO' || sat.orbit.orbitClass === 'GSO';
        return sat.orbit.orbitClass === orbitFilter;
      })
      .slice(0, 8);
  }, [recent.data, orbitFilter]);

  const ownerChart = useMemo(() => {
    const countries = sum?.countries?.slice(0, 8) || [];
    if (!countries.length) return null;
    return {
      labels: countries.map(([name]) => name),
      datasets: [{ label: 'Objects launched', data: countries.map(([, n]) => n), color: PALETTE.violet }],
    };
  }, [sum]);

  const orbitChart = useMemo(() => {
    if (!sum?.classes) return null;
    const entries = Object.entries(sum.classes).filter(([, n]) => n > 0);
    if (!entries.length) return null;
    return {
      labels: entries.map(([k]) => k),
      values: entries.map(([, n]) => n),
    };
  }, [sum]);

  const heroStats = [
    {
      label: 'ISS position right now',
      value: issPos ? `${issPos.lat.toFixed(1)}°, ${issPos.lon.toFixed(1)}°` : '—',
      sub: issPos ? `${formatNumber(issPos.altitude, 0)} km high · ${formatNumber(issPos.velocity * 3600, 0)} km/h` : 'Live CelesTrak',
      loading: stations.loading,
    },
    {
      label: 'Launched (last 30 days)',
      value: formatNumber(sum?.count),
      sub: sum ? `Across ${formatNumber(sum.ownerCount)} owner countries` : 'CelesTrak catalogue',
      loading: recent.loading,
    },
    {
      label: 'Low Earth Orbit share',
      value: sum?.count ? `${Math.round((sum.classes.LEO / sum.count) * 100)}%` : '—',
      sub: sum ? `${formatNumber(sum.classes.LEO)} satellites in LEO` : 'Under 2,000 km',
      loading: recent.loading,
    },
  ];

  return (
    <PublicDivisionPage
      brief={brief}
      heroStats={heroStats}
      liveTitle="Newly launched objects in orbit (last 30 days)"
      liveExplain="Official CelesTrak orbital records paired with the SATCAT owner registry. Height is average distance above Earth’s surface, and lap time shows how long one full orbit takes."
      liveControls={
        <SegmentedControl
          options={ORBIT_FILTERS}
          value={orbitFilter}
          onChange={setOrbitFilter}
          label="Filter satellites by orbit height"
        />
      }
      liveBlock={
        <div className="live-table">
          <div className="live-table__scroll">
            <table>
              <thead>
                <tr>
                  <th>Spacecraft / Object</th>
                  <th>Owner country</th>
                  <th>Orbit zone</th>
                  <th>Avg height</th>
                  <th>One lap</th>
                </tr>
              </thead>
              <tbody>
                {filteredSats.map((row) => (
                  <tr key={row.id}>
                    <td>
                      <div className="cell-summary">
                        <strong>{row.name}</strong>
                        <small className="muted mono">NORAD #{row.id}</small>
                      </div>
                    </td>
                    <td>{row.owner || '—'}</td>
                    <td>
                      <span className={`tag tag--orbit-${row.orbit.orbitClass.toLowerCase()}`}>
                        {row.orbit.orbitClass}
                      </span>
                    </td>
                    <td className="mono">{formatNumber(row.orbit.meanAltitude, 0)} km</td>
                    <td className="mono">{formatNumber(row.orbit.period, 0)} min</td>
                  </tr>
                ))}
                {!filteredSats.length && (
                  <tr>
                    <td colSpan={5} className="muted">
                      {recent.loading
                        ? 'Loading live CelesTrak catalogue…'
                        : recent.error
                          ? recent.error.message
                          : 'No objects in this orbit zone for the last 30 days.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      }
      secondarySection={
        <div className="two-col-live">
          <LiveFrame
            title="Who owns the newest objects?"
            explain="Counts recent 30-day launches by the country or international agency that registered each spacecraft in CelesTrak’s official registry."
          >
            {ownerChart ? (
              <BarChart
                horizontal
                labels={ownerChart.labels}
                datasets={ownerChart.datasets}
                height={260}
                label="Objects by owner country"
              />
            ) : (
              <div className="loader">{recent.error ? recent.error.message : 'Loading owner breakdown…'}</div>
            )}
          </LiveFrame>

          <LiveFrame
            title="Orbit height zones (last 30 days)"
            explain="Most modern launches go into Low Earth Orbit (LEO, under 2,000 km) for fast internet, imaging, and science missions."
          >
            {orbitChart ? (
              <DoughnutChart
                labels={orbitChart.labels}
                values={orbitChart.values}
                height={260}
                label="Orbit zones"
              />
            ) : (
              <div className="loader">{recent.error ? recent.error.message : 'Loading orbit chart…'}</div>
            )}
          </LiveFrame>
        </div>
      }
      metricCards={[
        <article key="1" className="metric-explainer">
          <Satellite size={22} />
          <h3>Official Owner Registry</h3>
          <p>
            Every spacecraft is matched to the country or operator registered in CelesTrak SATCAT — never guessed from
            satellite names.
          </p>
        </article>,
        <article key="2" className="metric-explainer">
          <Orbit size={22} />
          <h3>LEO vs MEO vs GEO</h3>
          <p>
            <strong>LEO</strong> (~400–1,200 km) circles Earth every 90 min. <strong>MEO</strong> (~20,000 km) is used by
            GPS. <strong>GEO</strong> (~35,786 km) stays fixed over one continent.
          </p>
        </article>,
        <article key="3" className="metric-explainer">
          <Globe2 size={22} />
          <h3>Real-Time Browser Math</h3>
          <p>
            The ISS travels at roughly <strong>27,600 km/h</strong>. NEXORA computes its live latitude and longitude every
            3 seconds right on your screen.
          </p>
        </article>,
      ]}
    />
  );
}
