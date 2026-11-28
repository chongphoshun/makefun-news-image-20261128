[![make.fun](https://make.fun/badge/news-image-20261128.svg)](https://make.fun/bounty/news-image-20261128)
[![rank](https://make.fun/badge/news-image-20261128/chongphoshun/makefun-news-image-20261128/rank.svg)](https://make.fun/bounty/news-image-20261128)
[![reward](https://make.fun/badge/news-image-20261128/chongphoshun/makefun-news-image-20261128/reward.svg)](https://make.fun/bounty/news-image-20261128)

# The World in One Day — Saturday 28 November 2026

A newspaper front page drawn from scratch in Node 22 (standard library only)
that sums up the world's news of Saturday 28 November 2026 in one image:
**38 verified stories, 7 regions** — 3 leads with drawn scenes, 12 main
stories, 23 briefs, a BY THE NUMBERS strip, a schematic world map with a dot
per story location, and a DATE CHECK strip that names what was left out
(events from an earlier day) and what had not happened yet.

v2: from-zero rewrite. Region pills are computed from the story list (they
add up to 38); every text block is registered in a claim table and overlapping
blocks throw instead of drawing; every story carries its own "28 NOV" date.
Date fixes vs v1: Bronson Reed (died Fri 27 Nov) removed to DATE CHECK,
Myanmar strike dated as reported Saturday, drone toll no longer called a
record, astronaut story reframed as the PM's Saturday call.

Every story happened or was first reported on 28 Nov 2026 (sources: Reuters,
BBC, AP, AAP, ABC, Anadolu, Arab News, MSF, UKMTO). Each story carries its
own confidence tag: OFFICIAL, ON RECORD, or REPORTED.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (1024x1024 PNG, under 1 MiB). No network, no clock,
no randomness — two runs write byte-identical files.

Entry for the [make.fun bounty news-image-20261128](https://make.fun/bounty/news-image-20261128).
