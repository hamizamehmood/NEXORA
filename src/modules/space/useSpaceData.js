import { useApiResource } from '../../hooks/useApiResource.js';
import { fetchSatelliteGroup, summarizeSatellites } from '../../services/api/celestrak.js';

export function useSatelliteGroup(group) {
  return useApiResource(
    async ({ force }) => {
      const satellites = await fetchSatelliteGroup(group, { force });
      return { group, satellites, summary: summarizeSatellites(satellites) };
    },
    [group],
  );
}
