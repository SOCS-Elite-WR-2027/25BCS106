# HobbyHunt

A mobile-first, installable hobby discovery app. Explore ideas, save the ones that spark
something, add your own, and log the moments you make time for them.

## Requirements

- Node.js 20 or newer
- npm

## Run locally

```powershell
cd Source-Code
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000). To install the PWA on a phone and
use its offline app shell, deploy the app over HTTPS and choose **Add to Home Screen**.

## Features

- Search and browse hobbies by category, with name and time-to-try sorting.
- Save hobbies, log a session, and see your weekly progress.
- Add and remove your own hobby ideas.
- Installable PWA app shell with offline access to cached pages.
- Responsive layouts for phones, tablets, and desktop.

## Project structure

```text
Source-Code/
├── public/                 # App UI, responsive styles, PWA manifest and service worker
├── src/store.js            # Seed data and persistent JSON-backed hobby store
├── test/server.test.js     # API and persistence tests (Node's built-in test runner)
├── data/                   # Created on first run; local hobby data is git-ignored
└── server.js               # Express API and static frontend server
```

The API persists hobby data to `data/hobbies.json`. To use another location, set
`HOBBYHUNT_DATA_FILE`; set `PORT` to change the default port `3000`.

## Development and checks

```powershell
npm run dev
npm test
npm run check
```

The app uses Express for its backend. The frontend is built with native HTML, CSS, and
JavaScript and has no client-side package dependencies.

