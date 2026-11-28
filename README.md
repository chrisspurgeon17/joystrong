# JoyStrong

Strength for Today. Growth for Tomorrow.

JoyStrong is a mobile-first family fitness app. Choose a fictional sample profile to explore it, or use **Manage profiles** to add your own. Workouts, profiles, and photos stay in this browser.

## Run locally

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Use the local URL printed by Vite. To try offline recovery, use the production preview:
```sh
npm run build
npm run preview
```

Open the preview online once so the service worker can cache the app. Keep using the same browser and URL. Wait for **Saved on device** before closing a workout. Settings includes a private JSON backup and restore, also accessible from the profile picker. Clearing browser data removes locally stored workouts and photos, so keep a backup. Service workers require HTTPS or localhost.

```sh
npm run lint
npm run build
npm test
npx playwright install chromium
npm run test:e2e
```

## Install on a phone

Deploy the contents of `dist/` to a stable HTTPS URL. On iPhone, open it in Safari and choose **Share → Add to Home Screen**, then enable **Open as Web App** if shown. On Android, open it in Chrome and choose **Install app** or **Add to Home screen** from the menu.

Open JoyStrong from the new icon while online once before using it offline. Each phone keeps its own profiles and workouts. To move data from the desktop preview, download a backup from Settings and restore it inside the installed app on the phone. Keep using the same hosted URL, since a new origin starts with separate storage.

## Architecture and delivery

- [x] Foundation: React, TypeScript, Vite, Tailwind, React Router, Recharts, and repeatable verification.
- [x] Clickable prototype: profile picker, dashboard, routine builder, warm-up, strength logging, cool-down, session summary, exercise history, and settings.
- [x] Connect the JoyStrong GitHub repository.
- [ ] Review the pilot on actual phones.
- [x] Local workout tracking: Dexie/IndexedDB, profile management, full catalog, recovery and backups.
- [ ] Verify close, lock, and network recovery on the family's actual phones.
- [ ] Private family sync trial: Google Identity Services, Sheets and Drive. Test authorization and concurrent writes on two devices before extending the integration.
- [ ] Coaching, expanded analytics, cardio and measurements.
- [ ] Installable PWA release, safe updates and family pilot.

Future home screen idea: show a verse of the day on first open, controlled by the existing Faith encouragement setting. Use attributed wording from a permitted translation.

The Dexie repository in `src/storage.ts` imports the prototype's local data on the first opening at the same browser origin. It writes each latest workspace snapshot transactionally and rejects stale writes from another tab. Session creation snapshots routine movements and targets, so an edit to a routine leaves workout history intact. The production build's service worker caches versioned app assets, and new workers wait for open pages to close. JSON backups include active sessions and photos.

For shared storage, retain stable IDs and an append-only Changes worksheet with operation IDs and base revisions. Keep workbook data and photos private. Use a persistent sync queue and preserve conflicting edits for review. The Google integration trial must pass before the wider sync work begins.

The build uses relative assets and hash routes for a GitHub Pages base path. The Pages workflow publishes `dist/` on updates to `main`. Keep personal data out of the repository and deployment.

## Prototype artwork

The dashboard hero (`src/gym-hero.jpg`) was created with the built-in ImageGen tool. Prompt:

> Photorealistic editorial fitness dashboard hero, landscape wide 3:1 crop, no text. Close-up of a fit adult woman's side profile from shoulders to hips preparing to lift a black dumbbell at a warmly lit gym, subject and dumbbells entirely in the rightmost 45 percent, very deep dark teal shadow and clean negative space throughout left half, dramatic amber window light from right, fine film grain, grounded and welcoming premium photography, no lettering or branding.
