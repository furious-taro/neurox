# NEUROX — project status

Cognitive training website: 100 levels, 9 skills, 67 exercise types, adaptive difficulty.
Vite + React 19 + TypeScript + Tailwind 4. No backend; progress is stored in the browser.

## Run

```
npm run dev      # http://localhost:5183
npm test         # 97 engine tests
npm run build    # static site in dist/ (works on any static host; hash routing, relative paths)
```

## Live

https://furious-taro.github.io/neurox/ — repo `furious-taro/neurox`. Source is on `main`; the
site is the built `dist/` folder pushed to the `gh-pages` branch. To update: `npm run build`,
then force-push the contents of `dist/` (plus an empty `.nojekyll`) to `gh-pages`.

## Layout

- `src/engine/` — pure logic, no UI
  - `generators/` — the 67 exercise generators (one file per skill). Each `make(d, rng)` returns
    data only and throws if the item would be ambiguous; `generate()` retries with a new seed.
  - `data/` — written word banks and puzzles for verbal and lateral tasks
  - `levels.ts` (100 levels / 10 tiers), `progression.ts` (stars, gates, XP, adaptive skill,
    review queue, streak), `daily.ts`, `assessments.ts`, `achievements.ts`
- `src/store/` — state shape + localStorage store (`neurox:v1`), export/import
- `src/components/` — `VisualView` (all SVG figures), `exercises/` (11 interaction kinds),
  `SessionRunner` (lesson → exercise → explanation), `SetFlow` (intro → run → results), `charts`
- `src/pages/` — Landing, Dashboard, Journey, LevelPage, Train, Sessions, Daily, Assessments,
  Achievements, Settings, About
- `tests/engine.test.ts` — structure checks for every generator at 15 difficulties × 40 seeds,
  independent solvers (matrix, rotations, cube nets, paper folding, piece fitting), levels 1–100,
  progression, gates, streaks, dailies, assessments, achievements

## Rules that matter

- A level clears at 2 stars (70%). Next tier needs the exam cleared + 24 of 30 tier stars.
- Scores are called "training performance scores". Never "IQ"; no claims about raising IQ.
- `#/lab/<generator-id>/<difficulty>/<seed>` is an unlinked QA route for viewing any exercise.

## Verified

- All 97 tests pass; `tsc` clean; production build succeeds.
- Checked in the browser: all 11 interaction kinds, a full level run to the results screen,
  dashboard / journey / training / daily / assessments / achievements / settings on desktop
  and at 375 px wide. No console errors.

## Not done

- No cloud accounts. Cross-device use is by backup export/import in Settings. Real sign-in
  would need a backend service (e.g. Supabase) to be created first.
- Passing runs of each timed/memory task were not played by hand to the end (failing and
  partial runs were); their scoring is simple and shares code paths with the tested ones.
- JS bundle is one 586 kB file (187 kB gzipped); could be split by page later.
