# Kagaz — Paper Party Hub

Kagaz is a real-time multiplayer pen-and-paper mini-game hub built with Next.js App Router, Tailwind CSS v4, and a native WebSocket (`ws`) room server.

## Games in the Hub

- **5x5 Bingo** (`2–8 Players`)
- **Name Place Animal Thing** (`2–8 Players`)
- **Scribble** (`2–8 Players`)
- **Dots & Boxes** (`2–4 Players`)

*(Current milestone covers the design system, onboarding flow, WebSocket room architecture, and multiplayer lobby.)*

## Architecture

- **`/` ([page.tsx](src/app/page.tsx)):** Hydration-safe onboarding landing screen (`IntroLanding`) using `localStorage` key `kagaz_onboarded`. Returning visitors automatically skip directly to `/lobby`.
- **`/lobby` ([page.tsx](src/app/lobby/page.tsx)):** Game Hub dashboard (`SpotlightCard` grid) + **Create Room** (4-letter uppercase code) & **Join Room** flow, live player roster, Ready Up toggle, Host game switching, Match Staging shell, and an in-footer **Reset Intro / Onboarding** button.
- **`server.mjs` & `src/server/room-store.mjs`:** Out-of-the-box Node HTTP + WebSocket (`/ws`) server with Zod validation, live room broadcasts, automatic host promotion, and disconnect cleanup.

## Local Setup

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in two browser tabs to create a 4-letter room in one tab, join in the other, toggle Ready states, and sync in real time.

## Build & Checks

```bash
npx tsc --noEmit
npm run lint
npm run build
npm run start
```
