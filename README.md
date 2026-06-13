# Bouquet-Simulator

A driving-lesson simulator for Cameroon (right-hand traffic) and Mozambique
(left-hand traffic) — country-specific lessons, 80%-to-pass exams, and four
live audio/video mini-simulations (steering, braking reaction, hazard
detection, roundabout) built with React + Web Audio + Canvas.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173
```

## Build
```bash
npm run build    # outputs to /dist
npm run preview  # preview the production build
```

## Deploy to Vercel
1. Push this folder to a GitHub repo.
2. Go to vercel.com → Add New → Project → import the repo.
3. Vercel auto-detects Vite (build: `npm run build`, output: `dist`). Click Deploy.

No environment variables are required.
