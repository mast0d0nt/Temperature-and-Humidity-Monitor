from .serial_manager import SerialManager
from .data_parser import DataParser
from .database_manager import DatabaseManager
from src.ml.linear_regression import LinearRegressionHandler

import argparse
import pathlib
import contextlib
import io


class DataCollector:
    MILESTONE = 50

    def __init__(self):
        pass

    @staticmethod
    def _train(records, model_path, quiet = False):
        model_handler = LinearRegressionHandler(model_path)
        with (contextlib.redirect_stdout(io.StringIO()) if quiet else contextlib.nullcontext()):
            model_handler.load_data(records)
            model_handler.preprocess()
            model_handler.fit()

        return model_handler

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
            count_before = database_manager.count()
            
            database_manager.update_config(parsed_records_config)
            database_manager.write(parsed_records_list)

            count_after = database_manager.count()
            print(f"Total records in database: {count_after}")

            if count_after >= DataCollector.MILESTONE:
                records = sorted(database_manager.read(), key=lambda record: record.get("timestamp"))

                first = count_before // DataCollector.MILESTONE + 1
                last = count_after // DataCollector.MILESTONE
                for milestone in range(first, last + 1):
                    size = milestone * DataCollector.MILESTONE
                    try:
                        DataCollector._train(records[:size], args.model_path, quiet=True).visualize(
                            save_fig=True, show=False
                        )
                    except ValueError as error:
                        print(f"Graph for {size} records skipped: {error}")

                try:
                    DataCollector._train(records, args.model_path).save_model(overwrite=True)
                except ValueError as error:
                    print(f"Model was not saved: {error}")
                    raise

            n_latest_records = 10
            print(f"{n_latest_records} latest records:")
            print(database_manager.read(n_latest_records))


if __name__ == "__main__":
    DataCollector.collect()