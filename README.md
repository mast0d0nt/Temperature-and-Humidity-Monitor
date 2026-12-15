# Temperature and Humidity Monitor (a.k.a Climate Monitor)

Climate monitoring web application featuring a **FastAPI** backend and a **React + Vite + SCSS** frontend styled with a hacker theme.

---

## Project Structure

* **Root directory** — FastAPI server (`src/server.py`), data collection & persistence pipeline (`DataCollector`, `SerialManager`, `DataParser`, `DatabaseManager`), and linear regression inference handler (`LinearRegressionHandler`).
* **`src/frontend`** — React single-page application built with React Router, Vite, and SCSS, including its own `README.md`.

---

## Running the Project

> **Important:** Run each service from its own directory so Python module imports and frontend dev/proxy paths resolve properly.

### 1. Data Collection (from the project root directory)

```bash
python -m src.utilities.data_collector -p <PORT> [-b 9600] [-t 3] [-d <DB_PATH>]
```

Runs `DataCollector.collect()` using `MonitorParser` and executes the pipeline: `SerialManager` (`src/utilities/serial_manager.py`) -> `DataParser` (`src/utilities/data_parser.py`) -> `DatabaseManager` (`src/utilities/database_manager.py`), then updates `config`, writes parsed measurement records, and prints the 10 latest records from the database. Make sure you connected the board (e.g., Arduino UNO R3, ESP32-S3 etc.) beforehand!

**CLI arguments accepted by `python -m src.utilities.data_collector`:**

* `-p`, `--port` (`str`, **required**) — Serial port for the board (e.g., `/dev/ttyUSB0` or `COM3`).
* `-b`, `--baudrate` (`int`, default: `9600`) — Serial baudrate for the board.
* `-t`, `--timeout` (`float`, default: `3`) — Serial read timeout in seconds.
* `-d`, `--db-path` (`pathlib.Path`, default: `DatabaseManager.DEFAULT_DB_PATH`, i.e., `src/databases/measurements.local.sqlite3`, can be changed to a global, prepared `src/databases/measurements.sqlite3`) — Path to the SQLite database file for writing records.

**Pipeline stages & caught errors:**

* **`SerialManager` (`src/utilities/serial_manager.py`)** — Opens the serial port (`pyserial`), reads lines up to `100` records, stops after `5` consecutive empty lines with `TimeoutError`, and catches `serial.SerialException` (port configuration/open failure), `ValueError` (out-of-range parameter), and `KeyboardInterrupt` (user stop).
* **`DataParser` (`src/utilities/data_parser.py`)** — Splits `|`-delimited `raw` lines by record level (`CONFIG`, `INFO`, `WARNING`, `ERROR`), extracts threshold config (`MIN_TEMPERATURE_OK`, `MAX_TEMPERATURE_OK`, `MIN_HUMIDITY_OK`, `MAX_HUMIDITY_OK`) and processed records, and catches `KeyError`, `IndexError`, `ValueError` (with a 2-second pause before re-raising), and `KeyboardInterrupt`.
* **`DatabaseManager` (`src/utilities/database_manager.py`)** — Initializes `measurements` and `config` SQLite tables, upserts (inserts and updates) config pairs via `update_config`, inserts parsed records via `write`, and provides `read`, `read_one`, and `read_config`.

### 2. Backend (from the project root directory)

```bash
python -m src.server
```

Starts Uvicorn via `uvicorn.run("src.server:app", reload=True)` and loads the linear regression model (`model_handler.load_model()`) on startup.

### 3. Frontend (from `src/frontend`)

```bash
cd src/frontend
npm install
npm run dev
```

---

## API Endpoints

### `GET /api/measurements`

* **Query parameters:** `limit` (`int | None`, `1` to `1000`, optional).
* **Behavior:** Returns measurement records from the database via `DatabaseManager.read(limit)`.
* **Errors:** Query parameter validation errors (`422` when `limit` is outside `1..1000` or invalid) and database/server errors.

### `GET /api/measurements/{uuid}`

* **Path parameters:** `uuid` (`str`).
* **Behavior:** Returns a single measurement record by `uuid` via `DatabaseManager.read_one(uuid)`.
* **Error handling:**
  * **`400` (Bad Request)** — Returned when no record is found and `uuid.replace("-", "")` does **not** contain exactly `32` characters. Includes `detail` with `error`, `status_code: 400`, and `requested_uuid`.
  * **`404` (Not Found)** — Returned when `uuid.replace("-", "")` has `32` characters, but no matching record exists in the database. Includes `detail` with `error`, `status_code: 404`, and `requested_uuid`.

### `GET /api/config`

* **Behavior:** Returns system configuration via `DatabaseManager.read_config()`.
* **Errors:** Database read failures or server/network errors.

### `GET /api/predict/{x}`

* **Path parameters:** `x` (`float`, constrained with `ge=0, le=50`).
* **Behavior:** Runs `model_handler.predict(x)` and returns:

  ```json
  {
    "provided_value": 20.0,
    "predicted_value": 58.4
  }
  ```

* **Error handling:**

  * **`422` (Unprocessable Entity)** — Returned when `x` is not a valid float or falls outside `[0, 50]`.

---

## Frontend Error Handling

* **`useApi` (`src/hooks/useApi.js`)** — Handles standard GET requests, checks `response.ok`, builds error messages with HTTP status details, and manages `isLoading` and `error` states.
* **`Measurement` page (`/measurements/:uuid`)** — Fetches `/api/measurements/{uuid}` and parses `payload.detail` for **`400`** (invalid UUID length without hyphens) and **`404`** (valid 32-character UUID not found in database), displaying status, error message, requested UUID, and navigation actions.
* **`Predict` page (`/predict` / `/predict/:x`)** — Validates numeric input and the `0..50` range on the client, and handles API errors (including `422` `detail` messages) as well as network failures.
* **`NotFound` route** — Renders a 404 HUD view with the current `pathname` and a link back to `/`.