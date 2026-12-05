import { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Flame, Search } from 'lucide-react';
import { useApiResource } from '../../hooks/useApiResource.js';
import { fetchCveById } from '../../services/api/nvd.js';
import { fetchEpssHistory } from '../../services/api/epss.js';
import { SeverityBadge } from '../../components/StatusBadge.jsx';
import { EmptyState, ErrorNotice, Loader } from '../../components/Feedback.jsx';
import { LineChart } from '../../charts/charts.jsx';
import { PALETTE } from '../../charts/chartTheme.js';
import { formatDate, formatPercent } from '../../utils/format.js';

const CVE_PATTERN = /^CVE-\d{4}-\d{4,}$/i;

export default function CveInspector({ cveId, onChange, kevIndex }) {
  const [input, setInput] = useState(cveId || '');
  const [invalid, setInvalid] = useState(false);

  useEffect(() => setInput(cveId || ''), [cveId]);

  const detail = useApiResource(
    async ({ force }) => {
      const [nvd, epss] = await Promise.allSettled([
        fetchCveById(cveId, { force }),
        fetchEpssHistory(cveId, { force }),
      ]);
      if (nvd.status === 'rejected' && epss.status === 'rejected') throw nvd.reason;
      return {
        cve: nvd.status === 'fulfilled' ? nvd.value : null,
        nvdError: nvd.status === 'rejected' ? nvd.reason : null,
        epss: epss.status === 'fulfilled' ? epss.value : null,
      };
    },
    [cveId],
    { enabled: Boolean(cveId) },
  );

  const submit = (e) => {
    e.preventDefault();
    const value = input.trim().toUpperCase();
    if (!CVE_PATTERN.test(value)) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    onChange(value);
  };

  const kev = cveId ? kevIndex?.get(cveId) : null;
  const series = detail.data?.epss?.series || [];
  const chartLabels = useMemo(() => series.map((p) => p.date.slice(5)), [series]);
  const chartData = useMemo(
    () => [{ label: 'EPSS probability', data: series.map((p) => p.epss * 100), color: PALETTE.rose }],
    [series],
  );
  const chartOptions = useMemo(
    () => ({ scales: { y: { beginAtZero: true, ticks: { callback: (v) => `${v}%` } } } }),
    [],
  );

  return (
    <div className="inspector">
      <form className="inspector__form" onSubmit={submit}>
        <label className={`search-input ${invalid ? 'invalid' : ''}`}>
          <Search size={15} />
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="CVE-2024-3400"
            aria-label="CVE identifier"
          />
        </label>
        <button type="submit" className="btn btn--primary btn--sm">
          Inspect
        </button>
      </form>
      {invalid && <p className="field-error">Use the format CVE-YYYY-NNNN.</p>}

      {!cveId && <EmptyState title="No CVE selected" message="Select a row in any table or search a CVE identifier." />}
      {cveId && detail.loading && <Loader label={`Querying NVD and EPSS for ${cveId}…`} />}
      {cveId && detail.error && !detail.data && <ErrorNotice error={detail.error} onRetry={detail.reload} />}

      {cveId && detail.data && (
        <div className="inspector__body">
          <div className="inspector__head">
            <h4 className="mono">{cveId}</h4>
            {detail.data.cve && <SeverityBadge severity={detail.data.cve.severity} score={detail.data.cve.score} />}
            {(kev || detail.data.cve?.inKev) && (
              <span className="tag tag--danger">
                <Flame size={11} /> Known exploited
              </span>
            )}
          </div>

          {detail.data.cve ? (
            <>
              <p className="inspector__desc">{detail.data.cve.description}</p>
              <dl className="kv-grid">
                <div>
                  <dt>Published</dt>
                  <dd>{formatDate(detail.data.cve.published + 'Z')}</dd>
                </div>
                <div>
                  <dt>NVD status</dt>
                  <dd>{detail.data.cve.status}</dd>
                </div>
                <div>
                  <dt>CVSS</dt>
                  <dd>{detail.data.cve.cvssVersion ? `v${detail.data.cve.cvssVersion}` : '—'}</dd>
                </div>
                <div>
                  <dt>Attack vector</dt>
                  <dd>{detail.data.cve.attackVector?.toLowerCase() || '—'}</dd>
                </div>
                <div>
                  <dt>Weakness</dt>
                  <dd>{detail.data.cve.cwes.join(', ') || '—'}</dd>
                </div>
                <div>
                  <dt>EPSS percentile</dt>
                  <dd>{detail.data.epss ? formatPercent(detail.data.epss.current.percentile, 1) : '—'}</dd>
                </div>
              </dl>
              {detail.data.cve.vector && <code className="vector">{detail.data.cve.vector}</code>}
            </>
          ) : (
            <ErrorNotice compact error={detail.data.nvdError || { message: 'CVE not found in NVD.' }} />
          )}

          {kev && (
            <div className="callout callout--danger">
              <strong>CISA KEV — added {formatDate(kev.dateAdded + 'T00:00:00Z')}</strong>
              <p>{kev.requiredAction}</p>
              <small>Federal remediation due {formatDate(kev.dueDate + 'T00:00:00Z')}</small>
            </div>
          )}

          {series.length > 1 ? (
            <>
              <h5 className="inspector__sub">EPSS trend · last {series.length} days</h5>
              <LineChart labels={chartLabels} datasets={chartData} height={170} options={chartOptions} label="EPSS trend" />
            </>
          ) : (
            <p className="muted small">No EPSS history published for this CVE yet.</p>
          )}

          <a
            className="link-inline"
            href={`https://nvd.nist.gov/vuln/detail/${cveId}`}
            target="_blank"
            rel="noreferrer"
          >
            Open full NVD record <ExternalLink size={12} />
          </a>
        </div>
      )}
    </div>
  );
}
