import { useEffect, useState } from "react";
import { Card } from "../../components/Card/Card";
import { Loading } from "../../components/Loading/Loading";
import { FetchError } from "../../components/FetchError/FetchError";
import styles from "./Config.module.scss";

const formatValue = (val) => {
    if (val === null || val === undefined) return "—";
    if (typeof val === "boolean") return val ? "ENABLED (true)" : "DISABLED (false)";
    if (typeof val === "object") return JSON.stringify(val, null, 2);
    return String(val);
};

export const Config = () => {
    const [config, setConfig] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showRaw, setShowRaw] = useState(false);

    useEffect(() => {
        const controller = new AbortController();
        setIsLoading(true);
        setError(null);

        const loadConfig = async () => {
            try {
                const res = await fetch("/api/config", { signal: controller.signal });
                if (!res.ok) {
                    throw new Error(
                        `Failed to load config (/api/config). Status ${res.status} (${res.statusText})`
                    );
                }
                const payload = await res.json();
                setConfig(payload);
            } catch (err) {
                if (err.name === "AbortError") return;
                setError(err.message || "Unexpected error while loading config.");
            } finally {
                setIsLoading(false);
            }
        };

        loadConfig();
        return () => controller.abort();
    }, []);

    if (isLoading) return <Loading />;
    if (error) return <FetchError message={error} />;

    const isPlainObject =
        config !== null && typeof config === "object" && !Array.isArray(config);
    const entries = isPlainObject ? Object.entries(config) : [];

    return (
        <>
            <div className={styles.topBar}>
                <h1 className={styles.heading}>Config</h1>
                <button
                    type="button"
                    className={styles.toggleBtn}
                    onClick={() => setShowRaw((prev) => !prev)}
                >
                    {showRaw ? "Structured view" : "Raw JSON"}
                </button>
            </div>

            <div className={styles.grid}>
                {showRaw || !isPlainObject ? (
                    <Card title="System configuration (JSON)" span={12}>
                        <pre className={styles.pre}>
                            {JSON.stringify(config, null, 2)}
                        </pre>
                    </Card>
                ) : entries.length === 0 ? (
                    <Card title="System configuration" span={12}>
                        <p className={styles.sub}>Configuration object is empty.</p>
                    </Card>
                ) : (
                    <>
                        <Card title="Parameters overview" span={12} compact>
                            <p className={styles.sub}>
                                Endpoint: <code>/api/config</code> · Total keys:{" "}
                                <span>{entries.length}</span>
                            </p>
                        </Card>

                        <Card title="Active settings" span={12}>
                            <dl className={styles.list}>
                                {entries.map(([key, value]) => {
                                    const isNested = typeof value === "object" && value !== null;
                                    return (
                                        <div className={styles.row} key={key}>
                                            <dt className={styles.key}>{key}</dt>
                                            <dd
                                                className={`${styles.val} ${isNested ? styles.valBlock : ""
                                                    }`}
                                            >
                                                {isNested ? (
                                                    <pre className={styles.inlinePre}>
                                                        {formatValue(value)}
                                                    </pre>
                                                ) : (
                                                    formatValue(value)
                                                )}
                                            </dd>
                                        </div>
                                    );
                                })}
                            </dl>
                        </Card>
                    </>
                )}
            </div>
        </>
    );
};
