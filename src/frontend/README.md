# Temperature and Humidity Monitor (Climate Monitor) - Frontend

React + Vite + SCSS client application styled with a dark hacker HUD theme.

---

## Project Structure

* `src/main.jsx` — Application entry point and router setup.
* `src/App.jsx` — Root component wiring routes and layout.
* `src/index.css` — Global base styles.
* `src/assets/` — Static assets.
* `src/pages/` — Route views, one folder per page (`Home`, `Measurements`, `Measurement`, `Config`, `Predict`, `NotFound`), each with its own `.module.scss`.
* `src/components/` — Reusable UI and HUD components, one folder per component (`.jsx` + `.module.scss`).
* `src/hooks/` — Custom hooks, including `useApi.js` for API requests and state handling.
* `src/utils/` — Helper utilities, including `stats.js` for derived metrics (such as dew point and comfort level).
* `src/styles/` — Shared SCSS partials (`_hacker.scss`: theme tokens and mixins).

---

## Components

* `Card` (`components/Card/Card.jsx`) — Reusable card container for metrics and UI blocks.
* `ScatterChart` (`components/Charts/ScatterChart.jsx`) — Scatter chart of temperature and humidity.
* `Sparkline` (`components/Charts/Sparkline.jsx`) — Compact inline trend chart.
* `FallingRuler` (`components/FallingRuler/FallingRuler.jsx`) — Animated ruler HUD element.
* `FetchError` (`components/FetchError/FetchError.jsx`) — Error display for failed requests.
* `Layout` (`components/Layout/Layout.jsx`) — Shared page shell and navigation.
* `Led` (`components/Led/Led.jsx`) — Status indicator LED.
* `Loading` (`components/Loading/Loading.jsx`) — Loading indicator.
* `MatrixIntro` (`components/MatrixIntro/MatrixIntro.jsx`) — `<canvas>` matrix intro animation.
* `MeasurementsTable` (`components/MeasurementsTable/MeasurementsTable.jsx`) — Table of measurement records.

---

## Pages

* `/` (`Home`) — Overview dashboard with metrics, charts, and recent measurements.
* `/measurements` (`Measurements`) — Measurements list with UUID lookup (jumps to the measurement or shows a 400/404 message).
* `/measurements/:uuid` (`Measurement`) — Single measurement details, computed metrics, and `400`/`404` error states.
* `/config` (`Config`) — System configuration (structured and raw JSON).
* `/predict`, `/predict/:x` (`Predict`) — Interactive model prediction page (range: `[0, 50]`).
* `*` (`NotFound`) — Fallback page for unmatched routes.

---

## Setup & Scripts

Requires **Node.js 20.19+ or 22.12+**.

```bash
npm ci          # clean install from package-lock.json
npm run dev     # dev server (Vite), proxies /api to http://localhost:8000
npm run build   # production build into dist/
npm run preview # preview the production build locally
npm run lint    # ESLint
```

The backend must be running for the pages to load data. The proxy is configured in `vite.config.js`:
```js
server: { proxy: { "/api": "http://localhost:8000" } }
```

---

## API Endpoints Used

* `GET /api/measurements` — Fetches measurement records (`limit` supported by backend).
* `GET /api/measurements/{uuid}` — Fetches a single measurement by UUID.
* `GET /api/config` — Fetches current threshold configuration.
* `GET /api/predict/{x}` — Requests a prediction for input `x` in `[0, 50]`.

---

*2026, author: mast0d0nt*