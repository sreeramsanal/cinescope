const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

export class TmdbApiError extends Error {
  public readonly status: number;
  public readonly code: 'MISSING_TOKEN' | 'UNAUTHORIZED' | 'NOT_FOUND' | 'RATE_LIMITED' | 'NETWORK' | 'API_ERROR';

  constructor(
    message: string,
    status: number,
    code: TmdbApiError['code']
  ) {
    super(message);
    this.name = 'TmdbApiError';
    this.status = status;
    this.code = code;
  }
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const DEFAULT_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const MAX_CONCURRENT_REQUESTS = 8;
const responseCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

let activeRequests = 0;
const waitQueue: Array<() => void> = [];

async function acquireSlot(signal?: AbortSignal): Promise<void> {
  if (signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }
  if (activeRequests < MAX_CONCURRENT_REQUESTS) {
    activeRequests++;
    return;
  }
  await new Promise<void>((resolve, reject) => {
    const onAbort = () => {
      const idx = waitQueue.indexOf(wake);
      if (idx !== -1) waitQueue.splice(idx, 1);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    const wake = () => {
      signal?.removeEventListener('abort', onAbort);
      activeRequests++;
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
    waitQueue.push(wake);
  });
}

function releaseSlot(): void {
  activeRequests = Math.max(0, activeRequests - 1);
  const next = waitQueue.shift();
  if (next) next();
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function getTmdbToken(): string {
  const token = import.meta.env.VITE_TMDB_READ_ACCESS_TOKEN;
  return typeof token === 'string' ? token.trim() : '';
}

export function isTmdbConfigured(): boolean {
  const token = getTmdbToken();
  return token.length > 10 && token !== 'your_tmdb_read_access_token_here';
}

export function clearTmdbCache(): void {
  responseCache.clear();
}

export interface TmdbRequestOptions {
  params?: Record<string, string | number | boolean | undefined | null>;
  signal?: AbortSignal;
  ttlMs?: number;
  skipCache?: boolean;
  /** When true, aborts the underlying HTTP request immediately if signal aborts (ideal for typeahead search). */
  abortable?: boolean;
}

function buildUrl(
  endpoint: string,
  params?: Record<string, string | number | boolean | undefined | null>
): string {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = new URL(`${TMDB_BASE_URL}${cleanEndpoint}`);

  if (params) {
    const sortedKeys = Object.keys(params).sort();
    for (const key of sortedKeys) {
      const value = params[key];
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, String(value));
      }
    }
  }

  return url.toString();
}

function raceWithAbort<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise;
  if (signal.aborted) {
    return Promise.reject(new DOMException('Aborted', 'AbortError'));
  }
  return new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(new DOMException('Aborted', 'AbortError'));
    signal.addEventListener('abort', onAbort, { once: true });
    promise.then(
      (val) => {
        signal.removeEventListener('abort', onAbort);
        resolve(val);
      },
      (err) => {
        signal.removeEventListener('abort', onAbort);
        reject(err);
      }
    );
  });
}

export async function tmdbGet<T>(
  endpoint: string,
  options: TmdbRequestOptions = {}
): Promise<T> {
  const token = getTmdbToken();
  if (!isTmdbConfigured()) {
    throw new TmdbApiError(
      'TMDb Read Access Token is missing. Add VITE_TMDB_READ_ACCESS_TOKEN to your .env file to load live cinema data.',
      0,
      'MISSING_TOKEN'
    );
  }

  if (options.signal?.aborted) {
    throw new DOMException('Aborted', 'AbortError');
  }

  const url = buildUrl(endpoint, options.params);
  const ttlMs = options.ttlMs ?? DEFAULT_CACHE_TTL_MS;

  if (!options.skipCache) {
    const cached = responseCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    if (cached) {
      responseCache.delete(url);
    }

    const pending = inFlightRequests.get(url);
    if (pending) {
      return raceWithAbort(pending as Promise<T>, options.signal);
    }
  }

  const fetchSignal = options.abortable ? options.signal : undefined;

  const execute = async (): Promise<T> => {
    const maxAttempts = 3;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      await acquireSlot(fetchSignal);
      let response: Response;
      try {
        response = await fetch(url, {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
            accept: 'application/json',
          },
          signal: fetchSignal,
        });
      } catch (err) {
        releaseSlot();
        if (err instanceof DOMException && err.name === 'AbortError') {
          throw err;
        }
        if (attempt < maxAttempts - 1) {
          await delay(250 * (attempt + 1));
          continue;
        }
        throw new TmdbApiError(
          'Unable to reach TMDb servers. Please check your internet connection and retry.',
          0,
          'NETWORK'
        );
      }

      if (response.status === 429 && attempt < maxAttempts - 1) {
        releaseSlot();
        const retryAfter = Number(response.headers.get('Retry-After'));
        const waitMs = Number.isFinite(retryAfter) && retryAfter > 0 ? retryAfter * 1000 : 500 * (attempt + 1);
        await delay(Math.min(waitMs, 2500));
        continue;
      }

      if (!response.ok) {
        let statusMessage = `TMDb request failed (${response.status})`;
        try {
          const errBody = (await response.json()) as { status_message?: string };
          if (errBody?.status_message) {
            statusMessage = errBody.status_message;
          }
        } catch {
          // ignore non-json error body
        }
        releaseSlot();

        if (response.status === 401 || response.status === 403) {
          throw new TmdbApiError(
            'Invalid or expired TMDb Read Access Token. Verify VITE_TMDB_READ_ACCESS_TOKEN.',
            response.status,
            'UNAUTHORIZED'
          );
        }
        if (response.status === 404) {
          throw new TmdbApiError('Requested film or archive resource was not found on TMDb.', 404, 'NOT_FOUND');
        }
        if (response.status === 429) {
          throw new TmdbApiError(
            'TMDb rate limit reached. Please wait a moment and try again.',
            429,
            'RATE_LIMITED'
          );
        }
        throw new TmdbApiError(statusMessage, response.status, 'API_ERROR');
      }

      const data = (await response.json()) as T;
      releaseSlot();

      if (!options.skipCache) {
        responseCache.set(url, {
          data,
          expiresAt: Date.now() + ttlMs,
        });
      }
      return data;
    }

    throw new TmdbApiError('Unable to reach TMDb servers.', 0, 'NETWORK');
  };

  if (!options.skipCache && !options.abortable) {
    const sharedPromise = execute().finally(() => {
      inFlightRequests.delete(url);
    });
    inFlightRequests.set(url, sharedPromise);
    return raceWithAbort(sharedPromise, options.signal);
  }

  return execute();
}
