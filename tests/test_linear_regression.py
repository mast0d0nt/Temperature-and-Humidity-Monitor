from unittest.mock import patch
import joblib
import numpy as np
import pytest
from sklearn.linear_model import LinearRegression

from src.ml.linear_regression import LinearRegressionHandler


def _make_measurements(n: int = 80, include_outliers: bool = False):
    data = []
    for i in range(n):
        temp = 10.0 + (i % 30)
        hum = 80.0 - 0.8 * temp
        data.append({"temperature": temp, "humidity": hum})

    data.append({"temperature": None, "humidity": 50.0})
    data.append({"temperature": 22.0, "humidity": None})

    if include_outliers:
        data.append({"temperature": 75.0, "humidity": 50.0})
        data.append({"temperature": 20.0, "humidity": 120.0})

    return data


def test_full_train_predict_save_and_load(tmp_path):
    handler = LinearRegressionHandler()
    measurements = _make_measurements(n=80, include_outliers=True)

    X, y = handler.load_data(measurements)
    assert X.shape == (82, 1)
    assert y.shape == (82,)

    X_train, X_test, y_train, y_test = handler.preprocess()
    assert len(X_train) + len(X_test) == 80

    model = handler.fit()
    assert isinstance(model, LinearRegression)

    preds = handler.predict([15.0, 25.0])
    assert len(preds) == 2
    assert preds[0] > preds[1]

    model_path = tmp_path / "sub" / "lr_model.joblib"
    saved_path = handler.save_model(model_path)
    assert saved_path == model_path
    assert model_path.is_file()

    with pytest.raises(FileExistsError):
        handler.save_model(model_path, overwrite=False)

    handler.save_model(model_path, overwrite=True)

    fresh = LinearRegressionHandler()
    fresh.load_model(model_path)
    assert fresh.predict(20.0) == pytest.approx(handler.predict(20.0))

    with pytest.raises(RuntimeError, match="loaded from a file"):
        fresh.save_model(tmp_path / "another.joblib")


def test_uninitialized_stage_errors():
    handler = LinearRegressionHandler()

    with pytest.raises(RuntimeError, match="Data has not yet been loaded"):
        handler.preprocess()

    with pytest.raises(RuntimeError, match="Data has not yet been preprocessed"):
        handler.fit()

    with pytest.raises(RuntimeError, match="Model has not yet been fitted"):
        handler.predict([20.0])

    with pytest.raises(RuntimeError, match="Model has not yet been fitted"):
        handler.save_model()


def test_min_samples_validation():
    handler = LinearRegressionHandler()
    few_records = [
        {
            "temperature": float(i),
            "humidity": 50.0,
        }
        for i in range(49)
    ]

    with pytest.raises(ValueError, match="50 samples"):
        handler.load_data(few_records)


def test_load_model_validation_errors(tmp_path):
    handler = LinearRegressionHandler()

    with pytest.raises(FileNotFoundError):
        handler.load_model(tmp_path / "missing.joblib")

    with pytest.raises(TypeError):
        handler.load_model(12345)

    bad_payload_path = tmp_path / "bad_payload.joblib"
    joblib.dump(("not_a_model", (0.0, 10.0)), bad_payload_path)
    with pytest.raises(TypeError, match="Expected LinearRegression"):
        handler.load_model(bad_payload_path)

    bad_range_path = tmp_path / "bad_range.joblib"
    joblib.dump((LinearRegression(), (30.0, 10.0)), bad_range_path)
    with pytest.raises(ValueError, match="Trained range"):
        handler.load_model(bad_range_path)


@patch("src.ml.linear_regression.plt.show")
@patch("src.ml.linear_regression.plt.savefig")
def test_visualize_saves_figure_when_requested(
    mock_savefig, mock_show, tmp_path, monkeypatch
):
    monkeypatch.setattr(
        "src.ml.linear_regression.__file__", str(tmp_path / "linear_regression.py")
    )

    handler = LinearRegressionHandler()
    handler.load_data(_make_measurements(n=60))
    handler.preprocess()
    handler.fit()

    handler.visualize(save_fig=True)

    mock_savefig.assert_called_once()
    mock_show.assert_called_once()
    saved_file = mock_savefig.call_args[0][0]
    assert saved_file.parent == tmp_path / "graphs"
    assert saved_file.name.startswith("linear_regression_")
