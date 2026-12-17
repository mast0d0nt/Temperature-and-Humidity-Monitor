# Temperature and Humidity Monitor (Climate Monitor)

Climate monitoring web application featuring a **FastAPI** backend and a **React + Vite + SCSS** frontend styled with a hacker theme.

---

## Project Structure

* `src/server.py` — FastAPI backend entrypoint and API route definitions (`/api/measurements`, `/api/measurements/{uuid}`, `/api/config`, `/api/predict/{x}`).
* `src/utilities/` — Hardware data collection and persistence pipeline:
  * `serial_manager.py` (`SerialManager`) — Reads raw lines from the serial board over `pyserial`.
  * `data_parser.py` (`DataParser`) — Parses `|`-delimited `CONFIG`, `INFO`, `WARNING`, and `ERROR` records.
  * `database_manager.py` (`DatabaseManager`) — Manages SQLite initialization, `config` updates, and `measurements` reads/writes.
  * `data_collector.py` (`DataCollector`) — CLI utility (`python -m src.utilities.data_collector`) orchestrating the pipeline.
* `src/ml/linear_regression.py` (`LinearRegressionHandler`) — Data loading, preprocessing, training, evaluation, prediction, visualization, and `.joblib` model persistence.
* `src/databases/` — SQLite database storage (default `measurements.local.sqlite3`).
* `src/frontend/` — React + Vite + SCSS client application (`Home`, `Measurements`, `Measurement`, `Config`, `Predict`, `NotFound`) and its own `README.md`.
* `tests/` — `pytest` test suite covering `SerialManager`, `DataParser`, `DatabaseManager`, `DataCollector`, and `LinearRegressionHandler`.

---

## Step-by-Step Commands

> **Important:** Run each service from the directory indicated in its heading so Python module imports and frontend dev/proxy paths resolve properly. **You can control the data flow in one of the following ways:**
> * Connect the board (e.g., Arduino UNO R3, ESP32-S3 (flashed with compatible serial output and wired for its pinout/3.3V logic) etc.) before running the data collector.
> * If you don't want to connect a board or don't have one, you can use predefined data: `src/databases/measurements.sqlite3` database and `src/ml/models/linear_regression.joblib` model.

### 1. Data Collection (from the project root directory)

```bash
python -m src.utilities.data_collector -p <PORT> [-b 9600] [-t 3] [-d <DB_PATH>] [-m <MODEL_PATH>]
```

### 2. Backend (from the project root directory)

```bash
python -m src.server
```

### 3. Frontend (from `src/frontend`)

```bash
cd src/frontend
npm install
npm run dev
```

---

## Technical Details & Architecture Notes

### Data Collection Pipeline (`src.utilities.data_collector`)

Runs `DataCollector.collect()` via `MonitorParser` along the pipeline: `SerialManager` (`src/utilities/serial_manager.py`) -> `DataParser` (`src/utilities/data_parser.py`) -> `DatabaseManager` (`src/utilities/database_manager.py`) -> `LinearRegressionHandler` (`src/ml/linear_regression.py`). Updates `config`, writes parsed measurement records, trains and saves the linear regression model with prediction graph once `records // 50 (milestone) > 0`, and prints 10 latest records from the database.

**CLI arguments:**

* `-p`, `--port` (`str`, **required**) — Serial port for the board (e.g., `/dev/ttyUSB0` or `COM5`).
* `-b`, `--baudrate` (`int`, default: `9600`) — Serial baudrate for the board.
* `-t`, `--timeout` (`float`, default: `3`) — Serial read timeout in seconds.
* `-d`, `--db-path` (`pathlib.Path`, default: `DatabaseManager.DEFAULT_DB_PATH`, i.e., `src/databases/measurements.sqlite3`; can be changed to any other valid one) — Path to the SQLite database file for writing records.
* `-m`, `--model-path` (`pathlib.Path`, default: `LinearRegressionHandler.DEFAULT_MODEL_PATH`, i.e., `src/ml/models/linear_regression.joblib`; can be changed to any other valid one) — Path to the `.joblib` model file for loading, prediction, visualization, and saving records.

**Stages & errors handling:**

* **`SerialManager` (`src/utilities/serial_manager.py`)** — Opens the serial port (`pyserial`), reads lines up to `100` records, stops after `5` consecutive empty lines with `TimeoutError`, and catches `serial.SerialException` (port configuration/open failure), `ValueError` (out-of-range parameter), and `KeyboardInterrupt` (user stop).
* **`DataParser` (`src/utilities/data_parser.py`)** — Splits `|`-delimited `raw` lines by record level (`CONFIG`, `INFO`, `WARNING`, `ERROR`), extracts threshold config (`MIN_TEMPERATURE_OK`, `MAX_TEMPERATURE_OK`, `MIN_HUMIDITY_OK`, `MAX_HUMIDITY_OK`) and processed records; catches `KeyError`, `IndexError`, `ValueError` and `KeyboardInterrupt` (all with 1- or 2-second pause before re-raising/termination).
* **`DatabaseManager` (`src/utilities/database_manager.py`)** — Initializes `measurements` and `config` SQLite tables, upserts (inserts and updates) config pairs via `update_config`, inserts parsed records via `write`, and provides `read`, `read_one`, and `read_config`.
* **`LinearRegressionHandler` (`src/ml/linear_regression.py`)** — Loads measurements, preprocesses data, fits a linear regression model, saves/loads `.joblib` model artifacts (`load_model`, `save_model` with path validation, parent directory creation, and overwrite protection), and handles `ValueError` when the number of samples is below `_min_samples` or `FileExistsError` when saving over an existing file without `overwrite=True`.

### Backend (`src.server`)

Starts Uvicorn via `uvicorn.run("src.server:app", reload=True)` and loads the linear regression model (`model_handler.load_model()`) on startup.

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

---

## License

This project is licensed under the MIT license. See the `LICENSE` file in root directory for details.

---

*2026, author: mast0d0nt*