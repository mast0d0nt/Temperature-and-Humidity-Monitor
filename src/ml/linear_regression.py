from sklearn.linear_model import LinearRegression
from sklearn.model_selection import train_test_split
import numpy as np
import matplotlib.pyplot as plt
import pathlib
from datetime import datetime
import joblib


class LinearRegressionHandler:
    DEFAULT_MODEL_PATH = pathlib.Path(__file__).resolve().parent / "models" / "linear_regression.joblib"

    def __init__(self, path = DEFAULT_MODEL_PATH):
        self._path = path
        self._loaded_data = None
        self._preprocessed_data = None
        self._model = None
        self._min_samples = 50
        self._temperature_range = (0.0, 50.0)
        self._humidity_range = (20.0, 90.0)
        self._trained_range = None

    def _require(self, value, message):
        if value is None:
            raise RuntimeError(message)

    def _require_min_samples(self, actual_len):
        if actual_len < self._min_samples:
            raise ValueError(f"Amount of {self._min_samples} samples (minimal) is required (computed: {actual_len}, needed {self._min_samples - actual_len} more)! Keep in mind that ERROR records are not considered as valid (like INFO or WARNING), so there are {actual_len} valid records. Try again with more data.")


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

        if self._preprocessed_data is not None:
            self._preprocessed_data = None
            self._model = None
            self._trained_range = None


        return self._loaded_data


    def preprocess(self):
        self._require(self._loaded_data, "Data has not yet been loaded!")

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
        self._model = None
        self._trained_range = None

        return self._preprocessed_data


    def fit(self):
        self._require(self._preprocessed_data, "Data has not yet been preprocessed!")

        X_train, X_test, y_train, y_test = self._preprocessed_data

        model = LinearRegression()
        model.fit(X_train, y_train)

        print(f"Model score after training (R^2 on test set): {model.score(X_test, y_test)}")

        self._model = model
        self._trained_range = (float(X_train.min()), float(X_train.max()))

        return self._model


    def predict(self, X):
        self._require(self._model, "Model has not yet been fitted or loaded from a file!")

        X = np.array(X, dtype=float).reshape(-1, 1)
        y = self._model.predict(X)

        return y.tolist()


    def visualize(self, save_fig: bool = False, show: bool = False):
        self._require(self._model, "Model has not yet been fitted or loaded from a file!")

        plt.figure()

        if self._loaded_data is not None:
            X, y = self._loaded_data
            plt.scatter(X, y, color="green", label="Actual data")
        else:
            X_min, X_max = self._trained_range
            X = np.linspace(X_min, X_max, 100).reshape(-1, 1)
            print("Only \"Predicted data\" graph will be available, because actual data wasn't loaded from database. Instead, it was provided from a file-preloaded model.")

        y_pred_all = self.predict(X)

        plt.plot(X, y_pred_all, color="blue", label="Predicted data")
        plt.title("Linear regression (temperature vs humidity)")
        plt.xlabel("Temperature (°C)")
        plt.ylabel("Humidity (%)")
        plt.legend()
        plt.grid(True)

        if save_fig:
            graphs_dir = pathlib.Path(__file__).resolve().parent / "graphs"
            graphs_dir.mkdir(exist_ok=True)

            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            plt.savefig(graphs_dir / f"linear_regression_{timestamp}.png")

        if show:
            plt.show()
        else:
            plt.close()


    def load_model(self, path: str | pathlib.Path | None = None):
        target_path = path or self._path

        if not isinstance(target_path, (str, pathlib.Path)):
            raise TypeError("Path should be provided as string or Path object (pathlib.Path)!")
        
        if not isinstance(target_path, pathlib.Path):
            target_path = pathlib.Path(target_path)

        if not target_path.is_file():
            raise FileNotFoundError(f"Model file not found ({target_path})!")

        payload = joblib.load(target_path)

        if not (isinstance(payload, tuple) and len(payload) == 2):
            raise TypeError("Expected (model, x_range) format, got another one.")

        model, trained_range = payload

        if not isinstance(model, LinearRegression):
            raise TypeError(f"Expected LinearRegression, got {type(model).__name__}!")

        if (
            not isinstance(trained_range, tuple)
            or len(trained_range) != 2
            or not all(isinstance(v, float) for v in trained_range)
            or trained_range[0] >= trained_range[1]
        ):
            raise ValueError("Trained range must be a pair of floating-point numbers (min - lower, max - higher).")

        self._model = model
        self._trained_range = trained_range
        self._preprocessed_data = None

        return self._model

    
    def save_model(self, path: str | pathlib.Path | None = None, overwrite: bool = False):
        self._require(self._model, "Model has not yet been fitted!")
        self._require(self._preprocessed_data, "Model was loaded from a file. Saving is allowed only for models trained with this handler.")

        target_path = path or self._path

        if not isinstance(target_path, (str, pathlib.Path)):
            raise TypeError("Path should be provided as string or Path object (pathlib.Path)!")
        
        if not isinstance(target_path, pathlib.Path):
            target_path = pathlib.Path(target_path)

        if target_path.exists() and not overwrite:
            raise FileExistsError(f"Model file already exists ({target_path}). Pass \"overwrite=True\" to replace it with new one.")
        
        target_path.parent.mkdir(parents=True, exist_ok=True)
        joblib.dump((self._model, self._trained_range), target_path)

        return target_path