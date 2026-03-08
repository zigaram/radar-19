# RadarskaSlika.si

Radarska slika padavin za Slovenijo v živo — Next.js 14 + Leaflet + RainViewer API.

## Stack

- **Next.js 14** (App Router)
- **TypeScript**
- **Leaflet** (dynamic import, no SSR)
- **RainViewer API** — radar frames (free, no key needed)
- **Open-Meteo API** — current weather + 7-day forecast (free, no key needed)

## Razvoj lokalno

```bash
npm install
npm run dev
```

Odpri [http://localhost:3000](http://localhost:3000)

## Deploy na Vercel

```bash
# 1. Push na GitHub
git init
git add .
git commit -m "init"
git remote add origin https://github.com/YOUR_USER/radarska-slika.git
git push -u origin main

# 2. Poveži repo na vercel.com → New Project → Import
# Vercel bo sam zaznal Next.js in deployal
```

## Struktura

```
app/
  layout.tsx       # Root layout + metadata
  page.tsx         # Home page (server component)
  globals.css      # Global styles + CSS variables
components/
  RadarPage.tsx    # Main client component (state + logic)
  RadarMap.tsx     # Leaflet map (dynamic, no SSR)
  Player.tsx       # Animation player controls
  Sidebar.tsx      # Weather sidebar
lib/
  types.ts         # TypeScript interfaces
  utils.ts         # Helpers (formatTime, wmoToDesc, CITIES...)
```

## API-ji

Nobeden ne zahteva API ključa:
- `https://api.rainviewer.com/public/weather-maps.json` — radar frames
- `https://api.open-meteo.com/v1/forecast` — vreme + napoved
