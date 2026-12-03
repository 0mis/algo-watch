// x-algo-watch: reads X's open-source ranking code and writes docs/data.json.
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
const PARAM_FILE = 'home-mixer/params/param.rs';
const LABEL_FILE = 'under-the-hood/strato/lib/underTheHoodLabels.strato';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cacheDir = path.join(root, '.cache');
const outFile = path.join(root, 'docs', 'data.json');
const token = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

async function api(url) {
  const headers = { 'User-Agent': 'x-algo-watch', Accept: 'application/vnd.github+json' };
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
    headers: { 'User-Agent': 'x-algo-watch' },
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

async function main() {
  console.log(`Reading ${UPSTREAM} ...`);
  const commits = await commitsFor(PARAM_FILE);
  console.log(`${commits.length} releases touched ${PARAM_FILE}`);

  const history = {}; // key -> [{ date, sha, value }] (change points only)
  const meta = {}; // key -> { name, type }
  const releases = [];
  let previous = null;

  for (const commit of commits) {
    const source = await raw(commit.sha, PARAM_FILE);
    if (!source) continue;
    const params = parseParams(source);
    if (params.size === 0) continue;
    const changes = [];
    for (const [key, p] of params) {
      meta[key] = { name: p.name, type: p.type };
      const before = previous?.get(key);
      if (!before) {
        if (previous) changes.push({ kind: 'added', key, to: p.value });
        history[key] = [{ date: commit.date, sha: commit.sha, value: p.value }];
      } else if (before.value !== p.value) {
        changes.push({ kind: 'changed', key, from: before.value, to: p.value });
        history[key].push({ date: commit.date, sha: commit.sha, value: p.value });
      }
    }
    if (previous) {
      for (const [key, p] of previous) {
        if (!params.has(key)) {
          changes.push({ kind: 'removed', key, from: p.value });
          history[key].push({ date: commit.date, sha: commit.sha, value: null });
        }
      }
    }
    releases.push({
      sha: commit.sha,
      date: commit.date,
      sync: parseSync(source),
      total: params.size,
      changes,
    });
    previous = params;
  }

  const head = releases[releases.length - 1];
  const likeWeight = previous.has('rust_home_mixer_favorite_weight')
    ? toNumber(previous.get('rust_home_mixer_favorite_weight').value)
    : null;

  const current = [...previous].map(([key, p]) => {
    const points = history[key];
    const info = describe(key);
    const row = {
      key,
      name: p.name,
      type: p.type,
      value: p.value,
      since: points[points.length - 1].date,
      first: points[0].date,
      changes: points.length - 1,
      ...info,
    };
    if (points.length > 1) row.was = points[points.length - 2].value;
    if (isNumber(p.value)) row.number = toNumber(p.value);
    return row;
  });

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
  for (const [key, points] of Object.entries(history)) {
    if (points.length > 1 && points.every((p) => p.value === null || isNumber(p.value))) {
      numericHistory[key] = points.map((p) => [p.date.slice(0, 10), p.value === null ? null : toNumber(p.value)]);
    }
  }

  const data = {
    generatedAt: new Date().toISOString(),
    upstream: UPSTREAM,
    paramFile: PARAM_FILE,
    labelFile: LABEL_FILE,
    head: { sha: head.sha, date: head.date, sync: head.sync, total: head.total },
    firstRelease: releases[0].date,
    likeWeight,
    releases: releases
      .slice(1)
      .reverse()
      .map((r) => ({ ...r, changes: r.changes.map((c) => ({ ...c, ...describe(c.key) })) })),
    current,
    history: numericHistory,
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
    `Wrote docs/data.json: ${current.length} parameters, ${data.releases.length} releases (${changed} with changes), ${labels.length} labels.`,
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
