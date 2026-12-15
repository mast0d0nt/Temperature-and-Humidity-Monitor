import sys
from unittest.mock import MagicMock, patch

from src.utilities.data_collector import DataCollector


@patch("src.utilities.data_collector.DataParser")
@patch("src.utilities.data_collector.SerialManager")
def test_collect_end_to_end_pipeline(
    mock_serial_cls, mock_parser_cls, tmp_path, capsys, monkeypatch
):
    db_path = tmp_path / "collected.sqlite3"
    monkeypatch.setattr(
        sys,
        "argv",
        [
            "data_collector.py",
            "-p",
            "COM5",
            "-b",
            "115200",
            "-t",
            "2.5",
            "-d",
            str(db_path),
        ],
    )

    raw_batch = [
        {
            "uuid": "u-1",
            "timestamp": "2026-02-01T12:00:00+00:00",
            "raw": "CONFIG|16.0|28.0|35.0|70.0",
        },
        {
            "uuid": "u-2",
            "timestamp": "2026-02-01T12:01:00+00:00",
            "raw": "INFO|23.4|52.1",
        },
    ]
    mock_serial_cls.return_value.read.return_value = raw_batch

    mock_parser_cls.return_value.parse.return_value = (
        {"MIN_TEMPERATURE_OK": 16.0, "MAX_TEMPERATURE_OK": 28.0},
        [
            {
                "uuid": "u-2",
                "timestamp": "2026-02-01T12:01:00+00:00",
                "processed": {
                    "level": "INFO",
                    "temperature": 23.4,
                    "humidity": 52.1,
                },
            }
        ],
    )

    DataCollector.collect()

    mock_serial_cls.assert_called_once_with("COM5", 115200, 2.5)
    mock_parser_cls.return_value.parse.assert_called_once_with(raw_batch)

    out = capsys.readouterr().out
    assert "u-2" in out
    assert "23.4" in out
