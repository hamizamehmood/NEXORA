import { useMemo } from 'react';
import DataTable from '../../components/DataTable.jsx';
import { formatDate, formatPercent, truncate } from '../../utils/format.js';

export default function KevTable({ items, epss, onSelect, selectedId }) {
  const today = new Date().toISOString().slice(0, 10);
  const rows = useMemo(
    () => items.map((v) => ({ ...v, epss: epss?.get(v.id)?.epss ?? null })),
    [items, epss],
  );
  const columns = useMemo(
    () => [
      { key: 'id', header: 'CVE', width: 140, render: (r) => <span className="cve-id">{r.id}</span> },
      {
        key: 'vendor',
        header: 'Vendor / Product',
        render: (r) => (
          <div className="cell-summary">
            <strong>{r.vendor}</strong>
            <small className="muted">{truncate(r.product, 48)}</small>
          </div>
        ),
      },
      { key: 'name', header: 'Vulnerability', sortable: false, render: (r) => truncate(r.name, 70) },
      {
        key: 'epss',
        header: 'EPSS',
        align: 'right',
        width: 80,
        render: (r) => <span className="mono">{r.epss == null ? '—' : formatPercent(r.epss, 1)}</span>,
      },
      {
        key: 'ransomware',
        header: 'Ransomware',
        width: 100,
        sortValue: (r) => (r.ransomware ? 1 : 0),
        render: (r) => (r.ransomware ? <span className="tag tag--danger">Known</span> : <span className="muted">Unknown</span>),
      },
      {
        key: 'dateAdded',
        header: 'Added',
        width: 110,
        render: (r) => <span className="nowrap">{formatDate(r.dateAdded + 'T00:00:00Z')}</span>,
      },
      {
        key: 'dueDate',
        header: 'Due',
        width: 110,
        render: (r) => (
          <span className={`nowrap ${r.dueDate >= today ? 'text-warning' : 'muted'}`}>
            {formatDate(r.dueDate + 'T00:00:00Z')}
          </span>
        ),
      },
    ],
    [today],
  );
  return (
    <DataTable
      columns={columns}
      rows={rows}
      searchKeys={['id', 'vendor', 'product', 'name']}
      searchPlaceholder="Search the KEV catalogue…"
      initialSort={{ key: 'dateAdded', dir: 'desc' }}
      onRowClick={(r) => onSelect?.(r.id)}
      selectedKey={selectedId}
      pageSize={8}
    />
  );
}
