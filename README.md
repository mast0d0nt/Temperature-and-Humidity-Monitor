# Temperature and Humidity Monitor (Climate Monitor)

Climate monitoring web application featuring a **FastAPI** backend and a **React + Vite + SCSS** frontend styled with a hacker theme.

---

## Project Structure

```text
├── _security/ # Release archive and public key for signature verification
├── firmware/
│   └── monitor/
│       └── monitor.ino # Arduino UNO R3 firmware sketch
├── schemes/
│   └── arduino_uno_r3.png # Arduino UNO R3 wiring scheme
├── src/
│   ├── databases/
│   │   └── measurements.sqlite3 # Default SQLite database
│   ├── frontend/ # React + Vite + SCSS client (Home, Measurements, Measurement, Config, Predict, NotFound) and its own README.md
│   ├── ml/
│   │   ├── graphs/ # Generated prediction plots
│   │   ├── models/ # Trained .joblib model
│   │   └── linear_regression.py # LinearRegressionHandler: data loading, preprocessing, training, evaluation, prediction, visualization, and .joblib persistence
│   ├── utilities/ # Hardware data collection and persistence pipeline
│   │   ├── data_collector.py # DataCollector: CLI utility (python -m src.utilities.data_collector)
│   │   ├── data_parser.py # DataParser: parses |-delimited CONFIG, INFO, WARNING, and ERROR records
│   │   ├── database_manager.py # DatabaseManager: Initializes SQLite database, updates config, and reads/writes measurements
│   │   └── serial_manager.py # SerialManager: reads raw lines from the board over pyserial
│   └── server.py # FastAPI backend entrypoint and API routes (/api/measurements, /api/measurements/{uuid}, /api/config, /api/predict/{x})
├── tests/ # pytest test suite for SerialManager, DataParser, DatabaseManager, DataCollector, and LinearRegressionHandler
├── .gitignore # Git ignore rules
├── LICENSE # Project license
├── README.md # Main project documentation
└── requirements.txt # Python dependencies
```

---

## Requirements

* **Python 3.10+** (the code uses `X | Y` type hints).
* **Node.js 20.19+ or 22.12+** with npm (required by Vite).
* An Arduino-compatible board is **optional**: a ready database and a model are included.

---

Open http://localhost:5173. In development Vite proxies `/api` to `http://localhost:8000`, so the backend must be started first. Interactive API docs are available at http://127.0.0.1:8000/docs.

> **Note:** the API and the frontend currently run as two separate dev servers.

---

## Technical Details & Architecture Notes

### Data Collection Pipeline (`src.utilities.data_collector`)

Runs `DataCollector.collect()` via `MonitorParser` along the pipeline: `SerialManager` (`src/utilities/serial_manager.py`) -> `DataParser` (`src/utilities/data_parser.py`) -> `DatabaseManager` (`src/utilities/database_manager.py`) -> `LinearRegressionHandler` (`src/ml/linear_regression.py`). Updates `config`, writes parsed measurement records, trains and saves the linear regression model once and prediction graph every 50 records, and prints 5 latest records from the database (if there are less than 5 records, the available amount is printed).

**CLI arguments:**

* `-p`, `--port` (`str`, **required**) — Serial port for the board (e.g., `/dev/ttyUSB0` or `COM5`).
* `-b`, `--baudrate` (`int`, default: `9600`) — Serial baudrate for the board.
* `-t`, `--timeout` (`float`, default: `3`) — Serial read timeout in seconds.
* `-d`, `--db-path` (`pathlib.Path`, default: `DatabaseManager.DEFAULT_DB_PATH`, i.e., `src/databases/measurements.sqlite3`; can be changed to any other valid one) — Path to the SQLite database file for writing records.
* `-m`, `--model-path` (`pathlib.Path`, default: `LinearRegressionHandler.DEFAULT_MODEL_PATH`, i.e., `src/ml/models/linear_regression.joblib`; can be changed to any other valid one) — Path to the `.joblib` model file for loading, prediction, visualization, and saving a trained model.

