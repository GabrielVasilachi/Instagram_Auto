import { lazy, Suspense, useEffect, useState } from 'react';
import { ArrowRight, ArrowUpRight, Moon, Play, Plus, Sun } from 'lucide-react';
import { InstantCamera } from './InstantCamera';
import { PlannerDemo } from './PlannerDemo';
import { photos } from './photos';
import { pages, type PublicPage } from './pages';
import { dashboardUrl } from '../routes';
import './landing.css';

const PostMaker = lazy(() => import('./PostMaker'));
const Sounds = lazy(() => import('./Sounds'));

const themeKey = 'instagram-auto-landing-theme';
type LandingTheme = 'light' | 'dark';

function initialTheme(): LandingTheme {
  try {
    return localStorage.getItem(themeKey) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

function Brand() {
  return (
    <a className="ia-brand" href="/#main" aria-label="Instagram Auto home">
      <svg viewBox="0 0 56 44" width="42" height="34" aria-hidden="true" fill="currentColor">
        <g transform="skewX(-16)">
          <rect x="13" y="7" width="10.5" height="30" rx="3" />
          <rect x="29" y="1" width="10.5" height="42" rx="3" />
          <rect x="45" y="7" width="10.5" height="30" rx="3" />
        </g>
      </svg>
      Instagram Auto
    </a>
  );
}

const questions = [
  [
    'What can I schedule?',
    'Plan posts, Reels and Stories for a connected Instagram Business account. The studio shows your queue, calendar and publishing results.',
  ],
  [
    'Does my computer need to stay on?',
    'No. Once cloud publishing is set up, your scheduled content can go live while your computer is off.',
  ],
  [
    'How do I access the studio?',
    'Sign in with the password for this installation. Each installation connects to one Instagram Business account.',
  ],
];

export default function LandingPage({ page }: { page: PublicPage }) {
  const [theme, setTheme] = useState<LandingTheme>(initialTheme);
  const [photo, setPhoto] = useState(0);
  const dark = theme === 'dark';
  useEffect(() => {
    const oldTitle = document.title;
    const oldLang = document.documentElement.lang;
    const meta = document.querySelector('meta[name="description"]');
    const description = meta?.getAttribute('content') ?? '';
    document.title = pages[page].title;
    document.documentElement.lang = 'en';
    meta?.setAttribute('content', pages[page].description);
    return () => {
      document.title = oldTitle;
      document.documentElement.lang = oldLang;
      meta?.setAttribute('content', description);
    };
  }, [page]);
  useEffect(() => {
    const meta = document.querySelector('meta[name="theme-color"]');
    const previous = meta?.getAttribute('content');
    meta?.setAttribute('content', dark ? '#11111d' : '#f8f8ff');
    return () => {
      if (previous) meta?.setAttribute('content', previous);
    };
  }, [dark]);

  function toggleTheme() {
    const next = dark ? 'light' : 'dark';
    setTheme(next);
    try {
      localStorage.setItem(themeKey, next);
    } catch {
      /* The switch also works in private sessions. */
    }
  }
  return (
    <div className="ia-landing" data-landing-theme={theme} id="main">
      <a className="ia-skip" href="#intro">
        Skip to content
      </a>
      <main>
        <div className="ia-stage">
          <header className="ia-width ia-header">
            <Brand />
            <nav aria-label="Main navigation">
              <a href="/#how-it-works">How it works</a>
              <a href="/post-maker" aria-current={page === '/post-maker' ? 'page' : undefined}>
                Post maker
              </a>
              <a href="/sounds" aria-current={page === '/sounds' ? 'page' : undefined}>
                Reel sounds
              </a>
              <a href="/#faq">FAQ</a>
            </nav>
            <div className="ia-tools">
              <button
                type="button"
                aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}
                onClick={toggleTheme}
              >
                {dark ? <Sun size={20} /> : <Moon size={20} />}
              </button>
              <a className="ia-pill ia-sign-in" href={dashboardUrl}>
                Sign in <ArrowUpRight size={17} aria-hidden="true" />
              </a>
            </div>
          </header>
          {page === '/' ? (
            <section
              id="intro"
              tabIndex={-1}
              className="ia-width ia-hero"
              aria-labelledby="ia-title"
            >
              <div className="ia-copy">
                <h1 id="ia-title">
                  Instagram,
                  <br />
                  on <em>autopilot.</em>
                </h1>
                <p>
                  Schedule posts, Reels and Stories in one place. They go live even when you’re
                  offline.
                </p>
                <div className="ia-actions">
                  <a href={dashboardUrl} className="ia-pill ia-primary">
                    Open studio <ArrowRight size={19} aria-hidden="true" />
                  </a>
                  <a href="#product" className="ia-pill ia-secondary">
                    <Play size={15} fill="currentColor" aria-hidden="true" />
                    Try demo
                  </a>
                </div>
              </div>
              <InstantCamera
                index={photo}
                onShoot={() => setPhoto((i) => (i + 1) % photos.length)}
              />
            </section>
          ) : (
            <section
              id="intro"
              tabIndex={-1}
              className="ia-width ia-tool"
              aria-labelledby="ia-title"
            >
              <Suspense fallback={<span role="status">Loading…</span>}>
                {page === '/post-maker' ? <PostMaker /> : <Sounds />}
              </Suspense>
            </section>
          )}
        </div>
        {page === '/' && (
          <div id="less-work">
            <PlannerDemo photo={photo} onSelect={setPhoto} />
            <section className="ia-kit ia-width" aria-label="Free creative tools">
              <a href={`/post-maker?photo=${photo}`}>
                <span className="ia-kit-print" aria-hidden="true">
                  <img src={photos[photo].src} alt="" loading="lazy" />
                </span>
                <span>
                  <strong>
                    Post maker <ArrowUpRight aria-hidden="true" />
                  </strong>
                  <small>Edit the {photos[photo].title} photo or upload your own.</small>
                </span>
              </a>
              <a href="/sounds">
                <span className="ia-kit-record" aria-hidden="true" />
                <span>
                  <strong>
                    Reel sounds <ArrowUpRight aria-hidden="true" />
                  </strong>
                  <small>Preview nine original tracks for your next Reel.</small>
                </span>
              </a>
            </section>
            <section className="ia-faq ia-width" id="faq" aria-labelledby="ia-questions">
              <h2 id="ia-questions">FAQ</h2>
              <div id="features">
                {questions.map(([question, answer]) => (
                  <details key={question}>
                    <summary>
                      {question}
                      <Plus size={21} aria-hidden="true" />
                    </summary>
                    <p>{answer}</p>
                  </details>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>
      <footer className="ia-footer ia-width">
        <Brand />
        <small>Independent product. Not affiliated with Instagram or Meta.</small>
        <a href="https://gabrielvasilachi.com" target="_blank" rel="noopener noreferrer">
          Made by Gabi <ArrowUpRight size={14} aria-hidden="true" />
        </a>
      </footer>
    </div>
  );
}
