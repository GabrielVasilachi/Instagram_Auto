import { editorialPillars } from './message-catalog.mjs';
import { seriesFor } from './follower-series.mjs';
import { MOODS, moodFor, planReel, REEL_VERSION } from './reel-plan.mjs';
import { DESIGN_OPTIONS, normalizeDesign, sanitizeText } from './design.mjs';

export const GROWTH_VERSION = REEL_VERSION;

export const GROWTH_RECIPES = [
  {
    key: 'noir-impact',
    template: 'midnight',
    font: 'sans',
    textPosition: 'center',
    textAlign: 'left',
    fontSize: 92,
    animation: 'drift',
    duration: 8,
    music: 'focus',
    musicVolume: 42,
    letterSpacing: 0,
    lineHeight: 106,
    overlayOpacity: 12,
  },
  {
    key: 'mono-pulse',
    template: 'monochrome',
    font: 'sans',
    textPosition: 'center',
    textAlign: 'left',
    fontSize: 94,
    animation: 'zoom',
    duration: 7,
    music: 'deep',
    musicVolume: 40,
    letterSpacing: 0,
    lineHeight: 104,
    overlayOpacity: 8,
  },
  {
    key: 'editorial-calm',
    template: 'paper',
    font: 'serif',
    textPosition: 'center',
    textAlign: 'left',
    fontSize: 78,
    animation: 'pan',
    duration: 8,
    music: 'nostalgia',
    musicVolume: 36,
    letterSpacing: 0,
    lineHeight: 112,
    overlayOpacity: 3,
  },
  {
    key: 'cinema-focus',
    template: 'cinematic',
    font: 'sans',
    textPosition: 'center',
    textAlign: 'left',
    fontSize: 90,
    animation: 'breathe',
    duration: 8,
    music: 'horizon',
    musicVolume: 40,
    letterSpacing: 1,
    lineHeight: 106,
    overlayOpacity: 14,
  },
  {
    key: 'blue-hour',
    template: 'ocean',
    font: 'serif',
    textPosition: 'center',
    textAlign: 'center',
    fontSize: 80,
    animation: 'float',
    duration: 8,
    music: 'serenity',
    musicVolume: 38,
    letterSpacing: 0,
    lineHeight: 112,
    overlayOpacity: 10,
  },
  {
    key: 'quiet-green',
    template: 'forest',
    font: 'sans',
    textPosition: 'bottom',
    textAlign: 'left',
    fontSize: 84,
    animation: 'pan',
    duration: 8,
    music: 'focus',
    musicVolume: 38,
    letterSpacing: 1,
    lineHeight: 108,
    overlayOpacity: 12,
  },
  {
    key: 'concrete-rule',
    template: 'concrete',
    font: 'mono',
    textPosition: 'center',
    textAlign: 'left',
    fontSize: 72,
    animation: 'slide',
    duration: 7,
    music: 'deep',
    musicVolume: 42,
    letterSpacing: 1,
    lineHeight: 112,
    overlayOpacity: 9,
  },
  {
    key: 'afterglow',
    template: 'afterglow',
    font: 'serif',
    textPosition: 'center',
    textAlign: 'left',
    fontSize: 82,
    animation: 'float',
    duration: 8,
    music: 'starlight',
    musicVolume: 36,
    letterSpacing: 0,
    lineHeight: 110,
    overlayOpacity: 10,
  },
  {
    key: 'clean-signal',
    template: 'signal',
    font: 'sans',
    textPosition: 'center',
    textAlign: 'left',
    fontSize: 92,
    animation: 'pulse',
    duration: 7,
    music: 'pulse',
    musicVolume: 36,
    letterSpacing: 0,
    lineHeight: 104,
    overlayOpacity: 13,
  },
  {
    key: 'soft-dusk',
    template: 'dusk',
    font: 'serif',
    textPosition: 'center',
    textAlign: 'center',
    fontSize: 80,
    animation: 'breathe',
    duration: 8,
    music: 'snowfall',
    musicVolume: 35,
    letterSpacing: 0,
    lineHeight: 112,
    overlayOpacity: 12,
  },
];

