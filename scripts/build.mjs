// algo-watch: reads the ranking code X publishes and writes docs/data.json.
// No dependencies. Node 18 or newer.
//
//   node scripts/build.mjs
//
// Set GITHUB_TOKEN (or GH_TOKEN) to raise GitHub's API rate limit. It is optional.

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe } from './names.mjs';

const UPSTREAM = 'xai-org/x-algorithm';
// The file X says it mirrors from its live configuration.
const PARAM_FILE = 'home-mixer/params/param.rs';
// The ranker's own settings file. It holds the defaults written in the ranker's code,
// including switches that do not appear in the mirrored file.
const RANKER_FILE = 'vm-ranker/params.rs';
const LABEL_FILE = 'under-the-hood/strato/lib/underTheHoodLabels.strato';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache');
const outFile = path.join(root, 'docs', 'data.json');
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

async function api(url) {
  const headers = { 'User-Agent': 'algo-watch', Accept: 'application/vnd.github+json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${url}`);
  return res.json();
}

// Raw files at a fixed commit never change, so they are cached on disk.
async function raw(sha, file) {
  const cached = path.join(cacheDir, `${sha}-${file.replace(/[\\/]/g, '__')}`);
  if (existsSync(cached)) return readFile(cached, 'utf8');
  const res = await fetch(`https://raw.githubusercontent.com/${UPSTREAM}/${sha}/${file}`, {
    headers: { 'User-Agent': 'algo-watch' },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`raw ${res.status} for ${file} at ${sha}`);
  const text = await res.text();
  await mkdir(cacheDir, { recursive: true });
  await writeFile(cached, text);
  return text;
}

async function commitsFor(file) {
  const all = [];
  for (let page = 1; page <= 10; page++) {
    const batch = await api(
      `https://api.github.com/repos/${UPSTREAM}/commits?path=${encodeURIComponent(file)}&per_page=100&page=${page}`,
    );
    all.push(...batch.map((c) => ({ sha: c.sha, date: c.commit.committer.date })));
    if (batch.length < 100) break;
  }
  return all.reverse(); // oldest first
}

// Split the inside of param!( ... ) on commas that are not inside brackets or strings.
function splitTopLevel(body) {
  const parts = [];
  let depth = 0;
  let inString = false;
  let current = '';
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (inString) {
      current += ch;
      if (ch === '\\') current += body[++i] ?? '';
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    if (ch === '(' || ch === '[' || ch === '{' || ch === '<') depth++;
    if (ch === ')' || ch === ']' || ch === '}' || ch === '>') depth--;
    if (ch === ',' && depth === 0 && parts.length < 3) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += ch;
  }
  parts.push(current.trim());
  return parts;
}

// Find every param!( ... ); block, respecting nested brackets and strings.
export function parseParams(source) {
  const params = new Map();
  const marker = 'param!(';
  let at = 0;
  while ((at = source.indexOf(marker, at)) !== -1) {
    let i = at + marker.length;
    let depth = 1;
    let inString = false;
    for (; i < source.length && depth > 0; i++) {
      const ch = source[i];
      if (inString) {
        if (ch === '\\') i++;
        else if (ch === '"') inString = false;
      } else if (ch === '"') inString = true;
      else if (ch === '(') depth++;
      else if (ch === ')') depth--;
    }
    const body = source.slice(at + marker.length, i - 1);
    at = i;
    const [name, type, key, value] = splitTopLevel(body);
    if (!key || value === undefined || !/^"/.test(key)) continue;
    params.set(key.slice(1, -1), {
      name,
      type: type.replace(/\s+/g, ' '),
      value: value.replace(/,\s*$/, '').replace(/\s+/g, ' ').trim(),
    });
  }
  return params;
}

export function parseSync(source) {
  const m = source.match(/last sync (\S+)/);
  return m ? m[1] : null;
}

export function parseLabels(source) {
  const labels = [];
  const entry = /"([A-Z0-9_]+)"\s*->\s*\{([\s\S]*?)\n\s*\},/g;
  const field = (body, name) => {
    const m = body.match(new RegExp(`${name}\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"`));
    return m ? m[1].replace(/\\"/g, '"').replace(/\s+/g, ' ').trim() : '';
  };
  let m;
  while ((m = entry.exec(source))) {
    labels.push({ name: m[1], about: field(m[2], 'about'), effect: field(m[2], 'effect') });
  }
  return labels;
}

const isNumber = (v) => /^-?\d[\d_]*(\.\d+)?$/.test(v);
const toNumber = (v) => Number(v.replace(/_/g, ''));

// What moved between two versions of a settings file. `before` is null for the first version.
export function diffParams(before, after) {
  const changes = [];
  if (!before) return changes;
  for (const [key, p] of after) {
    const old = before.get(key);
    if (!old) changes.push({ kind: 'added', key, to: p.value });
    else if (old.value !== p.value) changes.push({ kind: 'changed', key, from: old.value, to: p.value });
  }
  for (const [key, p] of before) {
    if (!after.has(key)) changes.push({ kind: 'removed', key, from: p.value });
  }
  return changes;
}

// One list of releases from both files, newest first. A release that touched both
// files appears once, with each change marked by the file it came from.
export function mergeReleases(config, ranker) {
  const bySha = new Map();
  const add = (list, src) => {
    for (const r of list) {
      const have = bySha.get(r.sha) || { sha: r.sha, date: r.date, sync: null, total: null, changes: [] };
      if (src === 'config') {
        have.sync = r.sync ?? null;
        have.total = r.total ?? null;
      }
      have.changes.push(...r.changes.map((c) => ({ ...c, src })));
      bySha.set(r.sha, have);
    }
  };
  add(config, 'config');
  add(ranker, 'ranker');
  return [...bySha.values()].sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

// Walk every release of one settings file and record each change.
async function track(file, { withSync = false } = {}) {
  const commits = await commitsFor(file);
  const history = {}; // key -> [{ date, sha, value }] (change points only)
  const releases = [];
  let previous = null;

  for (const commit of commits) {
    const source = await raw(commit.sha, file);
    if (!source) continue;
    const params = parseParams(source);
    if (params.size === 0) continue;
    const changes = diffParams(previous, params);
    for (const [key, p] of params) {
      if (!history[key]) history[key] = [{ date: commit.date, sha: commit.sha, value: p.value }];
    }
    for (const c of changes) {
      if (c.kind === 'changed') history[c.key].push({ date: commit.date, sha: commit.sha, value: c.to });
      if (c.kind === 'removed') history[c.key].push({ date: commit.date, sha: commit.sha, value: null });
      if (c.kind === 'added' && history[c.key].at(-1).value === null) {
        history[c.key].push({ date: commit.date, sha: commit.sha, value: c.to });
      }
    }
    const release = { sha: commit.sha, date: commit.date, total: params.size, changes };
    if (withSync) release.sync = parseSync(source);
    releases.push(release);
    previous = params;
  }
  if (!previous) throw new Error(`no settings found in ${file}`);
  return { commits: commits.length, history, releases, params: previous };
}

// The table of settings as they stand in the newest release of one file.
function currentRows(tracked) {
  return [...tracked.params].map(([key, p]) => {
    const points = tracked.history[key];
    const row = {
      key,
      name: p.name,
      type: p.type,
      value: p.value,
      since: points[points.length - 1].date,
      first: points[0].date,
      changes: points.length - 1,
      ...describe(key),
    };
    if (points.length > 1) row.was = points[points.length - 2].value;
    if (isNumber(p.value)) row.number = toNumber(p.value);
    return row;
  });
}

async function main() {
  console.log(`Reading ${UPSTREAM} ...`);
  const config = await track(PARAM_FILE, { withSync: true });
  console.log(`${config.commits} releases touched ${PARAM_FILE}`);

  // The ranker file is extra. If it cannot be read, the page still gets the main file.
  let ranker = null;
  try {
    ranker = await track(RANKER_FILE);
    console.log(`${ranker.commits} releases touched ${RANKER_FILE}`);
  } catch (err) {
    console.warn(`ranker file skipped: ${err.message}`);
  }

  const head = config.releases[config.releases.length - 1];
  const likeWeight = config.params.has('rust_home_mixer_favorite_weight')
    ? toNumber(config.params.get('rust_home_mixer_favorite_weight').value)
    : null;

  const current = currentRows(config);

  // Labels: X's own description of each label, at the newest commit that has the file.
  let labels = [];
  let labelsSha = null;
  try {
    const labelCommits = await commitsFor(LABEL_FILE);
    if (labelCommits.length) {
      const newest = labelCommits[labelCommits.length - 1];
      labelsSha = newest.sha;
      labels = parseLabels((await raw(newest.sha, LABEL_FILE)) || '');
      if (labelCommits.length > 1) {
        const older = labelCommits[labelCommits.length - 2];
        const before = new Set(parseLabels((await raw(older.sha, LABEL_FILE)) || '').map((l) => l.name));
        for (const l of labels) if (!before.has(l.name)) l.isNew = newest.date;
      }
    }
  } catch (err) {
    console.warn(`labels skipped: ${err.message}`);
  }

  const numericHistory = {};
  for (const [key, points] of Object.entries(config.history)) {
    if (points.length > 1 && points.every((p) => p.value === null || isNumber(p.value))) {
      numericHistory[key] = points.map((p) => [p.date.slice(0, 10), p.value === null ? null : toNumber(p.value)]);
    }
  }

  // Each file's first version is the starting point, not a change.
  const merged = mergeReleases(config.releases.slice(1), ranker ? ranker.releases.slice(1) : []);
  const shas = new Set([...config.releases, ...(ranker ? ranker.releases : [])].map((r) => r.sha));

  let rankerData = null;
  if (ranker) {
    const rankerHead = ranker.releases[ranker.releases.length - 1];
    rankerData = {
      file: RANKER_FILE,
      head: { sha: rankerHead.sha, date: rankerHead.date, total: rankerHead.total },
      firstRelease: ranker.releases[0].date,
      current: currentRows(ranker).map((row) => {
        // Where the mirrored file has the same setting, say what it holds.
        const live = config.params.get(row.key);
        return live ? { ...row, live: live.value } : row;
      }),
    };
  }

  const data = {
    generatedAt: new Date().toISOString(),
    upstream: UPSTREAM,
    paramFile: PARAM_FILE,
    labelFile: LABEL_FILE,
    head: { sha: head.sha, date: head.date, sync: head.sync, total: head.total },
    newest: { sha: merged[0]?.sha ?? head.sha, date: merged[0]?.date ?? head.date },
    firstRelease: config.releases[0].date,
    releaseCount: shas.size,
    likeWeight,
    releases: merged.map((r) => ({ ...r, changes: r.changes.map((c) => ({ ...c, ...describe(c.key) })) })),
    current,
    history: numericHistory,
    ranker: rankerData,
    labels,
    labelsSha,
  };

  // Only rewrite the file when something other than the build time changed,
  // so the repository gets a new commit only when X's code did.
  const withoutTime = (d) => JSON.stringify({ ...d, generatedAt: null });
  if (existsSync(outFile)) {
    try {
      const old = JSON.parse(await readFile(outFile, 'utf8'));
      if (withoutTime(old) === withoutTime(data)) {
        console.log('No change since the last build. docs/data.json left as it is.');
        return;
      }
    } catch {
      // unreadable old file: fall through and rewrite it
    }
  }

  await mkdir(path.dirname(outFile), { recursive: true });
  await writeFile(outFile, JSON.stringify(data));
  const changed = data.releases.filter((r) => r.changes.length).length;
  console.log(
    `Wrote docs/data.json: ${current.length} settings in the mirrored file, ${rankerData ? rankerData.current.length : 0} in the ranker file, ${data.releaseCount} releases (${changed} with changes), ${labels.length} labels.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
