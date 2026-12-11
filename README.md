# Curve Saver

A mobile-first Progressive Web App: a 25-minute living-room workout & nutrition
plan built for a busy mom of two working two jobs — with a 10-minute "Crazy Day"
express mode for the days life wins.

## Five questions (Huang system-design card, Dec 11 2026)
1. **What are we building?** A static-export PWA (25-minute workout + nutrition plan); state lives in the visitor's `localStorage`. Live: https://oclarkali-max.github.io/curve-saver/
2. **How big?** One page, no server, no database, no accounts — GitHub Pages CDN serves every visitor.
3. **Where will it break first?** The service worker under the `/curve-saver/` subpath (root-absolute paths cache the wrong site) and a hung network on navigation — fixed scope-relative with a 3s navigation timeout falling back to the cached shell (`public/sw.js`).
4. **What are we trading?** Offline shell may serve one deploy behind until the network answers; no queue/idempotency/rate-limit boxes — there is no write path to protect (localStorage writes are settings, i.e. upserts by nature).
5. **How will we know?** `/curve-saver/health.json` liveness + deployment check (outside curl) after every push.

## Quick start

```bash
npm install
npm run dev     # local dev at http://localhost:3000
npm run build   # production build
npm run start   # serve the production build
```

## How it's put together

- **Theme & copy live in one file:** `src/config/theme.config.json`
  (profile, palette, motivational copy). UI components never hard-code the
  palette — `src/app/layout.tsx` injects `theme.primaryHex` / `theme.surfaceHex`
  into the CSS custom properties `--color-primary` / `--color-surface`, and
  Tailwind maps its `primary` / `surface` colors to those variables, so buttons,
  active day tabs, the progress bar, and card accents all follow the config.
  The same hex drives the `<meta name="theme-color">` viewport export and
  `public/manifest.json`.

- **Regenerate the theme from an Instagram profile:**

  ```bash
  node scripts/generate-theme.js --ig naaliah_ \
    --bio "#TeamLeo … Mother of Briel AND Bryson" \
    --colors "#D4AF37,#141416"
  ```

  With `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` set, the script asks an LLM for
  the theme under a strict JSON schema matching `theme.config.json`. Without a
  key it uses a deterministic heuristic (supplied colors + a tone read of the
  bio) and **says so in its printed summary**. Either way it rewrites
  `src/config/theme.config.json` and prints the chosen palette and tone.

- **Workouts:** `src/data/workouts.ts` holds the 3-day plan (sets / reps / rest /
  form cues) and the 80/20 cheat-sheet data (protein staples + fun-food budget).

- **State:** checked exercises, active day, and the Crazy Day toggle persist in
  `localStorage`. Rest timers keep the screen awake via the Screen Wake Lock API
  while they run and play a gentle Web Audio chime when they finish.

- **PWA:** `public/manifest.json` + `public/sw.js` (registered by
  `src/components/ServiceWorkerRegister.tsx`) make it installable to iOS/Android
  home screens. The avatar (`public/assets/avatar.jpg`) and app icons
  (`public/icons/`) are generated gold-monogram graphics — no personal photos.

## Layout

```
scripts/generate-theme.js     theme generator (LLM or heuristic fallback)
public/                       manifest.json, sw.js, avatar + icons
src/config/theme.config.json  ← the decoupled theme & copy config
src/data/workouts.ts          workout days + cheat sheet data
src/components/               Dashboard, ExerciseCard, CheatSheet, wake lock, chime
src/app/                      App Router layout + page
```
