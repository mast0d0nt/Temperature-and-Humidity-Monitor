import { useEffect, useState } from "react";
import { Link, useParams } from "react-router";
import { Card } from "../../components/Card/Card";
import { Led } from "../../components/Led/Led";
import { Loading } from "../../components/Loading/Loading";
import { formatTime, getComfort, getDewPoint } from "../../utils/stats";
import styles from "./Measurement.module.scss";

const CORE_KEYS = new Set(["uuid", "timestamp", "level", "temperature", "humidity"]);

const parseApiError = async (res, fallbackUuid) => {
    const payload = await res.json().catch(() => null);
    const detail = payload?.detail;

    if (detail && typeof detail === "object") {
        return {
            status: detail.status_code ?? res.status,
            message: detail.error || payload?.message || `HTTP ${res.status}`,
            requestedUuid: detail.requested_uuid ?? fallbackUuid,
        };
    }

    return {
        status: res.status,
        message:
            typeof detail === "string"
                ? detail
                : payload?.message || `Failed to load measurement (HTTP ${res.status}).`,
        requestedUuid: fallbackUuid,
    };
};

export const Measurement = () => {
    const { uuid } = useParams();
    const [item, setItem] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [errorInfo, setErrorInfo] = useState(null);

    useEffect(() => {
        if (!uuid) {
            setItem(null);
            setIsLoading(false);
            setErrorInfo({
                status: 400,
                message: "UUID parameter is missing in the URL.",
                requestedUuid: "",
            });
            return;
        }

        const controller = new AbortController();
        setIsLoading(true);
        setErrorInfo(null);
        setItem(null);

        const loadMeasurement = async () => {
            try {
                const res = await fetch(`/api/measurements/${encodeURIComponent(uuid)}`, {
                    signal: controller.signal,
                });

                if (!res.ok) {
                    const parsedError = await parseApiError(res, uuid);
                    setErrorInfo(parsedError);
                    setIsLoading(false);
                    return;
                }

                const data = await res.json();
                setItem(data);
                setIsLoading(false);
            } catch (err) {
                if (err.name === "AbortError") return;
                setErrorInfo({
                    status: 500,
                    message: err.message || "Network error while loading measurement.",
                    requestedUuid: uuid,
                });
                setIsLoading(false);
            }
        };

        loadMeasurement();

        return () => controller.abort();
    }, [uuid]);

    if (isLoading) return <Loading />;

    if (errorInfo) {
        const isBadUuid = errorInfo.status === 400;
        const isNotFound = errorInfo.status === 404;
        const isInternalServerError = errorInfo.status === 500;
        const isBadGateway = errorInfo.status === 502;

        const cardTitle = isBadUuid
            ? "Invalid UUID format"
            : isNotFound
                ? "Measurement not found"
                : "Request error";

        const helperHint = isBadUuid
            ? "UUID must contain 32 characters without hyphens."
            : isNotFound
                ? "UUID format is valid (32 chars), but no measurement with this ID exists in the database."
                : null;

        return (
            <>
                <div className={styles.topBar}>
                    <h1 className={styles.heading}>Measurement</h1>
                    <Link to="/measurements" className={styles.backLink}>
                        cd /measurements
                    </Link>
                </div>

                <div className={`${styles.grid} ${isBadUuid ? styles.centered400 : ""} ${isNotFound ? styles.centered404 : ""} ${isInternalServerError ? styles.centered500 : ""} ${isBadGateway ? styles.centered502 : ""}`}>
                    <Card title={cardTitle} span={12}>
                        <div className={styles.errorCard}>
                            <p className={styles.errorStatus}>
                                STATUS {errorInfo.status}
                            </p>
                            <p className={styles.errorMessage}>
                                {errorInfo.message}
                            </p>
                            {helperHint && (
                                <p className={styles.sub}>
                                    {helperHint}
                                </p>
                            )}
                            {errorInfo.requestedUuid && (
                                <p className={styles.errorTarget}>
                                    Requested UUID: <code>{errorInfo.requestedUuid}</code>
                                </p>
                            )}
                            <div className={styles.actions}>
                                <Link to="/measurements" className={styles.btnPrimary}>
                                    Back to measurements
                                </Link>
                                <Link to="/" className={styles.btnGhost}>
                                    Home
                                </Link>
                            </div>
                        </div>
                    </Card>
                </div>
            </>
        );
    }

    const hasTempAndHum = item?.temperature != null && item?.humidity != null;
    const dewPoint = hasTempAndHum ? getDewPoint(item.temperature, item.humidity) : null;
    const comfort = hasTempAndHum ? getComfort(item.temperature, item.humidity) : null;
    const extraFields = Object.entries(item ?? {}).filter(([key]) => !CORE_KEYS.has(key));

    return (
        <>
            <div className={styles.topBar}>
                <h1 className={styles.heading}>Measurement</h1>
                <Link to="/measurements" className={styles.backLink}>
                    cd /measurements
                </Link>
            </div>

            <div className={styles.grid}>
                <Card title="Temperature" span={4} compact>
                    <p className={styles.metric}>
                        {item.temperature ?? "—"}
                        {item.temperature != null && <span className={styles.unit}>°C</span>}
                    </p>
                    <p className={styles.sub}>{formatTime(item.timestamp)}</p>
                </Card>

                <Card title="Humidity" span={4} compact>
                    <p className={styles.metric}>
                        {item.humidity ?? "—"}
                        {item.humidity != null && <span className={styles.unit}>%</span>}
                    </p>
                    <p className={styles.sub}>
                        Dew point: {dewPoint != null ? `${dewPoint.toFixed(1)} °C` : "—"}
                    </p>
                </Card>

                <Card title="Status & Comfort" span={4} compact>
                    <p className={styles.statusRow}>
                        <Led level={item.level} />
                        <span className={styles.levelText}>{item.level ?? "UNKNOWN"}</span>
                    </p>
                    <p className={styles.sub}>
                        Comfort: {comfort?.label ?? comfort ?? "—"}
                    </p>
                </Card>

                <Card title="Record details" span={12}>
                    <dl className={styles.details}>
                        <div className={styles.detailRow}>
                            <dt>UUID</dt>
                            <dd className={styles.mono}>{item.uuid}</dd>
                        </div>
                        <div className={styles.detailRow}>
                            <dt>Timestamp</dt>
                            <dd>{item.timestamp ?? "—"}</dd>
                        </div>
                        {extraFields.map(([key, value]) => (
                            <div className={styles.detailRow} key={key}>
                                <dt>{key}</dt>
                                <dd>
                                    {typeof value === "object" && value !== null
                                        ? JSON.stringify(value)
                                        : String(value ?? "—")}
                                </dd>
                            </div>
                        ))}
                    </dl>
                </Card>
            </div>
        </>
    );
};
