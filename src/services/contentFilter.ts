import type { KeywordItem, MovieDetails, MovieSummary } from '../types/movie';

/**
 * Configurable default TMDb movie IDs excluded from all CineScope surfaces.
 * Users can also add/remove IDs locally via the Report / Hide action.
 */
export const DEFAULT_BLOCKED_MOVIE_IDS: ReadonlySet<number> = new Set([
  // Explicit adult / erotic titles known to slip past include_adult=false
  216015, // Fifty Shades of Grey
  341174, // Fifty Shades Darker
  337167, // Fifty Shades Freed
  664413, // 365 Days
  829557, // 365 Days: This Day
  829560, // The Next 365 Days
  292431, // Love (2015)
  384798, // Below Her Mouth
  576156, // After
  613504, // After We Collided
  744275, // After We Fell
  744276, // After Ever Happy
  820525, // After Everything
  442062, // Newness
  192134, // Nymphomaniac: Vol. I
  249397, // Nymphomaniac: Vol. II
  157849, // Blue Is the Warmest Colour
  579583, // The Voyeurs
  619979, // Deep Water
  774825, // Lady Chatterley's Lover (2022)
  10912,  // Emmanuelle
  11219,  // Emmanuelle 2
  11663,  // Caligula
  10802,  // Showgirls
  10068,  // 9 1/2 Weeks
]);

/**
 * Verified TMDb keyword IDs representing explicit adult, erotic, softcore,
 * pornographic, sexploitation, pink film, BDSM, or fetish classifications.
 * Passed via `without_keywords` on /discover/movie and checked against
 * /movie/{id}/keywords on list and detail endpoints.
 */
export const PROHIBITED_TMDB_KEYWORD_IDS: readonly number[] = [
  256466, // erotic
  155691, // erotic vignettes
  302868, // erotic comedy
  298666, // erotic romance
  352503, // erotic theater
  11275,  // erotic dance
  337325, // erotic anthology
  256603, // erotic masseuse
  226010, // erotic stories
  226161, // erotic massage
  207767, // erotic thriller
  207807, // erotic fantasy
  343572, // erotic film
  343713, // erotic wrestling
  328992, // erotic asphyxiation
  238098, // erotic art
  190370, // erotic movie
  192119, // erotic photography
  192628, // erotic novel
  240530, // erotic horror
  155477, // softcore
  382870, // gay softcore
  389641, // porn
  155139, // porn parody
  7344,   // porn star
  15197,  // porn director
  187522, // porn magazine
  345881, // porn classic
  345933, // porn films
  322288, // alternative porn
  2727,   // porn actor
  158436, // porn actress
  246422, // porn tape
  334945, // reality porn
  334276, // porn website
  190366, // feature porn
  445,    // pornography
  238355, // gay pornography
  6443,   // child pornography
  335703, // trans pornography
  154986, // gonzo pornography
  347722, // lesbian pornography
  331947, // bisexual pornography
  364927, // alt pornography
  364146, // post-pornography
  176511, // pornographer
  10053,  // sexploitation
  335048, // sexsploitation
  159551, // pink film
  158713, // bdsm
  325693, // erotica
  350793, // greek erotica
  334900, // swedish erotica
  238059, // gay erotica
  219371, // vintage erotica
  355313, // lesbian erotica
  372609, // historic erotica
  380384, // russian erotica
  380427, // non-nude erotica
  325692, // hotel erotica cabo
  344391, // erotico
  251175, // erotism
  342391, // erotiek
  314184, // erotik
  1664,   // eroticism
  368454, // erotiismo
  267122, // sex
  155301, // rough sex
  155535, // interracial sex
  166136, // virtual sex
  183728, // sex tape
  281741, // nudity
  389252, // natural nudity
  10031,  // nudism
  213417, // nudist
  384245, // nudie
  246601, // nude
  193724, // nude beach
  327109, // nude dancing
  358249, // nude massage
  6593,   // stripper
  164865, // male stripper
  374198, // strippers
  198385, // hentai
  384581, // hentai adaptation
  195669, // ecchi
  180340, // voyeur
  178649, // voyeurism
  2699,   // fetish
  333088, // lesbian - fetish
  230905, // foot fetish
  272673, // sexual fetish
  370714, // busty fetish
  370976, // boobs fetish
  33841,  // incest
  13059,  // prostitution
  284535, // adult video
  360629, // adult
  9785,   // perversion
  9888,   // spanking
];

export const PROHIBITED_KEYWORD_ID_SET: ReadonlySet<number> = new Set(
  PROHIBITED_TMDB_KEYWORD_IDS
);

/**
 * Explicit sexual / pornographic / erotic keyword patterns.
 * Applied to TMDb keyword tags (not general Romance genres).
 */
const PROHIBITED_KEYWORD_PATTERNS: readonly RegExp[] = [
  /\bporn(ography|ographic|ographer|o)?\b/i,
  /\berotic(a|ism|o|k)?\b/i,
  /\berotism\b/i,
  /\bsoftcore\b/i,
  /\bhardcore\b/i,
  /\bxxx\b/i,
  /\bstrip\s*club\b/i,
  /\bstripper(s)?\b/i,
  /\bbdsm\b/i,
  /\bfetish(ism)?\b/i,
  /\bnud(e|ism|ist|ity|ie)\b/i,
  /\bsex\s*ploitation\b/i,
  /\bsexs?ploitation\b/i,
  /\bpink\s*film\b/i,
  /\badult\s*(film|video|cinema|industry|entertainment|movie)\b/i,
  /\bexplicit\s*(sex|nudity|erotic)\b/i,
  /\bcamgirl\b/i,
  /\bescort\s*service\b/i,
  /\bbrothel\b/i,
  /\bpimp\b/i,
  /\bhentai\b/i,
  /\becchi\b/i,
  /\bperversion\b/i,
  /\bspanking\b/i,
  /\bvoyeur(ism)?\b/i,
  /\bprostitut(e|ion)\b/i,
  /\bincest\b/i,
  /^sex$/i,
  /\b(rough|interracial|virtual|group|oral|anal)\s+sex\b/i,
  /\bsex\s+(tape|worker|club|party|slave|shop)\b/i,
];

