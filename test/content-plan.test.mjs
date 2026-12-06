import test from 'node:test';
import assert from 'node:assert/strict';
import { captionFor, POST_WEEKDAYS, REEL_TIMES } from '../server/content-plan.mjs';

test('content plan schedules three Reels daily and two posts weekly', () => {
  assert.equal(REEL_TIMES.length, 3);
  assert.equal(new Set(REEL_TIMES).size, 3);
  assert.equal(POST_WEEKDAYS.length, 2);
});

test('captions preserve the story and promise a reason to follow', () => {
  const quote = 'Test quote.';
  const captions = ['focus', 'discipline', 'resilience'].map((pillar, cursor) =>
    captionFor(quote, 'reel', cursor, { pillar }),
  );
  assert.ok(new Set(captions).size >= 2);
  assert.ok(captions.every((caption) => caption.includes('#silentforward')));
  assert.ok(captions.every((caption) => caption.startsWith(quote)));
  assert.ok(captions.every((caption) => caption.includes('Follow @silentforward for')));
});

test('the catalog sustains the recent-message window and rotates every Reel track', async () => {
  const { messages, editorialPillars } = await import('../server/message-catalog.mjs');
  const { growthDesignFor } = await import('../server/growth-engine.mjs');
  const { chooseQuote } = await import('../server/reel-plan.mjs');
  const { DESIGN_OPTIONS } = await import('../server/design.mjs');
  const tracks = DESIGN_OPTIONS.music.filter((track) => track !== 'silent');
  const posts = [];
  for (let cursor = 0; cursor < messages.length + 90; cursor++) {
    const quote = chooseQuote(messages, cursor, posts);
    const design = growthDesignFor(quote, 'reel', cursor, posts);
    if (editorialPillars.has(quote)) assert.equal(design.growth.pillar, editorialPillars.get(quote));
    assert.ok(tracks.includes(design.music));
    assert.ok(posts.slice(1 - tracks.length).every((post) => post.design.music !== design.music));
    posts.push({ quote, design, format: 'reel' });
  }
  assert.equal(new Set(posts.map((post) => post.quote)).size, messages.length);
});
