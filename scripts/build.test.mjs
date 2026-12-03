// Run with: node --test scripts/build.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { parseParams, parseSync, parseLabels } from './build.mjs';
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
