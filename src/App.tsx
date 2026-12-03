import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { PreferencesProvider } from './context/PreferencesContext';
import { AppLayout } from './components/layout/AppLayout';
import { ScrollToTop } from './components/common/ScrollToTop';
import { HomePage } from './pages/Home/HomePage';
import { IndianCinemaPage } from './pages/IndianCinema/IndianCinemaPage';
import { HollywoodPage } from './pages/Hollywood/HollywoodPage';
import { DiscoverPage } from './pages/Discover/DiscoverPage';
import { MovieDetailsPage } from './pages/MovieDetails/MovieDetailsPage';
import { WatchlistPage } from './pages/Watchlist/WatchlistPage';
import { MovieDiaryPage } from './pages/MovieDiary/MovieDiaryPage';
import { ComparePage } from './pages/Compare/ComparePage';
import { MoviePickerPage } from './pages/MoviePicker/MoviePickerPage';
import { QuizPage } from './pages/Quiz/QuizPage';
import { StatisticsPage } from './pages/Statistics/StatisticsPage';

export function App() {
  return (
    <PreferencesProvider>
      <BrowserRouter>
        <ScrollToTop />
        <AppLayout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/indian-cinema" element={<IndianCinemaPage />} />
            <Route path="/hollywood" element={<HollywoodPage />} />
            <Route path="/discover" element={<DiscoverPage />} />
            <Route path="/movie/:id" element={<MovieDetailsPage />} />
            <Route path="/watchlist" element={<WatchlistPage />} />
            <Route path="/diary" element={<MovieDiaryPage />} />
            <Route path="/compare" element={<ComparePage />} />
            <Route path="/movie-picker" element={<MoviePickerPage />} />
            <Route path="/quiz" element={<QuizPage />} />
            <Route path="/statistics" element={<StatisticsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </BrowserRouter>
    </PreferencesProvider>
  );
}

export default App;
