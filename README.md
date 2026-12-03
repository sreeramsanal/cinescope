# CineScope

A frontend-only movie discovery, Indian & international cinema exploration, and personal screening archive platform built with React, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion, and the TMDb v3 API.

## Key Features

- **Indian Cinema & Hollywood Hubs:** Dedicated discovery across Malayalam, Tamil, Telugu, Hindi, Kannada (`origin_country=IN`), and English-language / Hollywood cinema.
- **Advanced Discover:** Debounced title search, multi-language filtering, genre, release year/range, minimum rating & vote count, sorting, Grid/List views, and pagination.
- **Rich Movie Details:** Synopsis, cast & crew carousel, YouTube trailer modal, image stills gallery, watch providers, TMDb & local reviews, and USD/optional INR financial analytics.
- **Personal Vault (LocalStorage):** Watchlist (`Plan to Watch`, `Watching`, `Watched`, `Favourites`), Movie Diary with dates/ratings/reviews, Side-by-Side Compare, Movie Picker Roulette, 4-mode Movie Quiz, and Statistics dashboard.
- **Dual Theme:** Dark (*CineScope Cinematic Prestige*) and Light (*CineScope Archival Light*) themes.
- **Content Safety Filtering:** Enforces `include_adult=false`, server-side `without_keywords` exclusions, list & detail keyword/metadata checks, and local `Report / Hide`.

## Tech Stack

- React 18, TypeScript, Vite 6, React Router DOM v6
- Tailwind CSS v4, Recharts, Framer Motion, Lucide React
- TMDb API v3 & browser `localStorage` (no backend)

## Local Setup

1. Clone the repository and enter the folder:
   ```bash
   git clone https://github.com/sreeramsanal/cinescope.git
   cd cinescope
   ```
2. Copy `.env.example` to `.env` and add your TMDb API v3 Read Access Token:
   ```bash
   cp .env.example .env
   ```
   ```env
   VITE_TMDB_READ_ACCESS_TOKEN=your_tmdb_read_access_token_here
   ```
   > **Note:** Vite embeds `VITE_*` variables in browser bundles; this setup is intended for personal or demo frontend usage.
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Type-check and build for production:
   ```bash
   npm run typecheck
   npm run build
   ```

## Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB.  
https://www.themoviedb.org/