/**
 * Explicit patterns scanned against movie title, original_title, and overview
 * on list endpoints before keyword metadata is loaded.
 * Carefully scoped so ordinary Romance movies are NOT blocked.
 */
const PROHIBITED_TITLE_OR_OVERVIEW_PATTERNS: readonly RegExp[] = [
  /\bporn(ography|ographic|ographer|o)?\b/i,
  /\berotic(a|ism|o|k|ally)?\b/i,
  /\berotism\b/i,
  /\bsoftcore\b/i,
  /\bhardcore\b/i,
  /\bxxx\b/i,
  /\bsexs?ploitation\b/i,
  /\bpink\s*film\b/i,
  /\bbdsm\b/i,
  /\bhentai\b/i,
  /\becchi\b/i,
  /\bplayboy\b/i,
  /\bpenthouse\b/i,
  /\bkamasutra\b/i,
  /\bkama\s+sutra\b/i,
  /\bnudism\b/i,
  /\bnudist\b/i,
  /\bnudie\b/i,
  /\bstrip\s*club\b/i,
  /\bstripper(s)?\b/i,
  /\bcamgirl\b/i,
  /\bonlyfans\b/i,
  /\bescort\s*service\b/i,
  /\bcall\s*girl\b/i,
  /\bbrothel\b/i,
  /\bmassage\s*parlor\b/i,
  /\bsex\s*(tape|worker|club|shop|dungeon|show|doll)\b/i,
  /\badult\s*(film|video|movie|entertainment)\b/i,
  /\bvoyeur(ism|istic)?\b/i,
  /\bfetish(ism)?\b/i,
  /\bthreesome\b/i,
  /\borgy\b/i,
  /\bswinger(s)?\b/i,
  /\bsensual\s+(anthology|tales|stories|massage|encounter)\b/i,
];

export type FilterableMovie = Pick<
  MovieSummary,
  'id' | 'title' | 'original_title' | 'overview' | 'adult'
> & {
  keywords?: { keywords?: KeywordItem[] } | KeywordItem[];
  poster_path?: string | null;
  vote_count?: number;
};

let runtimeUserBlockedIds: Set<number> = new Set();

export function syncUserBlockedMovieIds(ids: number[]): void {
  runtimeUserBlockedIds = new Set(ids.filter((id) => Number.isInteger(id) && id > 0));
}

export function isMovieBlockedById(movieId: number, userBlockedIds?: ReadonlySet<number>): boolean {
  if (!Number.isInteger(movieId) || movieId <= 0) return true;
  if (DEFAULT_BLOCKED_MOVIE_IDS.has(movieId)) return true;
  if (runtimeUserBlockedIds.has(movieId)) return true;
  if (userBlockedIds?.has(movieId)) return true;
  return false;
}

function extractKeywordItems(movie: FilterableMovie): KeywordItem[] {
  if (!movie.keywords) return [];
  if (Array.isArray(movie.keywords)) {
    return movie.keywords;
  }
  if (Array.isArray(movie.keywords.keywords)) {
    return movie.keywords.keywords;
  }
  return [];
}

/**
 * Centralized content filter applied before rendering or storing movies.
 * Note: Automated metadata filtering cannot guarantee 100% identification of
 * unlabeled third-party entries, which is why CineScope also provides a
 * local "Report / Hide Movie" action.
 */
export function isMovieSafe(
  movie: FilterableMovie | MovieDetails | null | undefined,
  userBlockedIds?: ReadonlySet<number>
): boolean {
  if (!movie) return false;

  // 1. Reject explicit adult flag immediately
  if (movie.adult === true) return false;

  // 2. Reject configured and user-reported blocklist IDs
  if (isMovieBlockedById(movie.id, userBlockedIds)) return false;

  // 3. Reject missing title
  const title = (movie.title ?? '').trim();
  const originalTitle = (movie.original_title ?? '').trim();
  if (!title && !originalTitle) return false;

  // 4. Inspect keyword metadata (both TMDb keyword IDs and keyword labels)
  const keywords = extractKeywordItems(movie);
  for (const kw of keywords) {
    if (PROHIBITED_KEYWORD_ID_SET.has(kw.id)) {
      return false;
    }
    if (PROHIBITED_KEYWORD_PATTERNS.some((pattern) => pattern.test(kw.name))) {
      return false;
    }
  }

  // 5. Inspect title and overview against explicit adult/erotic terms
  // Note: Ordinary Romance movies without explicit adult terms pass normally.
  const textToScan = `${title} ${originalTitle} ${movie.overview ?? ''}`;
  if (PROHIBITED_TITLE_OR_OVERVIEW_PATTERNS.some((pattern) => pattern.test(textToScan))) {
    return false;
  }

  return true;
}

export function filterSafeMovies<T extends FilterableMovie>(
  movies: readonly T[],
  userBlockedIds?: ReadonlySet<number>
): T[] {
  const seen = new Set<number>();
  const safe: T[] = [];

  for (const movie of movies) {
    if (seen.has(movie.id)) continue;
    if (!isMovieSafe(movie, userBlockedIds)) continue;
    seen.add(movie.id);
    safe.push(movie);
  }

  return safe;
}
