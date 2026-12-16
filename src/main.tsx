import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from './Theme';
import LandingPage from './landing/LandingPage';
import { publicPage } from './landing/pages';
import './styles.css';
import './appearance.css';

const App = lazy(() => import('./App'));
const studioPages = new Set([
  'overview',
  'planner',
  'studio',
  'library',
  'analytics',
  'settings',
  'calendar',
  'automation',
]);
function currentPage() {
  return studioPages.has(window.location.hash.slice(1)) ? null : publicPage();
}
function Root() {
  const [page, setPage] = useState(currentPage);
  useEffect(() => {
    const updateRoute = () => setPage(currentPage());
    window.addEventListener('hashchange', updateRoute);
    window.addEventListener('popstate', updateRoute);
    return () => {
      window.removeEventListener('hashchange', updateRoute);
      window.removeEventListener('popstate', updateRoute);
    };
  }, []);
  useEffect(() => {
    const section = page && document.getElementById(window.location.hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [page]);
  return !page ? (
    <ThemeProvider>
      <Suspense
        fallback={
          <main className="splash" aria-busy="true">
            Se deschide studioul…
          </main>
        }
      >
        <App />
      </Suspense>
    </ThemeProvider>
  ) : (
    <LandingPage page={page} />
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
