import { useAppContext } from '../context/PreferencesContext';

export function usePreferences() {
  const {
    preferences,
    updatePreferences,
    togglePreferredLanguage,
    blockedIdsSet,
    storage,
    reportHideMovie,
    unblockMovie,
    pushToast,
  } = useAppContext();

  return {
    preferences,
    updatePreferences,
    togglePreferredLanguage,
    blockedMovieIds: storage.blockedMovieIds,
    blockedIdsSet,
    reportHideMovie,
    unblockMovie,
    pushToast,
  };
}

