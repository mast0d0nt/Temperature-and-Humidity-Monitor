import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { useApi } from "../../hooks/useApi";
import { Loading } from "../../components/Loading/Loading";
import { FetchError } from "../../components/FetchError/FetchError";
import { Card } from "../../components/Card/Card";
import { MeasurementsTable } from "../../components/MeasurementsTable/MeasurementsTable";
import styles from "./Measurements.module.scss";

export const Measurements = () => {
    const navigate = useNavigate();
    const { data, isLoading, error } = useApi("/api/measurements?limit=1000");
    const [uuidQuery, setUuidQuery] = useState("");
    const [formError, setFormError] = useState("");

    const filteredRows = useMemo(() => {
        const q = uuidQuery.trim().toLowerCase();
        if (!q) return data;
        return data.filter((r) => String(r.uuid ?? "").toLowerCase().includes(q));
    }, [data, uuidQuery]);

    const handleFindOne = (e) => {
        e.preventDefault();
        const clean = uuidQuery.trim();
        if (!clean) {
            setFormError("Enter a UUID to open a single measurement.");
            return;
        }
        setFormError("");
        navigate(`/measurements/${encodeURIComponent(clean)}`);
    };

    if (isLoading) return <Loading />;
    if (error) return <FetchError message={error} />;

    return (
        <>
            <h1 className={styles.heading}>Measurements</h1>
            <div className={styles.grid}>
                <Card title="Find measurement by UUID" span={12}>
                    <form className={styles.searchForm} onSubmit={handleFindOne}>
                        <input
                            type="text"
                            className={styles.input}
                            placeholder="Paste UUID or type part to filter table..."
                            value={uuidQuery}
                            onChange={(e) => {
                                setUuidQuery(e.target.value);
                                if (formError) setFormError("");
                            }}
                            aria-label="Measurement UUID"
                        />
                        <button type="submit" className={styles.btn}>
                            Open measurement
                        </button>
                        {uuidQuery && (
                            <button
                                type="button"
                                className={styles.btnGhost}
                                onClick={() => {
                                    setUuidQuery("");
                                    setFormError("");
                                }}
                            >
                                Clear
                            </button>
                        )}
                    </form>
                    {formError ? (
                        <p className={styles.errorText}>{formError}</p>
                    ) : (
                        <p className={styles.sub}>
                            Showing {filteredRows.length} of {data.length} loaded records · click any UUID in the table for details
                        </p>
                    )}
                </Card>

                <Card title="All measurements" span={12}>
                    {filteredRows.length ? (
                        <MeasurementsTable rows={filteredRows} />
                    ) : (
                        <p className={styles.sub}>No measurements match &ldquo;{uuidQuery.trim()}&rdquo;.</p>
                    )}
                </Card>
            </div>
        </>
    );
};
