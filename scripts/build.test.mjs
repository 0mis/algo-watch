// Run with: node --test scripts/build.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseParams, parseSync, parseLabels, diffParams, mergeReleases } from './build.mjs';
import { describe } from './names.mjs';

test('reads a one-line parameter', () => {
  const p = parseParams('param!(RetweetWeight, f64, "rust_home_mixer_retweet_weight", 1.0);');
  assert.deepEqual(p.get('rust_home_mixer_retweet_weight'), { name: 'RetweetWeight', type: 'f64', value: '1.0' });
});

test('reads a parameter spread over several lines', () => {
  const p = parseParams(`param!(
    NotInterestedWeight,
    f64,
    "rust_home_mixer_not_interested_weight",
    -55.72
);`);
  assert.equal(p.get('rust_home_mixer_not_interested_weight').value, '-55.72');
});

test('keeps a list value in one piece, commas and brackets included', () => {
  const p = parseParams(`param!(
    Rates,
    Vec<String>,
    "rust_home_mixer_rates",
    vec![
        "A:0.3".to_string(),
        "B (test), two:0".to_string()
    ]
);
param!(After, bool, "rust_home_mixer_after", true);`);
  assert.equal(p.get('rust_home_mixer_rates').value, 'vec![ "A:0.3".to_string(), "B (test), two:0".to_string() ]');
  assert.equal(p.get('rust_home_mixer_rates').type, 'Vec<String>');
  assert.equal(p.get('rust_home_mixer_after').value, 'true');
});

test('reads the config sync time from the file header', () => {
  assert.equal(
    parseSync('// mirrored from config feature-switch defaults; last sync 2026-12-02T16:00:30Z\nuse x;'),
    '2026-12-02T16:00:30Z',
  );
  assert.equal(parseSync('use x;'), null);
});

test('reads labels with their description and effect', () => {
  const labels = parseLabels(`
  "FIRST_LABEL" -> {
    about =
      "What it is.",
    effect = "What it does.",
  },
  "SECOND_LABEL" -> {
    about = "Only a description, with a \\"quote\\".",
  },
`);
  assert.deepEqual(labels, [
    { name: 'FIRST_LABEL', about: 'What it is.', effect: 'What it does.' },
    { name: 'SECOND_LABEL', about: 'Only a description, with a "quote".', effect: '' },
  ]);
});

test('gives plain names to known settings and leaves the rest alone', () => {
  assert.equal(describe('rust_home_mixer_favorite_weight').label, 'Like');
  assert.equal(describe('rust_home_mixer_favorite_weight').group, 'action');
  assert.equal(describe('rust_home_mixer_cold_start_follower_cap').group, 'rule');
  assert.deepEqual(describe('rust_home_mixer_something_new'), {});
});

test('reports what was added, changed and removed between two versions', () => {
  const before = parseParams('param!(A, bool, "k_a", false);\nparam!(B, f64, "k_b", 1.0);');
  const after = parseParams('param!(A, bool, "k_a", true);\nparam!(C, u32, "k_c", 5);');
  assert.deepEqual(diffParams(before, after), [
    { kind: 'changed', key: 'k_a', from: 'false', to: 'true' },
    { kind: 'added', key: 'k_c', to: '5' },
    { kind: 'removed', key: 'k_b', from: '1.0' },
  ]);
  assert.deepEqual(diffParams(null, after), []);
});

test('merges the two files into one list of releases, newest first', () => {
  const config = [
    { sha: 'aaa', date: '2026-12-02T00:00:00Z', sync: '2026-12-01T16:00:00Z', total: 3, changes: [{ kind: 'added', key: 'k_c', to: '5' }] },
    { sha: 'ccc', date: '2026-12-04T00:00:00Z', sync: '2026-12-03T16:00:00Z', total: 3, changes: [] },
  ];
  const ranker = [
    { sha: 'bbb', date: '2026-12-03T00:00:00Z', total: 2, changes: [{ kind: 'changed', key: 'k_a', from: 'false', to: 'true' }] },
    { sha: 'ccc', date: '2026-12-04T00:00:00Z', total: 2, changes: [{ kind: 'changed', key: 'k_s', from: 'false', to: 'true' }] },
  ];
  const merged = mergeReleases(config, ranker);
  assert.deepEqual(merged.map((r) => r.sha), ['ccc', 'bbb', 'aaa']);
  assert.equal(merged[0].sync, '2026-12-03T16:00:00Z');
  assert.deepEqual(merged[0].changes, [{ kind: 'changed', key: 'k_s', from: 'false', to: 'true', src: 'ranker' }]);
  assert.equal(merged[1].sync, null);
  assert.equal(merged[2].changes[0].src, 'config');
});

test('field notes are well formed and every source names a file and a release', () => {
  const notes = JSON.parse(readFileSync(new URL('../docs/notes.json', import.meta.url), 'utf8'));
  assert.ok(Array.isArray(notes) && notes.length > 0);
  const ids = new Set();
  for (const n of notes) {
    assert.match(n.date, /^\d{4}-\d{2}-\d{2}$/, n.id);
    assert.ok(n.id && !ids.has(n.id), 'unique id: ' + n.id);
    ids.add(n.id);
    assert.ok(n.title && n.title.length < 90, n.id);
    assert.ok((n.body || []).length + (n.points || []).length > 0, n.id);
    assert.ok((n.sources || []).length > 0, 'a note needs at least one source: ' + n.id);
    for (const s of n.sources) {
      assert.match(s.sha, /^[0-9a-f]{7,40}$/, n.id);
      assert.ok(s.path && !s.path.startsWith('/') && !s.path.includes('..'), n.id);
    }
  }
});
