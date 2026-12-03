import { useAppContext } from '../context/PreferencesContext';

export function useTheme() {
  const { theme, setTheme, toggleTheme } = useAppContext();
  return {
    theme,
    isDark: theme === 'dark',
    setTheme,
    toggleTheme,
  };
}

