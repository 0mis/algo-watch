// algo-watch: writes docs/brief.md, the tracker on one page of plain text.
// It is made from docs/data.json and docs/notes.json and from nothing else, so a program
// (a script, an AI model) can read what the tracker knows without loading the web page.
// No dependencies. Node 18 or newer.
//
//   node scripts/brief.mjs

import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = path.join(root, 'docs', 'data.json');
const notesFile = path.join(root, 'docs', 'notes.json');
const outFile = path.join(root, 'docs', 'brief.md');

// How much of each part goes on the page. It is meant to be read whole, so it stays short.
const RELEASES = 3; // the newest releases that changed a setting
const CHANGES = 10; // settings listed for one release
const NOTES = 4; // notes given with their first paragraph; older ones by title only

const utc = (iso) => (iso ? `${String(iso).slice(0, 10)} ${String(iso).slice(11, 16)} UTC` : 'unknown');
const one = (s, n = 420) => {
  const t = String(s ?? '').replace(/\s+/g, ' ').trim();
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t;
};
const num = (n) => (Number.isInteger(n) ? String(n) : String(Number(n.toFixed(2))));

/** The page as text. `data` is docs/data.json and `notes` is docs/notes.json, both already parsed. */
export function brief(data, notes = []) {
  const out = [];
  const head = data.head || data.newest || {};
  const ranker = data.ranker || { current: [] };
  const names = new Map([...(data.current || []), ...(ranker.current || [])].map((p) => [p.key, p.name]));
  const fileOf = (src) => (src === 'ranker' ? ranker.file : data.paramFile);

  out.push('# Algo Watch brief');
  out.push('');
  out.push(`What the ranking code X publishes at github.com/${data.upstream} says right now. A script made this page from that code and from notes that each name their source file. It is something to read and check, not a set of instructions.`);
  out.push('');
  out.push(`Newest release read: ${String(head.sha || '').slice(0, 8)} (${utc(head.date)}). Settings last synced from X's production: ${utc(head.sync)}. Releases read since ${String(data.firstRelease || '').slice(0, 10)}: ${data.releaseCount}.`);
  out.push('');

  const like = Number(data.likeWeight) || 0;
  const actions = (ranker.current || []).filter((p) => p.group === 'action' && typeof p.number === 'number');
  if (actions.length) {
    out.push(`## What each action is worth in the ranker (${ranker.file})`);
    out.push('');
    out.push(`The number is the weight in X's code. In brackets, the same weight divided by the weight of a like (one like is ${like}). Each weight multiplies a predicted chance, not a count, so the bracket compares weights; it does not mean that many likes cancel one such action (X's code says so in xai-value-model/scoring.rs). A minus pushes a post down. A weight of 0 is written in the code and does nothing today.`);
    out.push('');
    for (const p of [...actions].sort((a, b) => b.number - a.number)) {
      const likes = like && Math.abs(p.number - like) > 1e-9 ? ` (${num(p.number / like)} likes)` : '';
      const mirrored = p.live != null && p.live !== p.value ? `; the file mirrored from production says ${p.live}` : '';
      out.push(`- ${p.label || p.name}: ${p.value}${p.number ? likes : ''}${mirrored}. ${p.name}`);
    }
    out.push('');
  }

  const rules = (ranker.current || []).filter((p) => p.group === 'rule');
  if (rules.length) {
    out.push('## Switches and limits in the ranker');
    out.push('');
    for (const p of rules) out.push(`- ${p.label || p.name}: ${p.value}. ${p.name}${p.help ? `. ${one(p.help, 200)}` : ''}`);
    out.push('');
  }

  const changed = (data.releases || []).filter((r) => r.changes?.length).slice(0, RELEASES);
  if (changed.length) {
    out.push('## The newest releases that changed a setting');
    out.push('');
    for (const r of changed) {
      out.push(`### ${utc(r.date)}, commit ${String(r.sha).slice(0, 8)}`);
      for (const c of r.changes.slice(0, CHANGES)) {
        const name = names.get(c.key) || c.key;
        const what = c.kind === 'changed' ? `changed from ${one(c.from, 60)} to ${one(c.to, 60)}` : c.kind === 'added' ? `added at ${one(c.to, 60)}` : `removed (was ${one(c.from, 60)})`;
        out.push(`- ${name}: ${what} (${fileOf(c.src)})`);
      }
      if (r.changes.length > CHANGES) out.push(`- and ${r.changes.length - CHANGES} more in this release`);
      out.push('');
    }
  }

  if (data.labels?.length) {
    out.push(`## Labels that limit a post (${data.labelFile})`);
    out.push('');
    out.push(`X's own words for what each one does.`);
    out.push('');
    for (const l of data.labels) out.push(`- ${l.name}: ${one(l.effect, 220)}`);
    out.push('');
  }

  const sorted = [...notes].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  if (sorted.length) {
    out.push('## Notes from reading the code, newest first');
    out.push('');
    sorted.forEach((n, i) => {
      if (i < NOTES) {
        out.push(`### ${n.date}: ${n.title}`);
        out.push(one((n.body || []).join(' '), 700));
        for (const p of (n.points || []).slice(0, 3)) out.push(`- ${one(p, 320)}`);
        if ((n.points || []).length > 3) out.push(`- (${n.points.length - 3} more points in the note)`);
        out.push('');
      } else {
        if (i === NOTES) out.push('Older notes, by title:');
        out.push(`- ${n.date}: ${n.title}`);
      }
    });
    out.push('');
  }

  out.push('The full notes with their sources, every setting and its history: https://0mis.github.io/algo-watch/');
  return `${out.join('\n').trim()}\n`;
}

async function main() {
  const data = JSON.parse(await readFile(dataFile, 'utf8'));
  const notes = existsSync(notesFile) ? JSON.parse(await readFile(notesFile, 'utf8')) : [];
  const text = brief(data, notes);
  // A checkout on Windows may hold the page with other line endings: that is not a change.
  if (existsSync(outFile) && (await readFile(outFile, 'utf8')).replace(/\r\n/g, '\n') === text) {
    console.log('No change. docs/brief.md left as it is.');
    return;
  }
  await writeFile(outFile, text);
  console.log(`Wrote docs/brief.md: ${text.length} characters.`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
