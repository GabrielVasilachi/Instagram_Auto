import { StrictMode, Suspense, lazy, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ThemeProvider } from './Theme';
import LandingPage from './landing/LandingPage';
import { resolveRoute } from './routes';
import './styles.css';
import './appearance.css';

const App = lazy(() => import('./App'));
type Session = 'loading' | 'authenticated' | 'anonymous' | 'error';

const loading = (
  <main className="splash" aria-busy="true">
    Se deschide studioul…
  </main>
);

function Root() {
  const [hash, setHash] = useState(location.hash);
  const [session, setSession] = useState<Session>('loading');
  const authenticated = session === 'authenticated';
  const route = resolveRoute(location.pathname, hash, authenticated);
  const publicTool = route === '/sounds' || route === '/post-maker';

  useEffect(() => {
    const updateRoute = () => setHash(location.hash);
    window.addEventListener('hashchange', updateRoute);
    window.addEventListener('popstate', updateRoute);
    return () => {
      window.removeEventListener('hashchange', updateRoute);
      window.removeEventListener('popstate', updateRoute);
    };
  }, []);

  useEffect(() => {
    if (publicTool) return;
    const controller = new AbortController();
    async function checkSession() {
      try {
        const response = await fetch('/api/auth/session', { signal: controller.signal });
        if (!response.ok) throw new Error();
        const result = await response.json();
        if (typeof result.authenticated !== 'boolean') throw new Error();
        if (!controller.signal.aborted)
          setSession(result.authenticated ? 'authenticated' : 'anonymous');
      } catch {
        if (!controller.signal.aborted) setSession('error');
      }
    }
    function onRestore(event: PageTransitionEvent) {
      if (event.persisted) {
        setSession('loading');
        void checkSession();
      }
    }
    void checkSession();
    window.addEventListener('pageshow', onRestore);
    return () => {
      controller.abort();
      window.removeEventListener('pageshow', onRestore);
    };
  }, [publicTool]);

  useEffect(() => {
    if (
      authenticated &&
      location.pathname === '/' &&
      route === 'overview' &&
      hash !== '#overview'
    ) {
      history.replaceState(history.state, '', location.search + '#overview');
      setHash('#overview');
    }
  }, [authenticated, route, hash]);

  const showPublicPage = publicTool || (session === 'anonymous' && route === '/');
  useEffect(() => {
    const section = showPublicPage && document.getElementById(location.hash.slice(1));
    if (section) section.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [showPublicPage]);

  if (publicTool) return <LandingPage page={route} />;
  if (session === 'error')
    return (
      <main className="splash">
        <div role="alert">
          <p>Nu am putut verifica sesiunea.</p>
          <button className="primary" onClick={() => location.reload()}>
            Reîncearcă
          </button>
        </div>
      </main>
    );
  if (session === 'loading') return loading;
  if (route === '/') return <LandingPage page={route} />;
  return (
    <ThemeProvider>
      <Suspense fallback={loading}>
        <App
          route={route}
          authenticated={authenticated}
          onAuthenticated={() => setSession('authenticated')}
          onSessionExpired={() => setSession('anonymous')}
          onLogout={() => {
            history.replaceState(null, '', '/');
            setHash('');
            setSession('anonymous');
          }}
        />
      </Suspense>
    </ThemeProvider>
  );
}
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root />
  </StrictMode>,
);
