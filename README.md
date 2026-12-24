# Game Tracker

Offline-ready tabletop turn timer and round scoreboard for Rummikub and board games.

**Live App (GitHub Pages):** https://cecilmacgregor.github.io/game-tracker/

## Install for 100% Offline Use

Once opened online once, the service worker caches the entire app and game state is saved locally in `localStorage`, so it works reliably in airplane mode or with no reception.

### Android (Chrome)
1. Open https://cecilmacgregor.github.io/game-tracker/ in **Chrome**.
2. Tap the browser menu (`⋮`) and select **Install app** (or **Add to Home screen**).
3. Confirm **Install**, then launch **Game Tracker** from your home screen.

### iOS / iPadOS (Safari)
1. Open https://cecilmacgregor.github.io/game-tracker/ in **Safari**.
2. Tap the **Share** button (`↑` in a square).
3. Scroll down and tap **Add to Home Screen**, then tap **Add**.
4. Launch **Game Tracker** from your home screen to run fullscreen and offline.

## Local Development

Requires Node.js 22+.

```bash
npm ci                    # Install dependencies
npm run dev               # Start local Vite dev server
npm test                  # Run Vitest unit tests once
npm run test:watch        # Run tests in watch mode
npm run build             # Type-check and build the PWA into dist/
npm run preview           # Preview the built PWA locally
npm run build:singlefile  # Build a standalone single-file HTML bundle into dist-singlefile/
```

## Deployment

Pushing to `main` (or triggering the **Deploy to GitHub Pages** workflow manually via `workflow_dispatch`) runs `npm ci`, `npm test`, and `npm run build`, then deploys `dist/` via GitHub Actions Pages. Ensure **Settings → Pages → Source** is set to **GitHub Actions**.
