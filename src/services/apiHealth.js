import { API_SOURCES, SOURCE_LIST } from './api/sources.js';

const HISTORY_LIMIT = 60;
const SLOW_THRESHOLD_MS = 4000;

function emptyRecord(id) {
  return {
    id,
    status: 'unknown',
    lastLatency: null,
    lastStatusCode: null,
    lastSuccessAt: null,
    lastFailureAt: null,
    lastError: null,
    lastCheckedAt: null,
    successCount: 0,
    failureCount: 0,
    cacheHits: 0,
    consecutiveFailures: 0,
    history: [],
  };
}

let records = Object.fromEntries(SOURCE_LIST.map((s) => [s.id, emptyRecord(s.id)]));
const listeners = new Set();

function emit() {
  for (const fn of listeners) fn();
}

function update(id, mutate) {
  const current = records[id] || emptyRecord(id);
  const next = mutate({ ...current, history: [...current.history] });
  next.status = deriveStatus(next);
  records = { ...records, [id]: next };
  emit();
}

function deriveStatus(r) {
  if (!r.lastCheckedAt) return 'unknown';
  if (r.consecutiveFailures >= 2) return 'down';
  if (r.consecutiveFailures === 1) return r.lastSuccessAt ? 'degraded' : 'down';
  if (r.lastLatency != null && r.lastLatency > SLOW_THRESHOLD_MS) return 'degraded';
  return 'operational';
}

export function recordSuccess(id, { latency, statusCode }) {
  update(id, (r) => {
    const now = Date.now();
    r.lastLatency = latency;
    r.lastStatusCode = statusCode;
    r.lastSuccessAt = now;
    r.lastCheckedAt = now;
    r.successCount += 1;
    r.consecutiveFailures = 0;
    r.history.push({ t: now, latency, ok: true });
    if (r.history.length > HISTORY_LIMIT) r.history.shift();
    return r;
  });
}

export function recordFailure(id, { latency, statusCode, error }) {
  update(id, (r) => {
    const now = Date.now();
    r.lastLatency = latency;
    r.lastStatusCode = statusCode ?? null;
    r.lastFailureAt = now;
    r.lastCheckedAt = now;
    r.lastError = error;
    r.failureCount += 1;
    r.consecutiveFailures += 1;
    r.history.push({ t: now, latency, ok: false });
    if (r.history.length > HISTORY_LIMIT) r.history.shift();
    return r;
  });
}

export function recordCacheHit(id) {
  update(id, (r) => {
    r.cacheHits += 1;
    return r;
  });
}

export function getHealthSnapshot() {
  return records;
}

export function subscribeHealth(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function summarizeHealth(snapshot = records) {
  const list = Object.values(snapshot);
  const counts = { operational: 0, degraded: 0, down: 0, unknown: 0 };
  for (const r of list) counts[r.status] += 1;
  const checked = list.filter((r) => r.lastLatency != null);
  const avgLatency = checked.length
    ? checked.reduce((sum, r) => sum + r.lastLatency, 0) / checked.length
    : null;
  const totalCalls = list.reduce((s, r) => s + r.successCount + r.failureCount, 0);
  const totalOk = list.reduce((s, r) => s + r.successCount, 0);
  let overall = 'unknown';
  if (counts.down > 0) overall = counts.down === list.length ? 'down' : 'degraded';
  else if (counts.degraded > 0) overall = 'degraded';
  else if (counts.operational > 0) overall = 'operational';
  return {
    ...counts,
    total: list.length,
    checked: list.length - counts.unknown,
    avgLatency,
    successRate: totalCalls ? totalOk / totalCalls : null,
    overall,
  };
}

/** Sends the lightweight diagnostic request defined for a source. */
export async function probeSource(id, timeoutMs = 15000) {
  const source = API_SOURCES[id];
  if (!source?.probe) return;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetch(source.probe.url, {
      method: source.probe.method || 'GET',
      signal: controller.signal,
      cache: 'no-store',
    });
    const latency = performance.now() - started;
    if (!res.ok) {
      recordFailure(id, { latency, statusCode: res.status, error: `HTTP ${res.status} ${res.statusText}` });
    } else {
      recordSuccess(id, { latency, statusCode: res.status });
    }
  } catch (err) {
    const latency = performance.now() - started;
    const message = err.name === 'AbortError' ? `Timed out after ${timeoutMs / 1000}s` : 'Network or CORS error';
    recordFailure(id, { latency, error: message });
  } finally {
    clearTimeout(timer);
  }
}

export function probeAll() {
  return Promise.allSettled(SOURCE_LIST.map((s) => probeSource(s.id)));
}
