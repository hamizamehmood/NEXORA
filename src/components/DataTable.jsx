import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { EmptyState } from './Feedback.jsx';

/**
 * Generic table with client-side search, column sorting and pagination.
 * columns: [{ key, header, render?, sortValue?, align?, width?, sortable? }]
 */
export default function DataTable({
  columns,
  rows,
  rowKey = (row) => row.id,
  searchKeys = [],
  searchPlaceholder = 'Search…',
  pageSize = 10,
  initialSort,
  onRowClick,
  selectedKey,
  emptyMessage = 'No matching records.',
  toolbar,
}) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState(initialSort || null);
  const [page, setPage] = useState(0);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q || !searchKeys.length) return rows;
    return rows.filter((row) =>
      searchKeys.some((k) => {
        const v = typeof k === 'function' ? k(row) : row[k];
        return v != null && String(v).toLowerCase().includes(q);
      }),
    );
  }, [rows, query, searchKeys]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const col = columns.find((c) => c.key === sort.key);
    if (!col) return filtered;
    const get = col.sortValue || ((r) => r[col.key]);
    const dir = sort.dir === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      const va = get(a);
      const vb = get(b);
      if (va == null && vb == null) return 0;
      if (va == null) return 1;
      if (vb == null) return -1;
      return va > vb ? dir : va < vb ? -dir : 0;
    });
  }, [filtered, sort, columns]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / pageSize));
  const current = Math.min(page, pageCount - 1);
  const visible = sorted.slice(current * pageSize, current * pageSize + pageSize);

  const toggleSort = (col) => {
    if (col.sortable === false) return;
    setSort((s) => (s?.key === col.key ? { key: col.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: col.key, dir: 'desc' }));
  };

  return (
    <div className="data-table">
      {(searchKeys.length > 0 || toolbar) && (
        <div className="data-table__toolbar">
          {searchKeys.length > 0 && (
            <label className="search-input">
              <Search size={15} />
              <input
                type="search"
                value={query}
                placeholder={searchPlaceholder}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(0);
                }}
              />
            </label>
          )}
          {toolbar}
          <span className="muted data-table__count">{sorted.length.toLocaleString()} records</span>
        </div>
      )}
      <div className="data-table__scroll">
        <table>
          <thead>
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  style={{ width: col.width, textAlign: col.align }}
                  onClick={() => toggleSort(col)}
                  className={col.sortable === false ? '' : 'sortable'}
                  aria-sort={sort?.key === col.key ? (sort.dir === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {col.header}
                  {sort?.key === col.key && (sort.dir === 'asc' ? <ArrowUp size={12} /> : <ArrowDown size={12} />)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => {
              const key = rowKey(row);
              return (
                <tr
                  key={key}
                  onClick={onRowClick ? () => onRowClick(row) : undefined}
                  className={`${onRowClick ? 'clickable' : ''} ${selectedKey === key ? 'selected' : ''}`}
                >
                  {columns.map((col) => (
                    <td key={col.key} style={{ textAlign: col.align }}>
                      {col.render ? col.render(row) : row[col.key]}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {visible.length === 0 && <EmptyState message={emptyMessage} />}
      </div>
      {pageCount > 1 && (
        <div className="data-table__pager">
          <button type="button" className="icon-btn" disabled={current === 0} onClick={() => setPage(current - 1)} aria-label="Previous page">
            <ChevronLeft size={16} />
          </button>
          <span>
            Page {current + 1} of {pageCount}
          </span>
          <button
            type="button"
            className="icon-btn"
            disabled={current >= pageCount - 1}
            onClick={() => setPage(current + 1)}
            aria-label="Next page"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
