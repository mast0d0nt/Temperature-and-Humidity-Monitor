import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";
import { Card } from "../../components/Card/Card";
import { Loading } from "../../components/Loading/Loading";
import styles from "./Predict.module.scss";

const MIN_X = 0;
const MAX_X = 50;
const PRESETS = [0, 10, 20, 25, 35, 50];

const parsePredictError = async (res, fallbackX) => {
    const payload = await res.json().catch(() => null);
    const detail = payload?.detail;

    if (Array.isArray(detail) && detail.length > 0) {
        const first = detail[0];
        return first?.msg || `Invalid input value (${fallbackX}). Expected range ${MIN_X}..${MAX_X}.`;
    }

    if (detail && typeof detail === "object") {
        return detail.error || `Request failed with status ${res.status}.`;
    }

    if (typeof detail === "string") {
        return detail;
    }

    return payload?.message || `Failed to fetch prediction (HTTP ${res.status}).`;
};

export const Predict = () => {
    const { x: paramX } = useParams();

    const initialInput = paramX !== undefined ? String(paramX) : "20";
    const [inputValue, setInputValue] = useState(initialInput);
    const [result, setResult] = useState(null);
    const [formError, setFormError] = useState("");
    const [apiError, setApiError] = useState("");
    const [isLoading, setIsLoading] = useState(false);

    const runPrediction = useCallback(async (rawVal, signal) => {
        const trimmed = String(rawVal ?? "").trim();
        if (trimmed === "") {
            setFormError(`Enter a number between ${MIN_X} and ${MAX_X}.`);
            setApiError("");
            setResult(null);
            return;
        }

        const num = Number(trimmed);
        if (!Number.isFinite(num)) {
            setFormError("Input must be a valid number.");
            setApiError("");
            setResult(null);
            return;
        }

        if (num < MIN_X || num > MAX_X) {
            setFormError(`Value must be within [${MIN_X} .. ${MAX_X}].`);
            setApiError("");
            setResult(null);
            return;
        }

        setFormError("");
        setApiError("");
        setIsLoading(true);

        try {
            const res = await fetch(`/api/predict/${encodeURIComponent(num)}`, { signal });
            if (!res.ok) {
                const msg = await parsePredictError(res, num);
                setApiError(msg);
                setResult(null);
                setIsLoading(false);
                return;
            }

            const data = await res.json();
            setResult(data);
            setIsLoading(false);
        } catch (err) {
            if (err.name === "AbortError") return;
            setApiError(err.message || "Network error while requesting prediction.");
            setResult(null);
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();
        const startVal = paramX !== undefined ? paramX : "20";
        setInputValue(String(startVal));
        runPrediction(startVal, controller.signal);

        return () => controller.abort();
    }, [paramX, runPrediction]);

    const handleSubmit = (e) => {
        e.preventDefault();
        runPrediction(inputValue);
    };

    const handlePresetClick = (preset) => {
        const nextStr = String(preset);
        setInputValue(nextStr);
        runPrediction(preset);
    };

    const sliderValue = Number.isFinite(Number(inputValue))
        ? Math.min(MAX_X, Math.max(MIN_X, Number(inputValue)))
        : MIN_X;

    return (
        <>
            <h1 className={styles.heading}>Predict</h1>

            <div className={styles.grid}>
                <Card title="Model input (X)" span={6} compact>
                    <form className={styles.form} onSubmit={handleSubmit}>
                        <div className={styles.fieldRow}>
                            <label htmlFor="predict-x-input" className={styles.label}>
                                Input X ({MIN_X}–{MAX_X})
                            </label>
                            <input
                                id="predict-x-input"
                                type="number"
                                step="any"
                                min={MIN_X}
                                max={MAX_X}
                                className={styles.input}
                                value={inputValue}
                                onChange={(e) => {
                                    setInputValue(e.target.value);
                                    if (formError) setFormError("");
                                }}
                                placeholder="e.g. 20"
                            />
                        </div>

                        <input
                            type="range"
                            min={MIN_X}
                            max={MAX_X}
                            step="0.5"
                            className={styles.slider}
                            value={sliderValue}
                            onChange={(e) => {
                                setInputValue(e.target.value);
                                if (formError) setFormError("");
                            }}
                            aria-label="Input X slider"
                        />

                        <div className={styles.presets}>
                            {PRESETS.map((p) => (
                                <button
                                    key={p}
                                    type="button"
                                    className={`${styles.presetBtn} ${Number(inputValue) === p ? styles.presetActive : ""
                                        }`}
                                    onClick={() => handlePresetClick(p)}
                                >
                                    {p}
                                </button>
                            ))}
                        </div>

                        <div className={styles.actions}>
                            <button
                                type="submit"
                                className={styles.submitBtn}
                                disabled={isLoading}
                            >
                                {isLoading ? "Running..." : "Run prediction"}
                            </button>
                        </div>

                        {formError && <p className={styles.errorText}>{formError}</p>}
                    </form>
                </Card>

                <Card title="Prediction output" span={6} compact>
                    {isLoading ? (
                        <Loading />
                    ) : apiError ? (
                        <div className={styles.errorBox}>
                            <p className={styles.errorTitle}>Prediction error</p>
                            <p className={styles.errorText}>{apiError}</p>
                        </div>
                    ) : result ? (
                        <div className={styles.resultBox}>
                            <p className={styles.metric}>
                                {result.predicted_value ?? "—"}
                            </p>
                            <p className={styles.sub}>
                                Provided X: <span>{result.provided_value}</span> · Endpoint:{" "}
                                <code>/api/predict/{result.provided_value}</code>
                            </p>
                        </div>
                    ) : (
                        <p className={styles.sub}>
                            Enter a value between {MIN_X} and {MAX_X} to get a prediction.
                        </p>
                    )}
                </Card>
            </div>
        </>
    );
};
