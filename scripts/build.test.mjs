// Run with: node --test scripts/build.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseParams, parseSync, parseLabels, diffParams, mergeReleases } from './build.mjs';
import { describe } from './names.mjs';
import { brief } from './brief.mjs';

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

test('the brief is one page of plain text made from the data and the notes, and nothing else', () => {
  const data = {
    upstream: 'xai-org/x-algorithm',
    paramFile: 'home-mixer/params/param.rs',
    labelFile: 'labels.strato',
    head: { sha: 'abcdef1234567890', date: '2026-12-08T04:09:33Z', sync: '2026-12-07T16:00:33Z' },
    firstRelease: '2026-08-13T17:09:58Z',
    releaseCount: 3,
    likeWeight: 0.5,
    current: [{ key: 'k_filter', name: 'EnableFilter' }],
    ranker: {
      file: 'vm-ranker/params.rs',
      current: [
        { key: 'k_like', name: 'FavoriteWeight', label: 'Like', group: 'action', value: '0.5', number: 0.5, live: '0.5' },
        { key: 'k_reply', name: 'ReplyWeight', label: 'Reply', group: 'action', value: '5.0', number: 5, live: '4.0' },
        { key: 'k_report', name: 'ReportWeight', label: 'Report', group: 'action', value: '-10.0', number: -10 },
        { key: 'k_video', name: 'VqvWeight', label: 'Video view', group: 'action', value: '0.0', number: 0 },
        { key: 'k_bait', name: 'ExcludeBait', label: 'Bait labels take effect', group: 'rule', value: 'true', help: 'A labeled post loses that score.' },
        { key: 'k_other', name: 'Unlisted', value: '1' },
      ],
    },
    releases: [
      { sha: 'abcdef1234567890', date: '2026-12-08T04:09:33Z', changes: [{ kind: 'changed', key: 'k_filter', from: 'false', to: 'true', src: 'config' }, { kind: 'added', key: 'k_new', to: '0.0', src: 'ranker' }] },
      { sha: '1111111222222233', date: '2026-12-05T18:50:19Z', changes: [] },
      { sha: '9999999888888877', date: '2026-12-04T05:55:00Z', changes: [{ kind: 'removed', key: 'k_gone', from: '7', src: 'config' }] },
    ],
    labels: [{ name: 'SPAM', about: 'x', effect: 'Post is not shown on X.' }],
  };
  const notes = [
    { id: 'old', date: '2026-12-03', title: 'An older note', body: ['Old body.'], points: [], sources: [{ sha: 'abcdef1', path: 'a.rs' }] },
    { id: 'new', date: '2026-12-08', title: 'The newest note', body: ['New body.'], points: ['One.', 'Two.', 'Three.', 'Four.'], sources: [{ sha: 'abcdef1', path: 'a.rs' }] },
  ];
  const text = brief(data, notes);
  assert.match(text, /^# Algo Watch brief\n/);
  assert.match(text, /Newest release read: abcdef12 \(2026-12-08 04:09 UTC\)\. Settings last synced from X's production: 2026-12-07 16:00 UTC\. Releases read since 2026-08-13: 3\./);
  // Actions, the largest first, each counted in likes; the like itself and a weight of 0 get no bracket.
  const at = (s) => text.indexOf(s);
  assert.ok(at('- Reply: 5.0 (10 likes); the file mirrored from production says 4.0. ReplyWeight') > 0);
  assert.ok(at('- Like: 0.5. FavoriteWeight') > at('- Reply:'));
  assert.ok(at('- Video view: 0.0. VqvWeight') > at('- Like:'));
  assert.ok(at('- Report: -10.0 (-20 likes). ReportWeight') > at('- Video view:'));
  assert.equal(text.includes('Unlisted'), false, 'a setting with no plain name is left to the full page');
  assert.ok(text.includes('- Bait labels take effect: true. ExcludeBait. A labeled post loses that score.'));
  // Only releases that changed a setting, with the setting's name where the tracker knows it and the file it is in.
  assert.ok(text.includes('### 2026-12-08 04:09 UTC, commit abcdef12\n- EnableFilter: changed from false to true (home-mixer/params/param.rs)\n- k_new: added at 0.0 (vm-ranker/params.rs)'));
  assert.ok(text.includes('### 2026-12-04 05:55 UTC, commit 99999998\n- k_gone: removed (was 7) (home-mixer/params/param.rs)'));
  assert.equal(text.includes('11111112'), false);
  assert.ok(text.includes('- SPAM: Post is not shown on X.'));
  // Notes, the newest first.
  assert.ok(at('### 2026-12-08: The newest note\nNew body.\n- One.\n- Two.\n- Three.\n- (1 more points in the note)') > 0);
  assert.ok(at('### 2026-12-03: An older note') > at('### 2026-12-08: The newest note'));
  // The same data gives the same page: it changes only when X's code or a note does.
  assert.equal(brief(data, notes), text);
  assert.equal(/\d{4}-\d\d-\d\dT/.test(text), false, 'no build time on the page');
});
