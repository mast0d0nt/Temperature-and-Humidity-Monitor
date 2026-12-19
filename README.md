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

## Technical Details & Architecture Notes

### Data Collection Pipeline (`src.utilities.data_collector`)

Runs `DataCollector.collect()` via `MonitorParser` along the pipeline: `SerialManager` (`src/utilities/serial_manager.py`) -> `DataParser` (`src/utilities/data_parser.py`) -> `DatabaseManager` (`src/utilities/database_manager.py`) -> `LinearRegressionHandler` (`src/ml/linear_regression.py`). Updates `config`, writes parsed measurement records, trains and saves the linear regression model once and prediction graph every 50 records, and prints 10 latest records from the database.

**CLI arguments:**

* `-p`, `--port` (`str`, **required**) — Serial port for the board (e.g., `/dev/ttyUSB0` or `COM5`).
* `-b`, `--baudrate` (`int`, default: `9600`) — Serial baudrate for the board.
* `-t`, `--timeout` (`float`, default: `3`) — Serial read timeout in seconds.
* `-d`, `--db-path` (`pathlib.Path`, default: `DatabaseManager.DEFAULT_DB_PATH`, i.e., `src/databases/measurements.sqlite3`; can be changed to any other valid one) — Path to the SQLite database file for writing records.
* `-m`, `--model-path` (`pathlib.Path`, default: `LinearRegressionHandler.DEFAULT_MODEL_PATH`, i.e., `src/ml/models/linear_regression.joblib`; can be changed to any other valid one) — Path to the `.joblib` model file for loading, prediction, visualization, and saving a trained model.

**Stages & errors handling:**

* **`SerialManager` (`src/utilities/serial_manager.py`)** — Opens the serial port (`pyserial`), reads lines up to `100` records, stops after `5` consecutive empty lines with `TimeoutError`, and catches `serial.SerialException` (port configuration/open failure), `ValueError` (out-of-range parameter), and `KeyboardInterrupt` (user stop).
* **`DataParser` (`src/utilities/data_parser.py`)** — Splits `|`-delimited `raw` lines by record level (`CONFIG`, `INFO`, `WARNING`, `ERROR`), extracts threshold config (`MIN_TEMPERATURE_OK`, `MAX_TEMPERATURE_OK`, `MIN_HUMIDITY_OK`, `MAX_HUMIDITY_OK`) and processed records; catches `KeyError`, `IndexError`, `ValueError` and `KeyboardInterrupt` (all with 1- or 2-second pause before re-raising/termination).
* **`DatabaseManager` (`src/utilities/database_manager.py`)** — Initializes `measurements` and `config` SQLite tables, upserts (inserts and updates) config pairs via `update_config`, inserts parsed records via `write`, and provides `read`, `read_one`, and `read_config`.
* **`LinearRegressionHandler` (`src/ml/linear_regression.py`)** — Loads measurements, preprocesses data, fits a linear regression model, saves/loads `.joblib` model artifacts (`load_model`, `save_model` with path validation, parent directory creation, and overwrite protection), and handles `ValueError` when the number of samples is below `_min_samples` or `FileExistsError` when saving over an existing file without `overwrite=True`.

### Backend (`src.server`)

Starts Uvicorn via `uvicorn.run("src.server:app", reload=True)` and loads the linear regression model (`model_handler.load_model()`) on startup.

---

## Step-by-Step Commands

> **Important:** Run each service from the directory indicated in its heading so Python module imports and frontend dev/proxy paths resolve properly. **You can control the data flow in one of the following ways:**
> * Connect the board before running the data collector (`Arduino UNO R3 recommended - you can assebmle the project as visualized in src/schemes/arduino_uno_r3.png, but if you want or know how to rewrite the firmware to adapt it to another board (3.3V Arduino (e.g. Pro Mini, Nano 33 IoT/BLE, Due), ESP32, STM32, Raspberry Pi Pico etc.), you can do it after your board pinout check, because wiring scheme changes.`).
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