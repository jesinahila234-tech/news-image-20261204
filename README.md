# The World Today — Friday, 4 December 2026

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/jesinahila234-tech/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/jesinahila234-tech/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

An entry for the [make.fun bounty news-image-20261204](https://make.fun/bounty/news-image-20261204): sum up Friday 4 December 2026's world news in one image.

## What it is

A single Node program, `main.ts`, draws a one-page newspaper front page — "The World Today" — entirely from scratch: a hand-written PNG encoder (zlib deflate plus a CRC32 table built at run time), an RGB canvas with rectangles, lines, circles and triangles, a tiny 5×7 pixel font drawn by hand, and seven small pictograms. It uses only the Node standard library. No network, no dependencies, no randomness.

The front page carries seven stories from 4 December 2026:

1. **Russia** — Blast at the nuclear arms centre in Sarov kills five; officials say no radiation leaked.
2. **Ukraine war** — Deadly strikes rock Kyiv; Russia summons British and French envoys over a "fake" Macron–Burnham call transcript.
3. **Middle East** — Houthi strike kills Syria's navy chief at a naval base in Saudi Arabia.
4. **United States** — The economy sheds 6,000 jobs in November, missing expectations.
5. **Venezuela** — Opposition leader Edmundo González returns after two years in exile.
6. **Norway** — Trump cheers the ousting of the Nobel panel chief, a first in the prize's 125-year history.
7. **France** — After 134 years, the remains of six Indigenous people from Paris's "human zoo" go home to French Guiana.

## Run it

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This writes `out/entry.png`: a 1024×1024 PNG, well under 1 MiB. Run it twice and the two files are byte-identical — the program is fully deterministic.

## License

MIT — see [LICENSE](LICENSE).