const pillarRules = [
  ['discipline', /disciplin|habit|standard|promise|consistent|routine/i],
  ['discipline', /\b(work|shift|practice|trade|studied|working)\b/i],
  ['resilience', /\b(help|alone|friend|together|carry|behind|beside)\b/i],
  ['focus', /focus|attention|distraction|deep work|noise|priority/i],
  ['resilience', /fail|fall|pain|hard|storm|quit|setback|delayed|denied/i],
  ['self-respect', /respect|worth|boundary|choose yourself|approval/i],
  ['courage', /fear|courage|brave|risk|afraid|comfort/i],
  ['growth', /grow|progress|better|future|change|learn|become/i],
  ['quiet-confidence', /quiet|silence|confidence|applause|prove/i],
  ['purpose', /purpose|direction|meaning|mission|why/i],
];

const hooks = {
  discipline: ['READ THIS WHEN MOTIVATION DISAPPEARS', 'YOUR STANDARD MATTERS MORE THAN YOUR MOOD'],
  focus: ['YOUR ATTENTION IS BUILDING YOUR FUTURE', 'IF YOU FEEL DISTRACTED, READ THIS'],
  resilience: ['FOR THE DAYS THAT FEEL TOO HEAVY', 'READ THIS BEFORE YOU DECIDE TO QUIT'],
  'self-respect': [
    'STOP NEGOTIATING WITH YOUR OWN WORTH',
    'THIS IS YOUR REMINDER TO CHOOSE YOURSELF',
  ],
  courage: ['FEAR IS NOT A STOP SIGN', 'THE NEXT STEP DOES NOT NEED PERMISSION'],
  growth: [
    'YOUR PROGRESS MAY BE QUIETER THAN YOU THINK',
    'THE RESULT IS HIDING INSIDE THE REPETITION',
  ],
  'quiet-confidence': ['YOU DO NOT NEED TO ANNOUNCE THE WORK', 'LET THE RESULT MAKE THE NOISE'],
  purpose: ['MOVE WITH DIRECTION, NOT PRESSURE', 'REMEMBER WHAT YOU ARE BUILDING'],
};

export function detectPillar(quote) {
  if (editorialPillars.has(quote)) return editorialPillars.get(quote);
  const text = sanitizeText(quote, 220);
  return pillarRules.find(([, pattern]) => pattern.test(text))?.[0] ?? 'growth';
}

export function scoreShareability(quote) {
  const text = sanitizeText(quote, 220);
  const words = text.split(/\s+/).filter(Boolean);
  let score = 42;
  if (words.length >= 7 && words.length <= 18) score += 18;
  if (/\b(you|your|yourself)\b/i.test(text)) score += 10;
  if (/\b(but|before|until|instead|when|without|not)\b/i.test(text)) score += 8;
  if (/\b(quit|fear|focus|discipline|future|worth|quiet|progress|pain|hard)\b/i.test(text))
    score += 10;
  if (/[.!?]$/.test(text)) score += 4;
  if (words.length > 25) score -= 18;
  return Math.max(0, Math.min(100, score));
}

function recipePerformance(posts, format) {
  const groups = new Map();
  for (const post of posts ?? []) {
    const growth = post.design?.growth;
    const performance = post.design?.performance;
    const legacyRecipe =
      GROWTH_RECIPES.find(
        (recipe) =>
          recipe.template === post.design?.template && recipe.animation === post.design?.animation,
      ) ?? GROWTH_RECIPES.find((recipe) => recipe.template === post.design?.template);
    const recipeKey = growth?.recipe || legacyRecipe?.key;
    if (post.format !== format || !recipeKey || !performance || performance.reach < 20) continue;
    const current = groups.get(recipeKey) ?? { score: 0, weight: 0 };
    const weight = Math.max(0.1, performance.confidence / 100);
    current.score += performance.score * weight;
    current.weight += weight;
    groups.set(recipeKey, current);
  }
  return new Map([...groups].map(([key, value]) => [key, value.score / value.weight]));
}

