export const FOLLOWER_STANDARD = '2026.4';

export function isFollowerEdition(design) {
  return ['2026.3', FOLLOWER_STANDARD].includes(design.growth?.version);
}

export const followerSeries = {
  focus: { name: 'After Dusk', promise: 'stories that feel like home', template: 'ocean' },
  discipline: { name: 'Late Hours', promise: 'company on the late shift', template: 'forest' },
  resilience: { name: 'Still Here', promise: "quiet reminders you're not alone", template: 'midnight' },
};

export function seriesKey(pillar) {
  if (Object.hasOwn(followerSeries, pillar)) return pillar;
  if (['courage', 'self-respect'].includes(pillar)) return 'resilience';
  return 'focus';
}

export function seriesFor(pillar) {
  return followerSeries[seriesKey(pillar)];
}
