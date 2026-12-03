export type SupportedLanguageCode = 'ml' | 'ta' | 'te' | 'hi' | 'kn' | 'en';

export type IndianLanguageCode = 'ml' | 'ta' | 'te' | 'hi' | 'kn';

export interface Genre {
  id: number;
  name: string;
}

export interface SpokenLanguage {
  english_name: string;
  iso_639_1: string;
  name: string;
}

export interface ProductionCountry {
  iso_3166_1: string;
  name: string;
}

export interface ProductionCompany {
  id: number;
  logo_path: string | null;
  name: string;
  origin_country: string;
}

export interface MovieSummary {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  vote_average: number;
  vote_count: number;
  popularity: number;
  original_language: string;
  genre_ids: number[];
  adult: boolean;
  video?: boolean;
}

export interface MovieVideo {
  id: string;
  iso_639_1: string;
  iso_3166_1: string;
  key: string;
  name: string;
  official: boolean;
  published_at: string;
  site: string;
  size: number;
  type: string;
}

export interface MovieImage {
  aspect_ratio: number;
  height: number;
  iso_639_1: string | null;
  file_path: string;
  vote_average: number;
  vote_count: number;
  width: number;
}

export interface MovieReview {
  id: string;
  author: string;
  author_details: {
    name: string;
    username: string;
    avatar_path: string | null;
    rating: number | null;
  };
  content: string;
  created_at: string;
  updated_at: string;
  url: string;
}

export interface WatchProviderItem {
  logo_path: string;
  provider_id: number;
  provider_name: string;
  display_priority: number;
}

export interface CountryWatchProviders {
  link?: string;
  flatrate?: WatchProviderItem[];
  rent?: WatchProviderItem[];
  buy?: WatchProviderItem[];
  free?: WatchProviderItem[];
  ads?: WatchProviderItem[];
}

export interface WatchProvidersResponse {
  id?: number;
  results: Record<string, CountryWatchProviders>;
}

export interface KeywordItem {
  id: number;
  name: string;
}

export interface ExternalIds {
  imdb_id: string | null;
  wikidata_id?: string | null;
  facebook_id: string | null;
  instagram_id: string | null;
  twitter_id: string | null;
}

export interface CastMember {
  id: number;
  name: string;
  original_name: string;
  profile_path: string | null;
  character: string;
  order: number;
  known_for_department: string;
  adult?: boolean;
}

export interface CrewMember {
  id: number;
  name: string;
  original_name: string;
  profile_path: string | null;
  department: string;
  job: string;
  known_for_department: string;
  adult?: boolean;
}

export interface MovieCredits {
  id?: number;
  cast: CastMember[];
  crew: CrewMember[];
}

export interface MovieDetails {
  id: number;
  title: string;
  original_title: string;
  tagline: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  runtime: number | null;
  vote_average: number;
  vote_count: number;
  popularity: number;
  original_language: string;
  spoken_languages: SpokenLanguage[];
  production_countries: ProductionCountry[];
  production_companies: ProductionCompany[];
  genres: Genre[];
  status: string;
  budget: number;
  revenue: number;
  homepage: string | null;
  imdb_id: string | null;
  adult: boolean;
  credits?: MovieCredits;
  videos?: { results: MovieVideo[] };
  images?: {
    backdrops: MovieImage[];
    posters: MovieImage[];
    logos?: MovieImage[];
  };
  reviews?: {
    results: MovieReview[];
    total_results: number;
  };
  similar?: {
    results: MovieSummary[];
  };
  recommendations?: {
    results: MovieSummary[];
  };
  'watch/providers'?: WatchProvidersResponse;
  external_ids?: ExternalIds;
  keywords?: {
    keywords: KeywordItem[];
  };
}

export interface PaginatedResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface DiscoverFilters {
  query?: string;
  with_original_language?: string;
  origin_country?: string;
  with_genres?: string;
  primary_release_year?: number;
  release_date_gte?: string;
  release_date_lte?: string;
  vote_average_gte?: number;
  vote_count_gte?: number;
  sort_by?:
    | 'popularity.desc'
    | 'popularity.asc'
    | 'vote_average.desc'
    | 'vote_average.asc'
    | 'primary_release_date.desc'
    | 'primary_release_date.asc'
    | 'revenue.desc';
  page?: number;
}