**Stages & errors handling:**

* **`SerialManager` (`src/utilities/serial_manager.py`)** — Opens the serial port (`pyserial`), reads lines up to `100` records, stops after `5` consecutive empty lines with `TimeoutError`, and catches `serial.SerialException` (port configuration/open failure), `ValueError` (out-of-range parameter), and `KeyboardInterrupt` (user stop).
* **`DataParser` (`src/utilities/data_parser.py`)** — Splits `|`-delimited `raw` lines by record level (`CONFIG`, `INFO`, `WARNING`, `ERROR`), extracts threshold config (`MIN_TEMPERATURE_OK`, `MAX_TEMPERATURE_OK`, `MIN_HUMIDITY_OK`, `MAX_HUMIDITY_OK`) and processed records; catches `KeyError`, `IndexError`, `ValueError` and `KeyboardInterrupt` (all with 1- or 2-second pause before re-raising/termination).
* **`DatabaseManager` (`src/utilities/database_manager.py`)** — Initializes `measurements` and `config` SQLite tables, upserts (inserts and updates) config pairs via `update_config`, inserts parsed records via `write`, and provides `read`, `read_one`, `read_config`, `clear`, and `count`.
* **`LinearRegressionHandler` (`src/ml/linear_regression.py`)** — Loads measurements, preprocesses data, fits a linear regression model, saves/loads `.joblib` model artifacts (`load_model`, `save_model` with path validation, parent directory creation, and overwrite protection), and handles `ValueError` when the number of samples is below `_min_samples` or `FileExistsError` when saving over an existing file without `overwrite=True`.

### Backend (`src.server`)

Starts Uvicorn via `uvicorn.run("src.server:app", reload=True)` and loads the linear regression model (`model_handler.load_model()`) when the module is imported. If the `.joblib` file is missing, the server fails to start with `FileNotFoundError`.

---

## Step-by-Step Commands

> **Important:** Run each service from the directory indicated in its heading so Python module imports and frontend dev/proxy paths resolve properly. **You can control the data flow in one of the following ways:**
> * Connect the board before running the data collector (`Arduino UNO R3` target hardware - wire it according to `schemes/arduino_uno_r3.png`. For a 3-pin DHT11 module with a built-in pull-up resistor, omit the external resistor shown on the scheme).
> * If you don't want to connect a board or don't have one, you can use predefined data: `src/databases/measurements.sqlite3` database and `src/ml/models/linear_regression.joblib` model.

