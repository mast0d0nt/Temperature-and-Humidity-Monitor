# Climate Monitor — Frontend

Frontend application built with **React**, **React Router**, **Vite**, and **SCSS**, styled around a dark hacker HUD palette (`#010a04`, `#39ff7a`, `#b6ff00`) and monospace typography (`Fira Code` / `JetBrains Mono`).

---

## Running the Frontend

Run commands from the React directory (`src/frontend`):

```bash
npm install
npm run dev
```

Make sure the FastAPI backend is running separately from the project root:

```bash
python -m src.server
```

---

## Pages & Features

* **`/` (`Home`)** — Climate dashboard with metric cards, charts, and measurements table; the `<canvas>` `MatrixIntro` animation plays once per session and does not replay across SPA route transitions.
* **`/measurements` (`Measurements`)** — Loads measurements from `/api/measurements`, filters records by UUID query, and opens individual measurement views.
* **`/measurements/:uuid` (`Measurement`)** — Displays a single record (`/api/measurements/{uuid}`), computed metrics (such as dew point and comfort level via `src/utils/stats.js`), metadata, and dedicated handling for **`400`** and **`404`** responses.
* **`/config` (`Config`)** — Displays `/api/config` settings in both a structured view and a Raw JSON view.
* **`/predict` (and `/predict/:x` if routed)** — Interactive prediction interface for `/api/predict/{x}` supporting values in `[0, 50]` via number input, slider, and presets.
* **Fallback (`NotFound`)** — Displays the unmatched path and a navigation link back to the app root.

---

## Error Handling

* **`FetchError`** — Shown when API requests fail or network errors occur.
* **`400` and `404` on `Measurement`** — Displays HTTP status, backend `detail.error` text, requested UUID, and context distinguishing an invalid UUID length (`400`) from a missing database record (`404`).
* **Input validation** — Guards against empty UUID submissions and out-of-range (`< 0` or `> 50`) prediction inputs.