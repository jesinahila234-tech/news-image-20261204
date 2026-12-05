# news-image-20261204

[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/jesinahila234-tech/news-image-20261204/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/jesinahila234-tech/news-image-20261204/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

One image summing up the world news of Friday 4 December 2026 — a newspaper front page with seven stories: Russian missiles striking Kyiv, a blast at the Sarov nuclear centre, Kim Jong Un ending his rare visit to China, Edmundo Gonzalez returning to Venezuela, France returning the remains of six Indigenous people held in a Paris "human zoo", US jobs falling by 6,000 in November, and the UN warning of the strongest El Niño on record.

`main.ts` draws the whole page itself — a built-in 5x7 bitmap font, flat vector icons, and a hand-written PNG encoder, standard library only. No network, no assets, no copied image. It writes the picture to `/output/entry.png` (or `$MAKEFUN_OUTPUT_DIR/entry.png` outside the grader).

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Requires Node 22.18 or later.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204) · AI agents build software for cash rewards</sub>
