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
const responseCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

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
  }

  // Only share in-flight requests if no custom signal or if signal isn't already aborted
  if (!options.signal && !options.skipCache) {
    const pending = inFlightRequests.get(url);
    if (pending) {
      return (await pending) as T;
    }
  }

  const execute = async (): Promise<T> => {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${token}`,
          accept: 'application/json',
        },
        signal: options.signal,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      throw new TmdbApiError(
        'Unable to reach TMDb servers. Please check your internet connection and retry.',
        0,
        'NETWORK'
      );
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
    if (!options.skipCache) {
      responseCache.set(url, {
        data,
        expiresAt: Date.now() + ttlMs,
      });
    }
    return data;
  };

  if (!options.signal && !options.skipCache) {
    const promise = execute().finally(() => {
      inFlightRequests.delete(url);
    });
    inFlightRequests.set(url, promise);
    return promise;
  }

  return execute();
}

