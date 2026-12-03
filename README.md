# Algo Watch

**An unofficial tracker of the ranking code X publishes: what it says today, and what changed.**

This is an independent project. It is not made by, endorsed by or connected to X Corp. or xAI.

Live page: **https://0mis.github.io/algo-watch/**

![The points table on the live page](docs/preview.png)

X publishes the code that ranks the For You feed at [xai-org/x-algorithm](https://github.com/xai-org/x-algorithm) and updates it most days. The numbers that matter sit in one long file that few people open. This project reads that file for every release, compares it with the one before, and puts the result on one page anyone can read.

It checks X's repository every 6 hours and updates itself.

## What you get

- **The points table.** What X's code gives for a predicted like, reply, repost, share, follow, mute, block or report, with each one also shown in "likes" so you can compare them, and a small chart of how it has moved.
- **What changed.** Every release since August 2026 that touched a setting: the old value, the new value, and a link to the exact release in X's repository.
- **Every setting.** All the settings in the file, searchable, with the switches that are on or off and the date each one last moved.
- **Labels, in X's own words.** The labels X can attach to a post or an account, and how X's code describes what each one does.

No account, no tracking, no cookies. It is a static page. It never touches X's website or API: it only reads the public repository.

## How it works

1. `scripts/build.mjs` asks GitHub for every release of X's repository that touched `home-mixer/params/param.rs`.
2. It downloads that file at each release and reads every `param!( ... )` entry: the name, the type and the value.
3. It compares each release with the one before and records what was added, removed or changed.
4. It reads X's label descriptions from `under-the-hood/strato/lib/underTheHoodLabels.strato`.
5. It writes everything to `docs/data.json`. The page in `docs/index.html` shows it.

A GitHub Action runs those steps every 6 hours and publishes the page. If X's code has not changed, nothing is rewritten.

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
- **Not everything is in this file.** Some switches live elsewhere in X's systems and are not public, and a feature can be written and switched off.
- This page reports what the code says. It does not tell you how to get around anything.

## Plain names

Most settings appear under the name X uses in the code. The ones people ask about most have a plain name and a one-line explanation in [`scripts/names.mjs`](scripts/names.mjs). If one is wrong, or you can explain another, a pull request to that file is very welcome.

## Credits and license

The code in this repository is under the MIT License (see `LICENSE`).

All data comes from [xai-org/x-algorithm](https://github.com/xai-org/x-algorithm), which is published under the Apache License 2.0. A copy of that license is in `LICENSES/Apache-2.0.txt`, and `NOTICE` says what was taken and how it was changed. "X" is a trademark of its owner and is used here only to say whose published code this page reads.
