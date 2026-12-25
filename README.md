# MTC Grupa / Micro Med Therapeutics (MMT)

Platforma telemedyczna, rejestr regulacji dla 192 krajów, marketplace apteczno-kurierski, galeria lokali licencyjnych z wycenami pakietów, 3-poziomowy system dokumentów oraz panel administratora z analizą zdjęć Gemini Vision AI.

Operator: **Danoel Lesniak** · Kontakt: **mtcgrupa@hotmail.com**

## Wymagania

- Node.js **22+**
- Klucz `GEMINI_API_KEY` (dla endpointów AI: `/api/ai/travel-guide`, `/api/vision-venue`)
- Opcjonalnie `VITE_GOOGLE_MAPS_API_KEY` (dla interaktywnej mapy Google Maps Platform)

## Uruchomienie lokalne

```bash
npm install
cp .env.example .env
# Uzupełnij zmienne środowiskowe w pliku .env
npm run dev
```

Aplikacja uruchamia się na `http://localhost:3000`.

## Build i produkcja

```bash
npm run lint
npm run build
NODE_ENV=production npm start
```

## Struktura kluczowych zasobów

- `public/assets/start/` — grafika strony startowej (`mmt_welcome_bg.jpg`)
- `public/assets/venues/` — galeria 6 formatów lokali licencyjnych (`P1`, `C1`, `S1`, `K1`, `A2`, `P2`)
- `public/docs/` — 3 poziomy dokumentów do pobrania (`free/`, `deposit-20/`, `full-80/`)
- `server.ts` — serwer Express z middleware Vite (dev) oraz endpointami API AI
