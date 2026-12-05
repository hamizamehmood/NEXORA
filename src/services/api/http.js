import { API_SOURCES } from './sources.js';
import { recordCacheHit, recordFailure, recordSuccess } from '../apiHealth.js';

const DEFAULT_TTL_MS = 25 * 60 * 1000;
const DEFAULT_TIMEOUT_MS = 30000;
const RETRYABLE = new Set([408, 425, 429, 500, 502, 503, 504]);

const cache = new Map();
const inflight = new Map();
const sourceQueues = new Map();
const lastRequestAt = new Map();

export class ApiError extends Error {
  constructor(message, { sourceId, status = null, kind = 'http' } = {}) {
    super(message);
    this.name = 'ApiError';
    this.sourceId = sourceId;
    this.status = status;
    this.kind = kind;
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Serialises requests per source to honour documented rate limits (e.g. NVD). */
function throttled(sourceId, task) {
  const gap = API_SOURCES[sourceId]?.minGapMs;
  if (!gap) return task();
  const previous = sourceQueues.get(sourceId) || Promise.resolve();
  const run = previous.then(async () => {
    const wait = (lastRequestAt.get(sourceId) || 0) + gap - Date.now();
    if (wait > 0) await sleep(wait);
    lastRequestAt.set(sourceId, Date.now());
    return task();
  });
  sourceQueues.set(sourceId, run.catch(() => {}));
  return run;
}

async function attempt(url, { sourceId, timeoutMs, parse }) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const started = performance.now();
  try {
    const res = await fetch(url, { signal: controller.signal, headers: { Accept: 'application/json' } });
    if (!res.ok) {
      const latency = performance.now() - started;
      const error = new ApiError(`HTTP ${res.status} ${res.statusText || ''}`.trim(), {
        sourceId,
        status: res.status,
      });
      recordFailure(sourceId, { latency, statusCode: res.status, error: error.message });
      throw error;
    }
    const body = parse === 'text' ? await res.text() : await res.json();
    recordSuccess(sourceId, { latency: performance.now() - started, statusCode: res.status });
    return body;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    const latency = performance.now() - started;
    const timedOut = err.name === 'AbortError';
    const message = timedOut
      ? `Request timed out after ${Math.round(timeoutMs / 1000)}s`
      : err instanceof SyntaxError
        ? 'Malformed response from provider'
        : 'Network error (offline, blocked or CORS rejected)';
    recordFailure(sourceId, { latency, error: message });
    throw new ApiError(message, { sourceId, kind: timedOut ? 'timeout' : 'network' });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Fetches JSON from a third-party API directly from the browser.
 *
 * Responses are cached in memory for `ttlMs` so that several widgets sharing a
 * dataset trigger a single request. `force` bypasses the cache (used by the
 * refresh manager) unless the provider imposes a minimum re-download interval.
 */
export async function fetchJson(url, options = {}) {
  const {
    sourceId,
    force = false,
    ttlMs = DEFAULT_TTL_MS,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    retries = 2,
    parse = 'json',
  } = options;
  const minIntervalMs = API_SOURCES[sourceId]?.minIntervalMs || 0;
  const cached = cache.get(url);
  const age = cached ? Date.now() - cached.fetchedAt : Infinity;

  if (cached && (age < minIntervalMs || (!force && age < ttlMs))) {
    recordCacheHit(sourceId);
    return cached.data;
  }
  if (inflight.has(url)) return inflight.get(url);

  const request = (async () => {
    let lastError;
    for (let i = 0; i <= retries; i += 1) {
      try {
        const data = await throttled(sourceId, () => attempt(url, { sourceId, timeoutMs, parse }));
        cache.set(url, { data, fetchedAt: Date.now() });
        return data;
      } catch (err) {
        lastError = err;
        const retryable = err.kind !== 'http' || RETRYABLE.has(err.status);
        if (!retryable || i === retries) break;
        await sleep(1500 * 2 ** i);
      }
    }
    if (cached) {
      // Serve stale data rather than blanking the dashboard; the health monitor shows the failure.
      return cached.data;
    }
    throw lastError;
  })();

  inflight.set(url, request);
  try {
    return await request;
  } finally {
    inflight.delete(url);
  }
}

export function buildUrl(base, params = {}) {
  const query = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return query ? `${base}?${query}` : base;
}