### 1. Dependenices installation:
```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Data Collection (from the project root directory)

```bash
python -m src.utilities.data_collector -p <PORT> [-b 9600] [-t 3] [-d <DB_PATH>] [-m <MODEL_PATH>]
```

### 3. Backend (from the project root directory)

```bash
python -m src.server
```

### 4. Frontend (from `src/frontend`)

```bash
cd src/frontend
npm ci
npm run dev
```

---

## Tests (from the project root directory)

```bash
pip install pytest   # skip if it is already in requirements.txt
python -m pytest
```

---

## API Endpoints

### `GET /api/measurements`

* **Query parameters:** `limit` (`int | None`, `1` to `1000`, optional).
* **Behavior:** Returns measurement records from the database via `DatabaseManager.read(limit)`.
* **Errors:** Query parameter validation errors (`422` when `limit` is outside `1..1000` or invalid) and database/server errors.
* **Response example:**
```json
[
  {
    "uuid": "81a1b5c0-07b9-54d2-405b-fb737c44a2f0",
    "timestamp": "2026-12-14T20:20:37.123456+00:00",
    "level": "INFO",
    "temperature": 21.6,
    "humidity": 53.0,
    "out_of_range_count": 0,
    "out_of_range_message": null,
    "error_message": null
  },
  {
    "uuid": "c4f89a12-3b61-5e9a-9d2c-71a0e3b54f11",
    "timestamp": "2026-12-14T20:21:07.123456+00:00",
    "level": "WARNING",
    "temperature": 36.5,
    "humidity": 46.0,
    "out_of_range_count": 1,
    "out_of_range_message": "TEMPERATURE_ABOVE",
    "error_message": null
  },
  {
    "uuid": "7b19e03a-5d24-58b1-9a6f-3c84e1d27f90",
    "timestamp": "2026-12-14T21:19:19.123456+00:00",
    "level": "WARNING",
    "temperature": 32.7,
    "humidity": 25.0,
    "out_of_range_count": 1,
    "out_of_range_message": "HUMIDITY_BELOW",
    "error_message": null
  },
  {
    "uuid": "e92b4d70-8a15-51c4-8f3e-19d6c2a85b04",
    "timestamp": "2026-12-14T22:21:37.123456+00:00",
    "level": "WARNING",
    "temperature": 16.2,
    "humidity": 76.0,
    "out_of_range_count": 2,
    "out_of_range_message": "BOTH_PARAMETERS_ARE_OUT_OF_RANGE",
    "error_message": null
  },
  {
    "uuid": "4a254d64-8337-54e4-4e34-87d582a25a90",
    "timestamp": "2026-12-15T10:56:10.123456+00:00",
    "level": "ERROR",
    "temperature": null,
    "humidity": null,
    "out_of_range_count": null,
    "out_of_range_message": null,
    "error_message": "DHT_READ_FAILED"
}
]
```

### `GET /api/measurements/{uuid}`

* **Path parameters:** `uuid` (`str`).
* **Behavior:** Returns a single measurement record by `uuid` via `DatabaseManager.read_one(uuid)`.
* **Errors:**
  * **`400` (Bad Request)** — Returned when no record is found and `uuid.replace("-", "")` does **not** contain exactly `32` characters. Includes `detail` with `error`, `status_code: 400`, and `requested_uuid`.
  * **`404` (Not Found)** — Returned when `uuid.replace("-", "")` has `32` characters, but no matching record exists in the database. Includes `detail` with `error`, `status_code: 404`, and `requested_uuid`.
* **Response example:**
```json
{
  "uuid": "81a1b5c0-07b9-54d2-405b-fb737c44a2f0",
  "timestamp": "2026-12-14T20:20:37.123456+00:00",
  "level": "INFO",
  "temperature": 21.6,
  "humidity": 48.0,
  "out_of_range_count": 0,
  "out_of_range_message": null,
  "error_message": null
}
```

### `GET /api/config`

* **Behavior:** Returns system configuration via `DatabaseManager.read_config()`.
* **Errors:** Database read failures or server/network errors.
* **Response example:**
```json
{
  "MIN_TEMPERATURE_OK": 18,
  "MAX_TEMPERATURE_OK": 35,
  "MIN_HUMIDITY_OK": 45,
  "MAX_HUMIDITY_OK": 75
}
```

### `GET /api/predict/{x}`

* **Path parameters:** `x` (`float`, constrained with `ge=0, le=50`).
* **Behavior:** Runs `model_handler.predict(x)` and returns both requested and predicted values.
* **Errors:** `422` when `x` is not a number or is outside `0..50` (e.g. `/api/predict/abc`, `/api/predict/100`).
* **Response example:**
```json
{
  "provided_value": 30.0,
  "predicted_value": 45.6
}
```

---

## Security

There is a `_security` folder in the project structure. It contains an archive with a nested archive and an `.asc` file - digital signature. **To verify archive originality**, you can download archive **from `_security` folder**, extract a nested archive (`.7z`) and an `.asc` signature from it into a directory **selected by you** and run the following command in Bash/WSL console - first parameter is a digital signature (`.asc` file), second one is an archive (`.7z` file):
```bash
gpg --verify temperature_and_humidity_monitor_archive.7z.asc temperature_and_humidity_monitor_archive.7z
```

---

## License

This project is licensed under the MIT license. See the `LICENSE` file in root directory for details.

---

*2026, author: mast0d0nt*