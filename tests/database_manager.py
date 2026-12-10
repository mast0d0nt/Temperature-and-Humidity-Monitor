from src.utilities.database_manager import DatabaseManager

with DatabaseManager() as db:
    all_ = db.read()
    limited = db.read(10)
    one = db.read_one("ca3ca4d7-72d9-4f96-9f93-81cc3aef6ffb")
    config = db.read_config()
    print(all_, limited, len(limited), one, config, sep=f"\n{"-" * 150}\n")