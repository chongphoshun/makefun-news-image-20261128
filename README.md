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

v3: fresh rewrite (new engine, new font, new layout). Region pills are
computed from the story list (Europe 14, Asia 8, N. America 2, Middle East 7,
Latin America 3, Oceania 3, Africa 1 = 38); every text block is registered
in a claim table and overlapping blocks throw instead of drawing; every story
carries its own "28 NOV" date. Date fixes vs v2: seven stories that were
Friday/Thursday events are out of the briefs and mains and live only in
DATE CHECK — Mackenzie verdict, Quebec Bill 21 ruling, Macy's 100th parade,
Zelensky BBC interview, OpenAI countersuit, stocks' best week, Reagan jets
clip. Sanaa casualty figure corrected to 13 hurt. A DATE CHECK consistency
pass throws if any dropped story also appears as a 28 Nov story.

Every story happened or was first reported on 28 Nov 2026 (sources: Reuters,
BBC, AP, CNN, AFP, AAP, ABC, Anadolu, Arab News, MSF, UKMTO, Yonhap, IANS,
PIB, and others). Each story carries its own confidence tag: OFFICIAL,
ON RECORD, or REPORTED.

## Run

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Writes `out/entry.png` (1024x1024 PNG, under 1 MiB). No network, no clock,
no randomness — two runs write byte-identical files.

Entry for the [make.fun bounty news-image-20261128](https://make.fun/bounty/news-image-20261128).
