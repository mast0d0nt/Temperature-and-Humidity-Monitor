# Temperature and Humidity Monitor (Climate Monitor) - Frontend

React + Vite + SCSS client application styled with a dark hacker HUD theme.

---

## Project Structure

* `src/main.jsx` — Application entry point and router setup.
* `src/pages/` — Route views (`Home`, `Measurements`, `Measurement`, `Config`, `Predict`, `NotFound`).
* `src/components/` — Reusable UI and HUD components (`MatrixIntro`, charts, cards, tables, layout elements).
* `src/hooks/` — Custom hooks, including `useApi.js` for API requests and state handling.
* `src/utils/` — Helper utilities, including `stats.js` for derived metrics (such as dew point and comfort level).
* `src/styles/` — Global SCSS stylesheets.

---

## Components

* `App` (`src/App.jsx`) — Root application component wiring routes and layout.
* `Card` (`Card.jsx`) — Reusable card container for metrics and UI blocks.
* `ScatterChart` (`Charts/ScatterChart.jsx`) — Scatter chart visualization for temperature and humidity data.
* `Sparkline` (`Charts/Sparkline.jsx`) — Compact inline trend sparkline chart.
* `FallingRuler` (`FallingRuler.jsx`) — Animated ruler/scale HUD visual element.
* `FetchError` (`FetchError.jsx`) — Error display component for failed API/network requests.
* `Layout` (`Layout.jsx`) — Shared page shell and navigation/frame layout.
* `Led` (`Led.jsx`) — Status indicator LED component.
* `Loading` (`Loading.jsx`) — Loading state indicator.
* `MatrixIntro` (`MatrixIntro.jsx`) — `<canvas>` matrix intro animation.
* `MeasurementsTable` (`MeasurementsTable.jsx`) — Tabular view of measurement records.

---

## Pages

* `/` (`Home`) — Overview dashboard with metrics, charts, and recent measurements.
* `/measurements` (`Measurements`) — Measurements list with UUID filtering.
* `/measurements/:uuid` (`Measurement`) — Single measurement details, computed metrics, and `400`/`404` error states.
* `/config` (`Config`) — System configuration (structured and raw JSON).
* `/predict`, `/predict/:x` (`Predict`) — Interactive model prediction page (range: `[0, 50]`).
* `*` (`NotFound`) — Fallback page for unmatched routes.

---

## API Endpoints Used

* `GET /api/measurements` — Fetches measurement records (`limit` supported by backend).
* `GET /api/measurements/{uuid}` — Fetches a single measurement by UUID.
* `GET /api/config` — Fetches current threshold configuration.
* `GET /api/predict/{x}` — Requests a prediction for input `x` in `[0, 50]`.

---

*2026, author: mast0d0nt*