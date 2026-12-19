import pathlib
import sqlite3

class DatabaseManager:
    DEFAULT_DB_PATH = pathlib.Path(__file__).resolve().parent.parent / "databases" / "measurements.sqlite3"

    def __init__(self, path = DEFAULT_DB_PATH):
        self._path: pathlib.Path = path
        self._connection = sqlite3.connect(self._path)
        self._connection.row_factory = sqlite3.Row

        self.initialize()

    def initialize(self):
        self._connection.execute("""
            CREATE TABLE IF NOT EXISTS measurements (
                uuid TEXT PRIMARY KEY NOT NULL,
                timestamp DATETIME NOT NULL,
                level VARCHAR(16),
                temperature REAL,
                humidity REAL,
                out_of_range_count INTEGER,
                out_of_range_message VARCHAR(64),
                error_message VARCHAR(64)
            )
        """)
        
        self._connection.execute("""
            CREATE TABLE IF NOT EXISTS config (
                key TEXT PRIMARY KEY,
                value REAL NOT NULL
            )
        """)

    def read_config(self):
        cursor = self._connection.cursor()
        cursor.execute("""
            SELECT * FROM config
        """)

        config_raw = cursor.fetchall()
        config = {row["key"]: row["value"] for row in config_raw}

        return config
    
    def update_config(self, config: list[tuple]):
        with self._connection:
            self._connection.executemany("""
                INSERT OR REPLACE INTO config (key, value)
                VALUES (?, ?)
            """, config)

    def count(self):
        cursor = self._connection.cursor()
        cursor.execute("""
            SELECT COUNT(*) FROM measurements
        """)
        rows_count_raw = cursor.fetchone()
        rows_count = int(rows_count_raw[0]) if rows_count_raw else 0

        return rows_count

    def read(self, limit: int | None = None):
        cursor = self._connection.cursor()
        if limit is None:
            cursor.execute("""
                SELECT * FROM measurements
                ORDER BY timestamp DESC
            """)
        else:
            cursor.execute("""
                SELECT * FROM measurements
                ORDER BY timestamp DESC
                LIMIT ?
            """, (limit,))

        measurements_raw = cursor.fetchall()
        measurements = list(dict(m) for m in measurements_raw)

        return measurements

    def read_one(self, uuid: str):
        cursor = self._connection.cursor()
        cursor.execute("""
            SELECT * FROM measurements
            WHERE uuid = ?
        """, (uuid,))

        measurement_raw = cursor.fetchone()
        measurement = dict(measurement_raw) if measurement_raw else None

        return measurement
        

    def write(self, records: list[dict]):
        rows = []

        for record in records:
            uuid = record["uuid"]
            timestamp = record["timestamp"]

            processed = record.get("processed")
            level = processed.get("level")
            temperature = processed.get("temperature")
            humidity = processed.get("humidity")
            out_of_range_count = processed.get("out_of_range_count")
            out_of_range_message = processed.get("out_of_range_message")
            error_message = processed.get("error_message")

            row = (uuid, timestamp, level, temperature, humidity, out_of_range_count, out_of_range_message, error_message)

            rows.append(row)

        with self._connection:
            self._connection.executemany("""
                INSERT INTO measurements (uuid, timestamp, level, temperature, humidity, out_of_range_count, out_of_range_message, error_message)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, rows)

    def clear(self):
        with self._connection as connection_measurements:
            connection_measurements.execute("""
                DELETE FROM measurements;
            """)

        with self._connection as connection_config:
            connection_config.execute("""
                DELETE FROM config;
            """)

    def close(self):
        self._connection.close()

    def __enter__(self):
        return self

    def __exit__(self, exc_type, exc_value, traceback):
        self.close()