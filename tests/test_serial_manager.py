from unittest.mock import MagicMock, patch
import pytest
import serial

from src.utilities.serial_manager import SerialManager


def _make_mock_serial(lines: list[bytes]):
    """Helper returning a context-managed serial mock that yields bytes lines."""
    iterator = iter(lines)

    def readline_side_effect():
        try:
            return next(iterator)
        except StopIteration:
            return b""

    serial_instance = MagicMock()
    serial_instance.readline.side_effect = readline_side_effect
    serial_instance.__enter__.return_value = serial_instance
    serial_instance.__exit__.return_value = False
    return serial_instance


@patch("src.utilities.serial_manager.time.sleep")
@patch("src.utilities.serial_manager.serial.Serial")
def test_read_valid_lines_until_empty_timeout(mock_serial_cls, mock_sleep):
    mock_serial = _make_mock_serial(
        [
            b"INFO|22.5|55.0\r\n",
            b"  WARNING|31.0|80.0|1|High temp  \n",
            b"",
            b"\r\n",
            b"",
            b"",
            b"",
        ]
    )
    mock_serial_cls.return_value = mock_serial

    manager = SerialManager(port="COM5", baudrate=115200, timeout=1.5)

    with pytest.raises(TimeoutError, match="not responding"):
        manager.read()

    mock_serial_cls.assert_called_once_with(
        port="COM5", baudrate=115200, timeout=1.5
    )
    mock_sleep.assert_called_once_with(2)


@patch("src.utilities.serial_manager.time.sleep")
@patch("src.utilities.serial_manager.serial.Serial")
def test_read_resets_empty_counter_on_valid_line_and_stops_at_max_lines(
    mock_serial_cls, mock_sleep
):
    stream = [b"\n", b"\r\n", b""] + [
        f"INFO|20.0|{50 + (i % 10)}\n".encode() for i in range(105)
    ]
    mock_serial_cls.return_value = _make_mock_serial(stream)

    manager = SerialManager(port="COM3")
    records = manager.read()

    assert len(records) == 100
    assert records[0]["raw"] == "INFO|20.0|50"
    assert records[-1]["raw"] == "INFO|20.0|59"
    for rec in records:
        assert "uuid" in rec and len(rec["uuid"]) > 0
        assert "timestamp" in rec
        assert "raw" in rec


@patch("src.utilities.serial_manager.time.sleep")
@patch("src.utilities.serial_manager.serial.Serial")
def test_read_handles_invalid_utf8_bytes_gracefully(mock_serial_cls, mock_sleep):
    stream = [b"\xff\xfeINFO|21.2|48.5\n"] + [b""] * 5
    mock_serial_cls.return_value = _make_mock_serial(stream)

    manager = SerialManager(port="/dev/ttyACM0")
    with pytest.raises(TimeoutError):
        manager.read()


@patch("src.utilities.serial_manager.time.sleep")
@patch(
    "src.utilities.serial_manager.serial.Serial",
    side_effect=serial.SerialException("Port busy"),
)
def test_read_reraises_serial_exception(mock_serial_cls, mock_sleep):
    manager = SerialManager(port="/dev/ttyUSB9")

    with pytest.raises(serial.SerialException):
        manager.read()

    mock_sleep.assert_called_once_with(2)


@patch("src.utilities.serial_manager.time.sleep")
@patch(
    "src.utilities.serial_manager.serial.Serial",
    side_effect=ValueError("baudrate out of range"),
)
def test_read_reraises_value_error(mock_serial_cls, mock_sleep):
    manager = SerialManager(port="COM5", baudrate=-1)

    with pytest.raises(ValueError):
        manager.read()

    mock_sleep.assert_called_once_with(2)


@patch("src.utilities.serial_manager.time.sleep")
@patch("src.utilities.serial_manager.serial.Serial")
def test_read_catches_keyboard_interrupt_and_returns_collected(
    mock_serial_cls, mock_sleep
):
    serial_instance = MagicMock()
    serial_instance.readline.side_effect = [b"INFO|19.5|45.0\n", KeyboardInterrupt()]
    serial_instance.__enter__.return_value = serial_instance
    serial_instance.__exit__.return_value = False
    mock_serial_cls.return_value = serial_instance

    manager = SerialManager(port="COM5")
    records = manager.read()

    assert len(records) == 1
    assert records[0]["raw"] == "INFO|19.5|45.0"
    mock_sleep.assert_any_call(1)
