import { useApiResource } from '../../hooks/useApiResource.js';
import { fetchStationConditions, fetchStations } from '../../services/api/noaaTides.js';
import { fetchMarineConditions } from '../../services/api/openMeteoMarine.js';

export function useStations() {
  return useApiResource(({ force }) => fetchStations({ force }), []);
}

export function useStationConditions(station) {
  return useApiResource(({ force }) => fetchStationConditions(station, { force }), [station?.id], {
    enabled: Boolean(station),
  });
}

export function useMarine(lat, lon) {
  const ready = Number.isFinite(lat) && Number.isFinite(lon);
  return useApiResource(({ force }) => fetchMarineConditions(lat, lon, { force }), [lat, lon], { enabled: ready });
}
