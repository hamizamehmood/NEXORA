import { useApiResource } from '../../hooks/useApiResource.js';
import { usePreferences } from '../../hooks/usePreferences.jsx';
import { fetchRecentCves, summarizeCves } from '../../services/api/nvd.js';
import { fetchKevCatalog, summarizeKev } from '../../services/api/kev.js';
import { fetchEpssFor, fetchTopEpss } from '../../services/api/epss.js';

export function useRecentCves() {
  const { preferences } = usePreferences();
  const days = preferences.nvdWindowDays;
  const sample = preferences.nvdSampleSize;
  return useApiResource(
    async ({ force }) => {
      const result = await fetchRecentCves({ days, sample, force });
      return { ...result, summary: summarizeCves(result.cves) };
    },
    [days, sample],
  );
}

export function useKev() {
  return useApiResource(async ({ force }) => {
    const catalog = await fetchKevCatalog({ force });
    return { catalog, summary: summarizeKev(catalog) };
  }, []);
}

export function useTopEpss(limit = 25) {
  return useApiResource(({ force }) => fetchTopEpss({ limit, force }), [limit]);
}

export function useEpssScores(ids) {
  const key = ids.join(',');
  return useApiResource(({ force }) => fetchEpssFor(ids, { force }), [key], { enabled: ids.length > 0 });
}
