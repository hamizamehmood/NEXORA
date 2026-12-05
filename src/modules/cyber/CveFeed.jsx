import { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import DataTable from '../../components/DataTable.jsx';
import SegmentedControl from '../../components/SegmentedControl.jsx';
import { SeverityBadge } from '../../components/StatusBadge.jsx';
import { formatDateTime, formatPercent, truncate } from '../../utils/format.js';

const FILTERS = [
  { value: 'ALL', label: 'All' },
  { value: 'CRITICAL', label: 'Critical' },
  { value: 'HIGH', label: 'High' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'LOW', label: 'Low' },
];

export default function CveFeed({ cves, epss, onSelect, selectedId }) {
  const [filter, setFilter] = useState('ALL');
  const rows = useMemo(
    () =>
      cves
        .filter((c) => filter === 'ALL' || c.severity === filter)
        .map((c) => ({ ...c, epss: epss?.get(c.id)?.epss ?? null, vendorText: c.vendors.join(', ') })),
    [cves, filter, epss],
  );

  const columns = useMemo(
    () => [
      {
        key: 'id',
        header: 'Flaw ID',
        width: 150,
        render: (r) => (
          <span className="cve-id">
            {r.id}
            {r.inKev && (
              <span className="tag tag--danger" title="Listed in CISA KEV">
                <Flame size={11} /> KEV
              </span>
            )}
          </span>
        ),
      },
      {
        key: 'score',
        header: 'Danger',
        width: 130,
        render: (r) => <SeverityBadge severity={r.severity} score={r.score} />,
      },
      {
        key: 'epss',
        header: 'Attack %',
        width: 80,
        align: 'right',
        render: (r) => <span className="mono">{r.epss == null ? '—' : formatPercent(r.epss, 2)}</span>,
      },
      {
        key: 'description',
        header: 'What is wrong',
        sortable: false,
        render: (r) => (
          <div className="cell-summary">
            <span>{truncate(r.description, 140)}</span>
            {r.vendorText && <small className="muted">{truncate(r.vendorText, 60)}</small>}
          </div>
        ),
      },
      {
        key: 'published',
        header: 'Published',
        width: 130,
        render: (r) => <span className="muted nowrap">{formatDateTime(r.published + 'Z')}</span>,
      },
    ],
    [],
  );

  return (
    <DataTable
      columns={columns}
      rows={rows}
      searchKeys={['id', 'description', 'vendorText', (r) => r.cwes.join(' ')]}
      searchPlaceholder="Search flaw ID, vendor, or keyword…"
      initialSort={{ key: 'published', dir: 'desc' }}
      onRowClick={(r) => onSelect?.(r.id)}
      selectedKey={selectedId}
      pageSize={8}
      toolbar={<SegmentedControl options={FILTERS} value={filter} onChange={setFilter} label="Severity filter" />}
    />
  );
}
