import { seriesFor } from './follower-series.mjs';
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
  discipline: ['Which little ritual would you keep on a busy day?', 'Who taught you a habit you still love?'],
  focus: ['What helped you pay attention today?', 'Where do you go for a quiet minute?'],
  resilience: ['Who made a hard day gentler for you?', 'What made it easier to try again?'],
  'self-respect': ['What did you make time for this week?', 'Which small kindness did you give yourself?'],
  courage: ['When did someone make a first try easier?', 'What would you love to try with a friend?'],
  growth: ['What small moment would you keep from today?', 'Which everyday kindness has stayed with you?'],
  'quiet-confidence': ['Which little win are you quietly proud of?', 'Who noticed something you had overlooked?'],
  purpose: ['What would you happily make time for again?', 'Which part of your day felt most like you?'],
};

const pillarHashtags = {
  discipline: '#discipline #consistency #dailyhabits #selfmastery #motivation',
  focus: '#focus #deepwork #mentalclarity #productivity #mindset',
  resilience: '#resilience #keepgoing #mentalstrength #personalgrowth #motivation',
  'self-respect': '#selfrespect #selfworth #boundaries #confidence #mindset',
  courage: '#courage #fearlessmindset #takeaction #growthmindset #motivation',
  growth: '#personalgrowth #progress #growthmindset #betterself #motivation',
  'quiet-confidence': '#quietconfidence #confidence #selfbelief #innerstrength #mindset',
  purpose: '#purpose #direction #intentionality #focus #personaldevelopment',
};

export function captionFor(quote, format, cursor, growth = {}) {
  const pillar = growth.pillar || 'growth';
  const prompts = questions[pillar] || questions.growth;
  const context = prompts[cursor % prompts.length];
  const hashtags = (pillarHashtags[pillar] || pillarHashtags.growth)
    .split(' ')
    .slice(0, 2)
    .join(' ');
  const series = seriesFor(pillar);
  return `${quote}\n\n${context}\n\nFollow @${brandUsername} for ${series.promise}.\n\n${hashtags} #${brandUsername.replace(/\./g, '')}`;
}
