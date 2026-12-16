import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import ts from 'typescript';

const source = await readFile(new URL('../src/routes.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { resolveRoute, dashboardUrl } = await import(
  `data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`
);

test('the editor returns to a protected dashboard address, even after session expiry', () => {
  const target = new URL(dashboardUrl, 'https://studio.example/video-editor');
  assert.equal(target.hash, '#overview');
  for (const signedIn of [true, false]) {
    assert.equal(resolveRoute(target.pathname, target.hash, signedIn), 'overview');
    assert.equal(resolveRoute('/video-editor/', '', signedIn), 'video-editor');
  }
});

test('home and public anchors show the dashboard while signed in and landing after logout', () => {
  for (const hash of ['', '#main', '#faq', '#how-it-works', '#product']) {
    assert.equal(resolveRoute('/', hash, true), 'overview');
    assert.equal(resolveRoute('/', hash, false), '/');
  }
});

test('studio deep links survive authentication and public tools remain accessible', () => {
  for (const signedIn of [true, false]) {
    for (const page of [
      'calendar',
      'planner',
      'automation',
      'analytics',
      'settings',
      'studio',
      'library',
    ]) {
      assert.equal(resolveRoute('/', '#' + page, signedIn), page);
    }
    assert.equal(resolveRoute('/sounds', '', signedIn), '/sounds');
    assert.equal(resolveRoute('/post-maker/', '#intro', signedIn), '/post-maker');
  }
});
