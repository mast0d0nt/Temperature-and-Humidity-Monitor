import pytest

from src.utilities.database_manager import DatabaseManager


def test_initialize_and_config_crud(tmp_path):
    db_path = tmp_path / "test_climate.sqlite3"

    with DatabaseManager(db_path) as db:
        assert db.read_config() == {}

        db.update_config(
            [
                ("MIN_TEMPERATURE_OK", 18.0),
                ("MAX_TEMPERATURE_OK", 26.0),
            ]
        )
        assert db.read_config() == {
            "MIN_TEMPERATURE_OK": 18.0,
            "MAX_TEMPERATURE_OK": 26.0,
        }

        db.update_config([("MAX_TEMPERATURE_OK", 28.5)])
        assert db.read_config()["MAX_TEMPERATURE_OK"] == 28.5

    assert db_path.is_file()


def test_write_read_and_read_one_with_limit(tmp_path):
    db_path = tmp_path / "measurements.sqlite3"
    sample_records = [
        {
            "uuid": "uuid-1",
            "timestamp": "2026-01-01T10:00:00+00:00",
            "processed": {
                "level": "INFO",
                "temperature": 21.0,
                "humidity": 50.0,
            },
        },
        {
            "uuid": "uuid-2",
            "timestamp": "2026-01-01T10:05:00+00:00",
            "processed": {
                "level": "WARNING",
                "temperature": 34.0,
                "humidity": 82.0,
                "out_of_range_count": 2,
                "out_of_range_message": "Both parameters are out of range",
            },
        },
        {
            "uuid": "uuid-3",
            "timestamp": "2026-01-01T10:10:00+00:00",
            "processed": {
                "level": "ERROR",
                "error_message": "DHT checksum error",
            },
        },
    ]

    with DatabaseManager(db_path) as db:
        db.write(sample_records)

        all_rows = db.read()
        assert len(all_rows) == 3
        assert [r["uuid"] for r in all_rows] == ["uuid-3", "uuid-2", "uuid-1"]

        limited_rows = db.read(limit=2)
        assert [r["uuid"] for r in limited_rows] == ["uuid-3", "uuid-2"]

        one = db.read_one("uuid-2")
        assert one is not None
        assert one["level"] == "WARNING"
        assert one["out_of_range_count"] == 2
        assert one["out_of_range_message"] == "Both parameters are out of range"

        assert db.read_one("non-existent-uuid") is None
