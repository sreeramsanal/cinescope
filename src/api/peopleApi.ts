import { tmdbGet } from './tmdbClient';
import type { PaginatedResponse } from '../types/movie';
import type { PersonDetails, PersonSummary } from '../types/person';

export async function getPopularPeople(
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<PersonSummary>> {
  const res = await tmdbGet<PaginatedResponse<PersonSummary>>('/person/popular', {
    params: { page, language: 'en-US' },
    signal,
  });
  return {
    ...res,
    results: res.results.filter((p) => !p.adult && Boolean(p.profile_path)),
  };
}

export async function searchPeople(
  query: string,
  page = 1,
  signal?: AbortSignal
): Promise<PaginatedResponse<PersonSummary>> {
  const trimmed = query.trim();
  if (!trimmed) {
    return { page: 1, results: [], total_pages: 0, total_results: 0 };
  }
  const res = await tmdbGet<PaginatedResponse<PersonSummary>>('/search/person', {
    params: { query: trimmed, include_adult: false, page, language: 'en-US' },
    signal,
  });
  return {
    ...res,
    results: res.results.filter((p) => !p.adult),
  };
}

export async function getPersonDetails(
  personId: number,
  signal?: AbortSignal
): Promise<PersonDetails> {
  return tmdbGet<PersonDetails>(`/person/${personId}`, {
    params: { language: 'en-US' },
    signal,
  });
}

