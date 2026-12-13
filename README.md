# Why Machines Break

An interactive mechanical-engineering course for beginners: nine laws of machines, each learned in a
15-minute session (Story → Play → Fix it → Lock it in); the fix-it method is inspired by David J.
Agans' book *Debugging*. Every law lists its sources in the app. Static web app (Vite + TypeScript + Three.js), installable and offline-capable
(PWA), English/Spanish, progress saved in `localStorage`. No backend.

The curriculum is in [CURRICULUM.md](CURRICULUM.md).

## Develop

```bash
npm install
npm run dev        # local dev server
npm run typecheck  # TypeScript
npm run build      # production build into dist/
npm run preview    # serve the build
```

App icons are generated from the logo with `node scripts/icons.mjs` (needs Playwright's Chromium).

## Layout

- `src/core` – i18n, progress store, spaced review, router, DOM helpers
- `src/three` – shared renderer, `Stage` (camera, render-on-demand loop, drag handles, labels), model kit
- `src/ui` – layout shell, widgets, quiz
- `src/views` – home, law steps (story / play / fix / lock), Machine Hall, review, settings, capstone
- `src/capstone` – the capstone car: its parts (`anatomy.ts`), the nine complaints (`cases.ts`), the tests
  (`scene.ts`), the job-card UI (`capstone.ts`) and the whole car for the Machine Hall (`carhall.ts`)
- `src/laws/lN` – one folder per law: `content.ts` (story, quiz, formula), `play.ts` (sandbox),
  `fix.ts` (broken machine), `hall.ts` (explodable machine)
