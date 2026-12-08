# Algo Watch

**An unofficial tracker of the ranking code X publishes: what it says today, and what changed.**

This is an independent project. It is not made by, endorsed by or connected to X Corp. or xAI.

Live page: **https://0mis.github.io/algo-watch/**

![The points table on the live page](docs/preview.png)

X publishes the code that ranks the For You feed at [xai-org/x-algorithm](https://github.com/xai-org/x-algorithm) and updates it most days. The numbers that matter sit in one long file that few people open. This project reads that file for every release, compares it with the one before, and puts the result on one page anyone can read.

It checks X's repository every 3 hours and updates itself.

## What you get

- **Field notes.** Plain-language notes on what a release changed and what the code says, each with links to the exact files in X's repository.
- **The points table.** What X's code gives for a predicted like, reply, repost, share, follow, mute, block or report, with each one also shown in "likes" so you can compare them, and a small chart of how it has moved.
- **What changed.** Every release since August 2026 that touched a setting: the old value, the new value, and a link to the exact release in X's repository.
- **Every setting.** All the settings in two files, searchable, with the switches that are on or off and the date each one last moved. One file is the one X says it mirrors from its live configuration. The other is the ranker's own file, which holds defaults written in code and has switches the first file does not.
- **Labels, in X's own words.** The labels X can attach to a post or an account, and how X's code describes what each one does.

No account, no tracking, no cookies. It is a static page. It never touches X's website or API: it only reads the public repository.

## How it works

1. `scripts/build.mjs` asks GitHub for every release of X's repository that touched `home-mixer/params/param.rs` or `vm-ranker/params.rs`.
2. It downloads each file at each release and reads every `param!( ... )` entry: the name, the type and the value.
3. It compares each release with the one before and records what was added, removed or changed.
4. It reads X's label descriptions from `under-the-hood/strato/lib/underTheHoodLabels.strato`.
5. It writes everything to `docs/data.json`. The page in `docs/index.html` shows it, together with the notes in `docs/notes.json`.
6. `scripts/brief.mjs` writes the same facts as one page of plain text, [`docs/brief.md`](docs/brief.md): the newest release, what each action is worth, the latest changes, the labels and the newest notes. It is for programs and AI models that want to read the tracker without loading the page. It is published at `https://0mis.github.io/algo-watch/brief.md`.

A GitHub Action runs those steps every 3 hours and publishes the page. If X's code has not changed, nothing is rewritten. GitHub sometimes runs scheduled jobs late or skips one, so a release can take a few hours to appear.

There are no dependencies. You need Node 18 or newer.

```
node scripts/build.mjs      # rebuild docs/data.json
node --test scripts/build.test.mjs   # run the tests
npx serve docs              # look at the page on your own computer
```

GitHub allows a small number of requests per hour without a login. If you hit the limit, set `GITHUB_TOKEN` to a token of your own and run it again.

## How to read the numbers

- **A weight is not a count.** For each post it might show you, X predicts how likely you are to take each action, multiplies each prediction by its weight, and adds the results. A post is not handed 5 points per reply.
- **These are the values in X's public code.** The file says it is mirrored from X's configuration and carries the time of its last sync. X can still run experiments that give some people different values.
- **The two files are not equal.** Where both have the same setting, the mirrored file is the better guide to what is live. The ranker's file holds defaults written in code.
- **Not everything is in these files.** Some switches live elsewhere in X's systems and are not public, and a feature can be written and switched off.
- This page reports what the code says. It does not tell you how to get around anything.

## Field notes

The notes live in [`docs/notes.json`](docs/notes.json) and are written by hand after reading a release. Each note has a date, a title, the text, and at least one source: a file path in X's repository and the release it was read at. The tests refuse a note without a source. Notes describe what the code says. They are not advice, and they say so where something cannot be known from the code.

## Plain names

Most settings appear under the name X uses in the code. The ones people ask about most have a plain name and a one-line explanation in [`scripts/names.mjs`](scripts/names.mjs). If one is wrong, or you can explain another, a pull request to that file is very welcome.

## Credits and license

The code in this repository is under the MIT License (see `LICENSE`).

All data comes from [xai-org/x-algorithm](https://github.com/xai-org/x-algorithm), which is published under the Apache License 2.0. A copy of that license is in `LICENSES/Apache-2.0.txt`, and `NOTICE` says what was taken and how it was changed. "X" is a trademark of its owner and is used here only to say whose published code this page reads.
