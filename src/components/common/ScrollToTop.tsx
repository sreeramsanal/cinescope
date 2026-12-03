import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Resets viewport scroll to the top whenever navigating to a new route
 * or switching query-driven tabs (such as Indian Cinema language hubs or Discover).
 */
export function ScrollToTop() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [pathname]);

  useEffect(() => {
    if (pathname === '/compare') return;
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }, [search, pathname]);

  return null;
}
