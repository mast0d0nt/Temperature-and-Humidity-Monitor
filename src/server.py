from fastapi import FastAPI, Query, Path
from fastapi.responses import JSONResponse
from fastapi.exceptions import HTTPException
import uvicorn
import pathlib

from src.utilities.database_manager import DatabaseManager
from src.ml.linear_regression import LinearRegressionHandler

app = FastAPI()

model_handler = LinearRegressionHandler()
model_handler.load_model()

FRONTEND_DIST = pathlib.Path(__file__).resolve().parent / "frontend" / "dist"


@app.get("/api/measurements")
def get_measurements(limit: int | None = Query(None, ge=1, le=1000)):
    with DatabaseManager() as database_manager:
        measurements = database_manager.read(limit)

    return JSONResponse(measurements)


@app.get("/api/measurements/{uuid}")
def get_measurement(uuid: str):
    with DatabaseManager() as database_manager:
        measurement = database_manager.read_one(uuid)

    if measurement is None:
        uuid_without_dashed = uuid.replace("-", "")
        if len(uuid_without_dashed) != 32:
            raise HTTPException(400, detail={
                "error": f"UUID should contain 32 characters! Requested one contains {len(uuid_without_dashed)}.",
                "status_code": 400,
                "requested_uuid": uuid,
            })

        raise HTTPException(404, detail={
            "error": "Measurement not found. Try again with existing UUID.",
            "status_code": 404,
            "requested_uuid": uuid,
        })

    return JSONResponse(measurement)


@app.get("/api/config")
def get_config():
    with DatabaseManager() as database_manager:
        config = database_manager.read_config()

    return JSONResponse(config)


@app.get("/api/predict/{x}")
def get_prediction(x: float = Path(..., ge=0, le=50)):
    y_pred = round(model_handler.predict(x)[0], 2)

    return JSONResponse({
        "provided_value": x,
        "predicted_value": y_pred,
    })


if __name__ == "__main__":
    uvicorn.run("src.server:app", reload=True)