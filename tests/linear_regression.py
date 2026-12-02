from src.utilities.database_manager import DatabaseManager
from src.ml.linear_regression import LinearRegressionHandler

with DatabaseManager() as database_manager:
    measurements = database_manager.read()

linear_regression_handler = LinearRegressionHandler()
data = linear_regression_handler.load_data(measurements)
preprocessed_data = linear_regression_handler.preprocess()
# X = data[0]
# y = data[1]
# print(len(X), len(y), X.shape, y.shape, sep="\n")
print(preprocessed_data)
print(
    preprocessed_data[0].shape,
    preprocessed_data[1].shape,
    preprocessed_data[2].shape,
    preprocessed_data[3].shape,
)
linear_regression_handler.fit()
y = linear_regression_handler.predict(2.5)
print(y)
linear_regression_handler.visualize(True)