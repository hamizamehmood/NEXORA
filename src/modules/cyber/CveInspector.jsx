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
    () => [{ label: '30-day attack chance (%)', data: series.map((p) => p.epss * 100), color: PALETTE.rose }],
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
            placeholder="Search any ID e.g. CVE-2024-3400"
            aria-label="Flaw identifier"
          />
        </label>
        <button type="submit" className="btn btn--primary btn--sm">
          Inspect
        </button>
      </form>
      {invalid && <p className="field-error">Use the format CVE-YYYY-NNNN (for example CVE-2024-3400).</p>}

      {!cveId && <EmptyState title="Pick any flaw" message="Click any row in the tables or type a CVE ID above to see its plain-English breakdown." />}
      {cveId && detail.loading && <Loader label={`Fetching official NIST & FIRST details for ${cveId}…`} />}
      {cveId && detail.error && !detail.data && <ErrorNotice error={detail.error} onRetry={detail.reload} />}

      {cveId && detail.data && (
        <div className="inspector__body">
          <div className="inspector__head">
            <h4 className="mono">{cveId}</h4>
            {detail.data.cve && <SeverityBadge severity={detail.data.cve.severity} score={detail.data.cve.score} />}
            {(kev || detail.data.cve?.inKev) && (
              <span className="tag tag--danger">
                <Flame size={11} /> Confirmed in real attacks
              </span>
            )}
          </div>

          {detail.data.cve ? (
            <>
              <p className="inspector__desc">{detail.data.cve.description}</p>
              <dl className="kv-grid">
                <div>
                  <dt>Published date</dt>
                  <dd>{formatDate(detail.data.cve.published + 'Z')}</dd>
                </div>
                <div>
                  <dt>30-day attack chance</dt>
                  <dd className="mono">
                    {detail.data.epss?.current?.epss != null ? formatPercent(detail.data.epss.current.epss, 2) : '—'}
                  </dd>
                </div>
                <div>
                  <dt>Danger scale</dt>
                  <dd>{detail.data.cve.cvssVersion ? `CVSS v${detail.data.cve.cvssVersion}` : '—'}</dd>
                </div>
                <div>
                  <dt>How attackers reach it</dt>
                  <dd>{detail.data.cve.attackVector?.toLowerCase() || '—'}</dd>
                </div>
                <div>
                  <dt>Bug category (CWE)</dt>
                  <dd>{detail.data.cve.cwes.join(', ') || '—'}</dd>
                </div>
                <div>
                  <dt>Risk rank vs all flaws</dt>
                  <dd>{detail.data.epss ? `Higher than ${formatPercent(detail.data.epss.current.percentile, 1)}` : '—'}</dd>
                </div>
              </dl>
              {detail.data.cve.vector && <code className="vector">{detail.data.cve.vector}</code>}
            </>
          ) : (
            <ErrorNotice compact error={detail.data.nvdError || { message: 'Flaw ID not found in NIST NVD.' }} />
          )}

          {kev && (
            <div className="callout callout--danger">
              <strong>CISA Active Attack Alert — added {formatDate(kev.dateAdded + 'T00:00:00Z')}</strong>
              <p>{kev.requiredAction}</p>
              <small>Recommended patch deadline: {formatDate(kev.dueDate + 'T00:00:00Z')}</small>
            </div>
          )}

          {series.length > 1 ? (
            <>
              <h5 className="inspector__sub">30-day attack likelihood trend ({series.length} days)</h5>
              <LineChart labels={chartLabels} datasets={chartData} height={170} options={chartOptions} label="Attack chance trend" />
            </>
          ) : (
            <p className="muted small">FIRST EPSS has not published a multi-day trend for this flaw yet.</p>
          )}

          <a
            className="link-inline"
            href={`https://nvd.nist.gov/vuln/detail/${cveId}`}
            target="_blank"
            rel="noreferrer"
          >
            Read official NIST report <ExternalLink size={12} />
          </a>
        </div>
      )}
    </div>
  );
}
