from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
import numpy as np
import matplotlib.pyplot as plt
import pathlib
from datetime import datetime
# import joblib


class LinearRegressionHandler:
    def __init__(self):
        self._is_loaded = False
        self._is_preprocessed = False
        self._is_fitted = False
        self._model = None
        self._min_samples = 50
        self._temperature_range = (0.0, 50.0)
        self._humidity_range = (20.0, 90.0)

    def _require_load(self):
        if not self._is_loaded:
            raise RuntimeError("Data has not yet been loaded!")

    def _require_preprocess(self):
        if not self._is_preprocessed:
            raise RuntimeError("Data has not yet been preprocessed!")

    def _require_fit(self):
        if not self._is_fitted:
            raise RuntimeError("Model has not yet been fitted!")

    def _require_min_samples(self, actual_len):
        if actual_len < self._min_samples:
            raise ValueError(f"Amount of {self._min_samples} samples (minimal) is required (computed: {actual_len}, needed {self._min_samples - actual_len} more)! Try again with more data.")

    def load_data(self, measurements: list[dict]):
        X, y = [], []

        for measurement in measurements:
            measurement_temperature = measurement.get("temperature")
            measurement_humidity = measurement.get("humidity")
            
            if measurement_temperature is None or measurement_humidity is None:
                continue

            X.append([measurement_temperature])
            y.append(measurement_humidity)

        self._require_min_samples(len(X))

        self._loaded_data = (np.array(X), np.array(y))

        self._is_loaded = True
        self._is_preprocessed = False
        self._is_fitted = False
        self._model = None

        return self._loaded_data

    def preprocess(self):
        self._require_load()

        X, y = self._loaded_data
        t_min, t_max = self._temperature_range
        h_min, h_max = self._humidity_range

        X_clean, y_clean = [], []

        for i in range(len(X)):
            if (X[i, 0] < t_min or X[i, 0] > t_max) or (y[i] < h_min or y[i] > h_max):
                continue

            X_clean.append([X[i, 0]])
            y_clean.append(y[i])

        X_clean = np.array(X_clean)
        y_clean = np.array(y_clean)

        cleaned_count = len(X) - len(X_clean)
        print(f"Cleaned: {cleaned_count} measurement{'' if cleaned_count == 1 else 's'}")

        self._require_min_samples(len(X_clean))

        self._preprocessed_data = train_test_split(X_clean, y_clean, test_size=0.2, shuffle=True, random_state=42)

        self._is_preprocessed = True
        self._is_fitted = False
        self._model = None

        return self._preprocessed_data

    def fit(self):
        self._require_preprocess()

        X_train, X_test, y_train, y_test = self._preprocessed_data

        model = LinearRegression()
        model.fit(X_train, y_train)

        print(f"Model score after training (R^2 on test set): {model.score(X_test, y_test)}")

        self._model = model
        self._is_fitted = True

        return self._model

    def predict(self, X):
        self._require_fit()

        X = np.array(X, dtype=float).reshape(-1, 1)
        y = self._model.predict(X)

        return y.tolist()

    def visualize(self, save_fig: bool = False):
        self._require_fit()

        X, y = self._loaded_data
        y_pred_all = self.predict(X)

        plt.scatter(X, y, color="green", label="Actual data")
        plt.scatter(X, y_pred_all, color="blue", label="Predicted data")
        plt.title("Predicted plot from loaded data (general)")
        plt.xlabel("Temperature (°C)")
        plt.ylabel("Humidity (%)")
        plt.legend()
        plt.grid(True)
        if save_fig:
            graphs_dir = pathlib.Path(__file__).resolve().parent / "graphs"
            graphs_dir.mkdir(exist_ok=True)

            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            plt.savefig(graphs_dir / f"linear_regression_{timestamp}.png")
        plt.show()

    # def load_model(self):
    #     ...
    #     self._is_fitted = True
    #     raise NotImplementedError
    
    # def save_model(self):
    #     self._require_fit()
    #     ...
    #     raise NotImplementedError