export function growthDesignFor(quote, format = 'reel', cursor = 0, posts = [], pillar = detectPillar(quote)) {
  const series = seriesFor(pillar);
  const performance = recipePerformance(posts, format);
  const recipes = format === 'reel' ? GROWTH_RECIPES.slice(0, 4) : GROWTH_RECIPES;
  const ranked = recipes
    .map((recipe) => ({ recipe, score: performance.get(recipe.key) ?? null }))
    .filter((entry) => entry.score !== null)
    .sort((left, right) => right.score - left.score);
  const exploit = ranked.length >= 2 && cursor % 4 !== 0;
  const recipe = exploit
    ? ranked[cursor % Math.min(3, ranked.length)].recipe
    : recipes[cursor % recipes.length];
  const pillarHooks = hooks[pillar] ?? hooks.growth;
  const visual = normalizeDesign(
    {
      ...recipe,
      animation: format === 'post' ? 'static' : recipe.animation,
      music: format === 'post' ? 'silent' : recipe.music,
    },
    format,
  );
  if (format === 'reel') {
    const mood = moodFor(quote),
      config = MOODS[mood];
    const recent = posts.filter((p) => p.format === 'reel').slice(-2);
    visual.template =
      recipe.key === 'editorial-calm'
        ? 'obsidian'
        : config.templates.find((t) => !recent.some((p) => p.design?.template === t)) ||
          config.templates[cursor % config.templates.length];
    const tracks = DESIGN_OPTIONS.music.filter((track) => track !== 'silent');
    const recentTracks = posts.filter((post) => post.format === 'reel')
      .slice(1 - tracks.length).map((post) => post.design?.music);
    visual.music = [...config.music, ...tracks].find((track) => !recentTracks.includes(track));
    visual.font = recipe.font;
    visual.fontSize = 78;
    visual.textAlign = recipe.key === 'noir-impact' ? 'left' : 'center';
    visual.textPosition = 'center';
    visual.animation = 'pan';
    visual.musicVolume = 55;
  }
  const design = {
    ...visual,
    growth: {
      version: GROWTH_VERSION,
      recipe: recipe.key,
      pillar,
      hook:
        format === 'reel'
          ? planReel(quote).scenes[0].text
          : pillarHooks[Math.floor(cursor / 2) % pillarHooks.length],
      cta: `Follow for ${series.promise}.`,
      series: series.name,
      objective: 'follow',
      shareabilityScore: scoreShareability(quote),
      selection: exploit ? 'exploit' : 'explore',
    },
    performance: null,
  };
  if (format === 'reel') design.duration = planReel(quote, design).duration;
  return design;
}

export function calculatePerformanceScore(post, metrics) {
  const reach = Math.max(1, Number(metrics.reach) || 0);
  const durationMs = Math.max(1, Number(post.design?.duration || 8) * 1000);
  const completion = Math.min(1.25, (Number(metrics.averageWatchTimeMs) || 0) / durationMs);
  const shareRate = (Number(metrics.shares) || 0) / reach;
  const saveRate = (Number(metrics.saved) || 0) / reach;
  const likeRate = (Number(metrics.likes) || 0) / reach;
  const commentRate = (Number(metrics.comments) || 0) / reach;
  const raw =
    post.format === 'reel'
      ? 32 * (completion / 1.25) +
        28 * Math.min(1, shareRate / 0.03) +
        20 * Math.min(1, saveRate / 0.04) +
        12 * Math.min(1, likeRate / 0.08) +
        8 * Math.min(1, commentRate / 0.02)
      : 36 * Math.min(1, shareRate / 0.03) +
        28 * Math.min(1, saveRate / 0.04) +
        20 * Math.min(1, likeRate / 0.08) +
        16 * Math.min(1, commentRate / 0.02);
  const conversion = Math.min(1, (Number(metrics.follows) || 0) / reach / 0.015);
  const weighted = metrics.follows == null ? raw : 0.45 * raw + 55 * conversion;
  const confidence = Math.min(1, reach / 250);
  return {
    score: Math.round(weighted * confidence + 50 * (1 - confidence)),
    confidence: Math.round(confidence * 100),
  };
}
