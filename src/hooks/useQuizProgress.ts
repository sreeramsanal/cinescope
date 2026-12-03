import { useCallback } from 'react';
import { useAppContext } from '../context/PreferencesContext';
import { updateStorageState } from '../services/storageService';
import type { QuizModeId } from '../types/storage';

export function useQuizProgress() {
  const { storage } = useAppContext();

  const recordQuizResult = useCallback(
    (mode: QuizModeId, score: number, totalQuestions: number) => {
      const accuracyPercent =
        totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;

      updateStorageState((prev) => {
        const existing = prev.quizHighScores[mode];
        const isBetter =
          score > existing.bestScore ||
          (score === existing.bestScore && accuracyPercent > existing.accuracyPercent);

        return {
          ...prev,
          quizHighScores: {
            ...prev.quizHighScores,
            [mode]: {
              mode,
              bestScore: isBetter ? score : existing.bestScore,
              totalQuestions: isBetter ? totalQuestions : existing.totalQuestions || totalQuestions,
              accuracyPercent: isBetter ? accuracyPercent : existing.accuracyPercent,
              lastPlayedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    []
  );

  return {
    highScores: storage.quizHighScores,
    recordQuizResult,
  };
}

