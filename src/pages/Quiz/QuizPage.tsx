import React, { useEffect, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Clock,
  Film,
  HelpCircle,
  Loader2,
  RotateCcw,
  Smile,
  Trophy,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { discoverMovies } from '../../api/movieApi';
import { getPopularPeople } from '../../api/peopleApi';
import { useAppContext } from '../../context/PreferencesContext';
import { useQuizProgress } from '../../hooks/useQuizProgress';
import { filterSafeMovies } from '../../services/contentFilter';
import type { QuizModeId } from '../../types/storage';
import { getPosterUrl, getProfileUrl } from '../../utils/formatting';
import { EMOJI_QUIZ_POOL, TRIVIA_QUIZ_POOL } from './quizDataset';
import { SafeImage } from '../../components/common/SafeImage';
import { ErrorState } from '../../components/common/StateFeedback';

interface QuizQuestion {
  id: string;
  prompt: string;
  imageUrl?: string | null;
  emojiClue?: string;
  subtitle?: string;
  options: string[];
  answer: string;
  explanation?: string;
}

const QUESTIONS_PER_ROUND = 6;
const SECONDS_PER_QUESTION = 20;

function shuffleArray<T>(arr: readonly T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
}

export const QuizPage: React.FC = () => {
  const { blockedIdsSet } = useAppContext();
  const { highScores, recordQuizResult } = useQuizProgress();

  const [activeMode, setActiveMode] = useState<QuizModeId | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_QUESTION);
  const [finished, setFinished] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentQuestion = questions[currentIndex] ?? null;

  // Countdown timer per active question
  useEffect(() => {
    if (!activeMode || loading || finished || !currentQuestion || selectedOption !== null) {
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          setSelectedOption('__TIMEOUT__');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [activeMode, loading, finished, currentQuestion, selectedOption]);

  const startQuiz = async (mode: QuizModeId) => {
    setActiveMode(mode);
    setQuestions([]);
    setCurrentIndex(0);
    setSelectedOption(null);
    setScore(0);
    setTimeLeft(SECONDS_PER_QUESTION);
    setFinished(false);
    setError(null);
    setLoading(true);

    try {
      if (mode === 'emoji') {
        const picked = shuffleArray(EMOJI_QUIZ_POOL).slice(0, QUESTIONS_PER_ROUND);
        setQuestions(
          picked.map((item) => ({
            id: item.id,
            prompt: 'Guess the Movie from Emojis',
            emojiClue: item.emojis,
            subtitle: `${item.industry} • Hint: ${item.hint}`,
            options: shuffleArray(item.options),
            answer: item.answer,
          }))
        );
        setLoading(false);
        return;
      }

      if (mode === 'trivia') {
        const picked = shuffleArray(TRIVIA_QUIZ_POOL).slice(0, QUESTIONS_PER_ROUND);
        setQuestions(
          picked.map((item) => ({
            id: item.id,
            prompt: item.question,
            options: shuffleArray(item.options),
            answer: item.answer,
            explanation: item.explanation,
          }))
        );
        setLoading(false);
        return;
      }

      if (mode === 'poster') {
        const [indianRes, holRes] = await Promise.all([
          discoverMovies({
            with_original_language: 'ml|ta|te|hi|kn',
            origin_country: 'IN',
            vote_count_gte: 80,
            sort_by: 'popularity.desc',
            page: 1,
          }),
          discoverMovies({
            with_original_language: 'en',
            vote_count_gte: 800,
            sort_by: 'popularity.desc',
            page: 1,
          }),
        ]);

        const safePool = filterSafeMovies(
          [...indianRes.results, ...holRes.results],
          blockedIdsSet
        ).filter((m) => Boolean(m.poster_path));

        if (safePool.length < 4) {
          throw new Error('Not enough safe movie posters loaded from TMDb to build this quiz.');
        }

        const targets = shuffleArray(safePool).slice(0, QUESTIONS_PER_ROUND);
        const generated: QuizQuestion[] = targets.map((movie) => {
          const distractors = shuffleArray(
            safePool.filter((other) => other.id !== movie.id)
          )
            .slice(0, 3)
            .map((d) => d.title);

          return {
            id: `poster-${movie.id}`,
            prompt: 'Guess the Movie from this Poster',
            imageUrl: getPosterUrl(movie.poster_path, 'w500'),
            subtitle: `Released ${movie.release_date?.slice(0, 4) || 'N/A'}`,
            options: shuffleArray([movie.title, ...distractors]),
            answer: movie.title,
          };
        });

        setQuestions(generated);
        setLoading(false);
        return;
      }

      if (mode === 'actor') {
        const peopleRes = await getPopularPeople(1);
        const validActors = peopleRes.results.filter(
          (p) => Boolean(p.profile_path) && p.known_for_department === 'Acting'
        );

        if (validActors.length < 4) {
          throw new Error('Not enough actor profiles returned by TMDb.');
        }

        const targets = shuffleArray(validActors).slice(0, QUESTIONS_PER_ROUND);
        const generated: QuizQuestion[] = targets.map((person) => {
          const distractors = shuffleArray(
            validActors.filter((other) => other.id !== person.id)
          )
            .slice(0, 3)
            .map((d) => d.name);

          return {
            id: `actor-${person.id}`,
            prompt: 'Identify the Actor',
            imageUrl: getProfileUrl(person.profile_path, 'h632'),
            options: shuffleArray([person.name, ...distractors]),
            answer: person.name,
          };
        });

        setQuestions(generated);
        setLoading(false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to start quiz.');
      setLoading(false);
    }
  };

  const handleAnswer = (option: string) => {
    if (!currentQuestion || selectedOption !== null) return;
    setSelectedOption(option);
    if (option === currentQuestion.answer) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (currentIndex + 1 >= questions.length) {
      setFinished(true);
      if (activeMode) {
        recordQuizResult(activeMode, score, questions.length);
      }
    } else {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setTimeLeft(SECONDS_PER_QUESTION);
    }
  };

  const modeCards: {
    id: QuizModeId;
    title: string;
    desc: string;
    icon: React.ReactNode;
    source: string;
  }[] = [
    {
      id: 'poster',
      title: 'Guess the Movie from Poster',
      desc: 'Identify Indian & Hollywood hits strictly from their theatrical poster artwork.',
      icon: <Film className="w-6 h-6" />,
      source: 'Live TMDb Safe Pool',
    },
    {
      id: 'emoji',
      title: 'Guess the Movie from Emojis',
      desc: 'Decode clever 5-emoji plot clues spanning Mollywood, Kollywood, Tollywood & Hollywood.',
      icon: <Smile className="w-6 h-6" />,
      source: 'Local Curated Dataset',
    },
    {
      id: 'actor',
      title: 'Identify the Actor',
      desc: 'Recognize acclaimed screen performers from TMDb portrait profiles.',
      icon: <UserCheck className="w-6 h-6" />,
      source: 'Live TMDb People',
    },
    {
      id: 'trivia',
      title: 'Movie Trivia',
      desc: 'Test your knowledge of cinema history, awards, composers, and filmmakers.',
      icon: <HelpCircle className="w-6 h-6" />,
      source: 'Local Curated Dataset',
    },
  ];

  return (
    <div className="max-w-[1600px] mx-auto px-4 md:px-8 lg:px-12 py-8 md:py-10 space-y-8">
      <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-primary">
            Interactive Cinema Arena
          </span>
          <h1 className="font-headline text-3xl md:text-4xl font-bold text-on-surface mt-1">
            Movie Quiz
          </h1>
          <p className="text-sm text-on-surface-variant mt-1">
            Four timed quiz modes with instant feedback and LocalStorage high scores.
          </p>
        </div>
        {activeMode && (
          <button
            type="button"
            onClick={() => setActiveMode(null)}
            className="px-4 py-2 rounded-xl bg-surface-container hover:bg-surface-container-high border border-outline-variant/35 text-xs font-semibold cursor-pointer self-start"
          >
            ← Back to Quiz Modes
          </button>
        )}
      </div>

      {!activeMode ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {modeCards.map((m) => {
            const best = highScores[m.id];
            return (
              <div
                key={m.id}
                className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 flex flex-col justify-between gap-5 hover:border-primary-container/50 transition"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-12 h-12 rounded-xl bg-primary-container/15 text-primary flex items-center justify-center">
                      {m.icon}
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant">
                      {m.source}
                    </span>
                  </div>
                  <h2 className="font-headline text-2xl font-semibold text-on-surface">
                    {m.title}
                  </h2>
                  <p className="text-sm text-on-surface-variant">{m.desc}</p>
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-outline-variant/20">
                  <div className="flex items-center gap-2 text-xs text-on-surface-variant">
                    <Trophy className="w-4 h-4 text-primary" />
                    <span>
                      Best:{' '}
                      <strong className="text-on-surface">
                        {best.totalQuestions > 0
                          ? `${best.bestScore}/${best.totalQuestions} (${best.accuracyPercent}%)`
                          : 'Not played yet'}
                      </strong>
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => startQuiz(m.id)}
                    className="cinescope-btn-lift px-5 py-2 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold cursor-pointer"
                  >
                    Start Quiz
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : loading ? (
        <div className="rounded-2xl bg-surface-container-low border border-outline-variant/30 p-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm text-on-surface-variant">Preparing safe quiz questions...</p>
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => startQuiz(activeMode)} />
      ) : finished ? (
        <div className="max-w-xl mx-auto rounded-2xl bg-surface-container-low border border-primary-container/40 p-8 text-center space-y-5 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-primary-container/20 text-primary flex items-center justify-center mx-auto">
            <Award className="w-9 h-9" />
          </div>
          <h2 className="font-headline text-3xl font-bold text-on-surface">Quiz Complete!</h2>
          <p className="text-4xl font-bold text-primary">
            {score} / {questions.length}
          </p>
          <p className="text-sm text-on-surface-variant">
            Accuracy: {Math.round((score / Math.max(1, questions.length)) * 100)}% • High score
            saved locally.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => startQuiz(activeMode)}
              className="cinescope-btn-lift inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container font-bold text-sm cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>
            <button
              type="button"
              onClick={() => setActiveMode(null)}
              className="px-5 py-2.5 rounded-xl bg-surface-container-high text-sm font-semibold cursor-pointer"
            >
              All Modes
            </button>
          </div>
        </div>
      ) : currentQuestion ? (
        <div className="max-w-3xl mx-auto rounded-2xl bg-surface-container-low border border-outline-variant/30 p-6 md:p-8 space-y-6">
          {/* Progress & Timer */}
          <div className="flex items-center justify-between gap-4">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Question {currentIndex + 1} of {questions.length}
            </span>
            <div className="flex items-center gap-4">
              <span className="text-xs font-semibold text-on-surface">Score: {score}</span>
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                  timeLeft <= 5
                    ? 'bg-error/20 text-error'
                    : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                <Clock className="w-3.5 h-3.5" />
                {timeLeft}s
              </span>
            </div>
          </div>

          <div className="w-full h-1.5 rounded-full bg-surface-container overflow-hidden">
            <div
              className="h-full bg-primary-container transition-all duration-300"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>

          {/* Question Visual / Prompt */}
          <div className="space-y-4 text-center">
            <h2 className="font-headline text-2xl font-semibold text-on-surface">
              {currentQuestion.prompt}
            </h2>

            {currentQuestion.imageUrl && (
              <div className="w-48 sm:w-56 aspect-[2/3] mx-auto rounded-xl overflow-hidden bg-surface-container border border-outline-variant/30 shadow-xl">
                <SafeImage
                  src={currentQuestion.imageUrl}
                  alt="Quiz clue"
                  fallbackType={activeMode === 'actor' ? 'profile' : 'poster'}
                />
              </div>
            )}

            {currentQuestion.emojiClue && (
              <div className="py-6 px-4 rounded-2xl bg-surface-container text-4xl sm:text-5xl tracking-widest">
                {currentQuestion.emojiClue}
              </div>
            )}

            {currentQuestion.subtitle && (
              <p className="text-xs text-on-surface-variant">{currentQuestion.subtitle}</p>
            )}
          </div>

          {/* Multiple-Choice Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {currentQuestion.options.map((opt) => {
              const answered = selectedOption !== null;
              const isCorrect = opt === currentQuestion.answer;
              const isChosen = opt === selectedOption;

              let btnClass =
                'bg-surface-container hover:bg-surface-container-high border-outline-variant/35 text-on-surface';
              if (answered) {
                if (isCorrect) {
                  btnClass = 'bg-secondary/20 border-secondary text-secondary font-bold';
                } else if (isChosen) {
                  btnClass = 'bg-error/20 border-error text-error';
                } else {
                  btnClass = 'bg-surface-container opacity-50 border-outline-variant/20';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={answered}
                  onClick={() => handleAnswer(opt)}
                  className={`p-4 rounded-xl border text-sm font-semibold text-left flex items-center justify-between gap-2 transition cursor-pointer disabled:cursor-default ${btnClass}`}
                >
                  <span>{opt}</span>
                  {answered && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                  {answered && isChosen && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Feedback & Next */}
          {selectedOption !== null && (
            <div className="pt-3 border-t border-outline-variant/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="text-xs sm:text-sm">
                {selectedOption === currentQuestion.answer ? (
                  <span className="text-secondary font-bold">Correct! Well spotted.</span>
                ) : selectedOption === '__TIMEOUT__' ? (
                  <span className="text-error font-semibold">
                    Time expired! Answer: <strong>{currentQuestion.answer}</strong>
                  </span>
                ) : (
                  <span className="text-error font-semibold">
                    Incorrect. Correct answer: <strong>{currentQuestion.answer}</strong>
                  </span>
                )}
                {currentQuestion.explanation && (
                  <p className="text-xs text-on-surface-variant mt-1">
                    {currentQuestion.explanation}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="cinescope-btn-lift px-5 py-2.5 rounded-xl bg-primary-container text-on-primary-container text-xs font-bold shrink-0 cursor-pointer"
              >
                {currentIndex + 1 >= questions.length ? 'Finish Quiz' : 'Next Question →'}
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
};

