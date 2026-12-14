export const pages = {
  '/': {
    title: 'Instagram Auto — Schedule posts, Reels and Stories',
    description:
      'Plan and schedule Instagram posts, Reels and Stories. Track publishing and insights in your studio.',
  },
  '/post-maker': {
    title: 'Post maker — Instagram Auto',
    description:
      'Choose a photo, edit a title and download a post or Story directly in your browser.',
  },
  '/sounds': {
    title: 'Reel sounds — Instagram Auto',
    description:
      'Listen to nine original instrumental samples from the Instagram Auto Reel library.',
  },
};

export type PublicPage = keyof typeof pages;

export function publicPage() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  return Object.hasOwn(pages, path) ? (path as PublicPage) : null;
}
