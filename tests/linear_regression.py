# import pathlib
# import tempfile

# from src.utilities.database_manager import DatabaseManager
# from src.ml.linear_regression import LinearRegressionHandler


# with DatabaseManager() as database_manager:
#     measurements = database_manager.read()

# path = pathlib.Path(tempfile.gettempdir()) / "test_model.joblib"

# trained = LinearRegressionHandler()
# trained.load_data(measurements)
# trained.preprocess()
# trained.fit()
# trained.save_model(path)
# y_trained = trained.predict(20.2)
# print("trained:", y_trained)

# loaded = LinearRegressionHandler()
# loaded.load_model(path)
# y_loaded = loaded.predict(20.2)
# print("loaded:", y_loaded)
# assert y_trained == y_loaded
# loaded.visualize()

# loaded.load_data(measurements)
# assert loaded.predict(20.2) == y_trained
# loaded.visualize()

# try:
#     loaded.save_model(path)
# except RuntimeError as e:
#     print("OK:", e)
# else:
#     raise AssertionError("Loaded model was saved again!")


from src.utilities.database_manager import DatabaseManager
from src.ml.linear_regression import LinearRegressionHandler

with DatabaseManager() as database_manager:
    ms = database_manager.read()
    model_handler = LinearRegressionHandler()
    X, y = model_handler.load_data(ms)
    X_train, X_test, y_train, y_test = model_handler.preprocess()
    model = model_handler.fit()
    model_handler.save_model(overwrite=True)

    model_loaded = model_handler.load_model()
    print(model_loaded.score(X_test, y_test) == model.score(X_test, y_test))