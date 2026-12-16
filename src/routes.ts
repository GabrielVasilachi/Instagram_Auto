import type { PublicPage } from './landing/pages';

export const dashboardUrl = '/#overview';

const studioPages = [
  'overview',
  'planner',
  'studio',
  'library',
  'analytics',
  'settings',
  'calendar',
  'automation',
] as const;

export type Page = (typeof studioPages)[number];
export type StudioRoute = Page | 'video-editor';

export function resolveRoute(
  pathname: string,
  hash: string,
  authenticated: boolean,
): StudioRoute | PublicPage {
  const path = pathname.replace(/\/$/, '') || '/';
  if (path === '/video-editor') return 'video-editor';
  if (path === '/sounds' || path === '/post-maker') return path;
  const page = studioPages.find((name) => hash === '#' + name);
  if (page) return page;
  return authenticated || path !== '/' ? 'overview' : '/';
}
