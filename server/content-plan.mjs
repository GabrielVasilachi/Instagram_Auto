import { followerSeries, seriesKey } from './follower-series.mjs';
import { brandUsername } from './branding.mjs';

export const REEL_TIMES = ['09:00', '15:30', '21:00'];
export const POST_TIME = '11:00';
export const POST_WEEKDAYS = [2, 6];

export const CONTENT_PILLARS = [
  'discipline',
  'focus',
  'consistency',
  'self-respect',
  'resilience',
  'deep-work',
  'quiet-confidence',
  'habits',
  'purpose',
  'mental-strength',
  'growth',
  'courage',
];

const questions = {
  focus: ['Which ordinary day would you visit again?', 'Who came to mind while you read this?', 'What sound takes you home?'],
  discipline: ['What keeps you going on the long nights?', 'Who are you doing this for?', 'What are you building in the hours nobody sees?'],
  resilience: ['Who stayed when things got hard?', 'Who could use a call tonight?', 'When did you last feel understood?'],
};

const pillarHashtags = {
  focus: '#nostalgia #memories',
  discipline: '#quietprogress #discipline',
  resilience: '#youarenotalone #friendship',
};

export function captionFor(quote, format, cursor, growth = {}) {
  const pillar = seriesKey(growth.pillar);
  const series = followerSeries[pillar];
  const prompts = questions[pillar];
  const context = prompts[Math.floor(cursor / 3) % prompts.length];
  const hashtags = pillarHashtags[pillar];
  return `${quote}\n\n${context}\n\nFollow @${brandUsername} for ${series.promise}.\n\n${hashtags} #${brandUsername.replace(/\./g, '')}`;
}
