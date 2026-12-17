from .serial_manager import SerialManager
from .data_parser import DataParser
from .database_manager import DatabaseManager
from src.ml.linear_regression import LinearRegressionHandler

import argparse
import pathlib


class DataCollector:
    def __init__(self):
        pass

    @staticmethod
    def collect():
        parser = argparse.ArgumentParser("MonitorParser", description="Parses arguments to communicate with SerialManager/DatabaseManager")
        parser.add_argument("-p", "--port", help="set port for board", type=str, required=True)
        parser.add_argument("-b", "--baudrate", default=9600, help="set baudrate for board", type=int)
        parser.add_argument("-t", "--timeout", default=3, help="set timeout for board", type=float)
        parser.add_argument("-d", "--db-path", help="set database path for writing records", default=DatabaseManager.DEFAULT_DB_PATH, type=pathlib.Path)
        parser.add_argument("-m", "--model-path", help="set model path for loading/prediction/visualization", default=LinearRegressionHandler.DEFAULT_MODEL_PATH, type=pathlib.Path)

        args = parser.parse_args()

        serial_manager = SerialManager(args.port, args.baudrate, args.timeout)
        raw_records = serial_manager.read()

        data_parser = DataParser()
        parsed_records = data_parser.parse(raw_records)

        parsed_records_config = list(parsed_records[0].items())
        parsed_records_list = parsed_records[1]

        with DatabaseManager(args.db_path) as database_manager:
            database_manager.update_config(parsed_records_config)
            database_manager.write(parsed_records_list)

            records_count = database_manager.count()
            print(f"Total records in database: {records_count}")

            milestone = records_count // 50

            if milestone > 0:
                all_records = database_manager.read()

                try:
                    model_handler = LinearRegressionHandler(args.model_path)
                    model_handler.load_data(all_records)
                    model_handler.preprocess()
                    model_handler.fit()
                    model_handler.save_model(overwrite=True)
                    model_handler.visualize(save_fig=True)
                except ValueError:
                    print(f"Number of samples (measurements) is low - it's lower than required minimum ({LinearRegressionHandler()._min_samples})!")
                    raise

            print(database_manager.read(10))


if __name__ == "__main__":
    DataCollector.collect()