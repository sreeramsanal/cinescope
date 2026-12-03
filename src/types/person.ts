export interface PersonSummary {
  id: number;
  name: string;
  original_name?: string;
  profile_path: string | null;
  known_for_department: string;
  popularity: number;
  adult: boolean;
}

export interface PersonDetails extends PersonSummary {
  biography: string;
  birthday: string | null;
  deathday: string | null;
  place_of_birth: string | null;
  imdb_id: string | null;
}

