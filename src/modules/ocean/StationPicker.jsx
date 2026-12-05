import { useMemo, useState } from 'react';
import { MapPin, Search } from 'lucide-react';

export default function StationPicker({ stations, value, onChange }) {
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return stations;
    return stations.filter((s) => `${s.name} ${s.state} ${s.id}`.toLowerCase().includes(q));
  }, [stations, query]);

  return (
    <div className="station-picker">
      <label className="search-input">
        <Search size={15} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Filter ${stations.length} NOAA stations…`}
          aria-label="Filter stations"
        />
      </label>
      <label className="select-field">
        <MapPin size={15} />
        <select value={value} onChange={(e) => onChange(e.target.value)} aria-label="Water level station">
          {!filtered.some((s) => s.id === value) && <option value={value}>Current station ({value})</option>}
          {filtered.map((s) => (
            <option key={s.id} value={s.id}>
              {s.state ? `${s.state} · ` : ''}
              {s.name} ({s.id})
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
