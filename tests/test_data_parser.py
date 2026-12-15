from unittest.mock import patch
import pytest

from src.utilities.data_parser import DataParser


def test_parse_all_record_levels_and_config():
    records = [
        {
            "uuid": "1",
            "timestamp": "2026-01-01T00:00:00Z",
            "raw": "CONFIG|15.0|30.0|30.0|75.0",
        },
        {
            "uuid": "2",
            "timestamp": "2026-01-01T00:01:00Z",
            "raw": "INFO|22.5|55.0",
        },
        {
            "uuid": "3",
            "timestamp": "2026-01-01T00:02:00Z",
            "raw": "WARNING|35.0|85.0|2|",
        },
        {
            "uuid": "4",
            "timestamp": "2026-01-01T00:03:00Z",
            "raw": "WARNING|33.0|50.0|1|Temperature too high",
        },
        {
            "uuid": "5",
            "timestamp": "2026-01-01T00:04:00Z",
            "raw": "ERROR|Sensor read failed",
        },
    ]

    config, processed = DataParser.parse(records)

    assert config == {
        "MIN_TEMPERATURE_OK": 15.0,
        "MAX_TEMPERATURE_OK": 30.0,
        "MIN_HUMIDITY_OK": 30.0,
        "MAX_HUMIDITY_OK": 75.0,
    }
    assert len(processed) == 4
    assert all("raw" not in r for r in processed)

    assert processed[0]["processed"] == {
        "level": "INFO",
        "temperature": 22.5,
        "humidity": 55.0,
    }
    assert processed[1]["processed"] == {
        "level": "WARNING",
        "temperature": 35.0,
        "humidity": 85.0,
        "out_of_range_count": 2,
        "out_of_range_message": "Both parameters are out of range",
    }
    assert processed[2]["processed"] == {
        "level": "WARNING",
        "temperature": 33.0,
        "humidity": 50.0,
        "out_of_range_count": 1,
        "out_of_range_message": "Temperature too high",
    }
    assert processed[3]["processed"] == {
        "level": "ERROR",
        "error_message": "Sensor read failed",
    }


@patch("src.utilities.data_parser.time.sleep")
def test_parse_raises_value_error_on_non_numeric_field(mock_sleep):
    records = [
        {
            "uuid": "1",
            "timestamp": "2026-01-01T00:00:00Z",
            "raw": "INFO|not_a_number|50.0",
        }
    ]

    with pytest.raises(ValueError):
        DataParser.parse(records)

    mock_sleep.assert_called_once_with(2)


@patch("src.utilities.data_parser.time.sleep")
def test_parse_raises_index_error_on_malformed_line(mock_sleep):
    records = [{"uuid": "1", "timestamp": "2026-01-01T00:00:00Z", "raw": "INFO|22.0"}]

    with pytest.raises(IndexError):
        DataParser.parse(records)

    mock_sleep.assert_called_once_with(2)


@patch("src.utilities.data_parser.time.sleep")
def test_parse_raises_key_error_when_raw_missing(mock_sleep):
    records = [
        {
            "uuid": "1",
            "timestamp": "2026-01-01T00:00:00Z",
        }
    ]

    with pytest.raises(KeyError):
        DataParser.parse(records)

    mock_sleep.assert_called_once_with(2)
