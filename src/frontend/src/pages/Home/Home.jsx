import { useMemo } from "react";
import { useApi } from "../../hooks/useApi";
import { Loading } from "../../components/Loading/Loading";
import { FetchError } from "../../components/FetchError/FetchError";
import { Card } from "../../components/Card/Card";
import { Led } from "../../components/Led/Led";
import { ScatterChart } from "../../components/Charts/ScatterChart";
import { Sparkline } from "../../components/Charts/Sparkline";
import { FallingRuler } from "../../components/FallingRuler/FallingRuler";
import { MeasurementsTable } from "../../components/MeasurementsTable/MeasurementsTable";
import { getStats, formatTime } from "../../utils/stats";
import styles from "./Home.module.scss";

const LEVELS = ["INFO", "WARNING", "ERROR"];
const DEMO_TEMPERATURE = 21;

export const Home = () => {
    const { data, isLoading, error } = useApi("/api/measurements?limit=1000");
    const stats = useMemo(() => (data.length ? getStats(data) : null), [data]);

    if (isLoading) return <Loading />;
    if (error) return <FetchError message={error} />;
    if (!stats) return <FetchError message="No data yet: run the collector first." />;

    const { latest, counts, line } = stats;
    const demo = line.b + line.k * DEMO_TEMPERATURE;

    return (
        <>
            <h1 className={styles.heading}>Overview</h1>
            <div className={styles.grid}>
                <Card title="Temperature now" span={3} compact>
                    <p className={styles.value}>{latest.temperature.toFixed(1)}<small>°C</small></p>
                    <p className={styles.sub}>{formatTime(latest.timestamp)}</p>
                </Card>
                <Card title="Humidity now" span={3} compact>
                    <p className={styles.value}>{latest.humidity.toFixed(0)}<small>%</small></p>
                    <p className={styles.sub}>{formatTime(latest.timestamp)}</p>
                </Card>
                <Card title="Temperature min / max" span={3} compact>
                    <p className={styles.value}>{stats.tMin.toFixed(1)} / {stats.tMax.toFixed(1)}</p>
                    <p className={styles.sub}>°C, whole dataset</p>
                </Card>
                <Card title="Humidity min / max" span={3} compact>
                    <p className={styles.value}>{stats.hMin} / {stats.hMax}</p>
                    <p className={styles.sub}>%, whole dataset</p>
                </Card>

                <Card title="Humidity vs temperature" span={8}>
                    <ScatterChart points={stats.points} line={line} marker={[latest.temperature, latest.humidity]} />
                    <p className={styles.sub}>
                        Linear regression: R² = {line.r2.toFixed(2)}, slope {line.k.toFixed(2)} %/°C
                    </p>
                </Card>
                <Card title="Message levels" span={4} variant={counts.WARNING ? "warn" : undefined}>
                    <ul className={styles.levels}>
                        {LEVELS.map((lvl) => (
                            <li key={lvl} className={`${styles.level} ${styles[lvl.toLowerCase()]}`}>
                                <Led level={lvl} />
                                <span className={styles.levelName}>{lvl}</span>
                                <span className={styles.track}>
                                    <span className={styles.fill} style={{ width: `${(counts[lvl] / data.length) * 100}%` }} />
                                </span>
                                <span className={styles.count}>{counts[lvl]}</span>
                            </li>
                        ))}
                    </ul>
                    <p className={styles.sub}>
                        Warnings: {counts.WARNING}, sensor errors: {counts.ERROR}
                    </p>
                </Card>

                <Card title="Latest 10 measurements" span={8} link={{ to: "/measurements", label: "See all" }}>
                    <MeasurementsTable rows={data.slice(0, 10)} />
                </Card>
                <Card title="Prediction demo" span={4} link={{ to: `/predict/${DEMO_TEMPERATURE}`, label: "Make a prediction" }}>
                    <p className={styles.value}>{demo.toFixed(1)}<small>%</small></p>
                    <p className={styles.sub}>
                        Estimated humidity at {DEMO_TEMPERATURE} °C, taken from the regression of the loaded data.
                    </p>
                </Card>

                <Card title="Data quality" span={4}>
                    <div className={styles.quality}>
                        <div className={styles.ring} style={{ "--p": stats.validShare }}>
                            <b>{stats.validShare}%</b>
                        </div>
                        <div className={styles.sub}>
                            <div>{stats.validCount} valid readings</div>
                            <div>{stats.invalidCount} failed reads</div>
                        </div>
                    </div>
                </Card>
                <Card title="Dew point" span={4}>
                    <p className={styles.value}>
                        {stats.dewPoint != null ? stats.dewPoint.toFixed(1) : "—"}<small>°C</small>
                    </p>
                    <p className={styles.sub}>from the last valid reading</p>
                </Card>
                <Card title="Comfort" span={4}>
                    <p className={styles.value}>{stats.comfort}</p>
                    <p className={styles.sub}>
                        {latest.temperature.toFixed(1)} °C · {latest.humidity.toFixed(1)} %
                    </p>
                </Card>

                <Card title="Sensor" span={4} link={{ to: "/config", label: "Config" }}>
                    <dl className={styles.dl}>
                        <dt>Model</dt><dd>DHT11</dd>
                        <dt>Board</dt><dd>UNO R3 CH340</dd>
                        <dt>Baud rate</dt><dd>9600</dd>
                        <dt>Range</dt><dd>0–50 °C ±2</dd>
                        <dt>Humidity</dt><dd>20–90 % ±5</dd>
                    </dl>
                    <div className={styles.part}>
                        <svg viewBox="0 0 160 40" className={styles.resistor} aria-hidden="true">
                            <line x1="0" y1="20" x2="160" y2="20" stroke="#9aa" strokeWidth="3" />
                            <rect x="28" y="6" width="104" height="28" rx="12" fill="#d8b98a" />
                            <rect x="50" y="6" width="9" height="28" fill="#7a4a1e" />
                            <rect x="68" y="6" width="9" height="28" fill="#111" />
                            <rect x="86" y="6" width="9" height="28" fill="#e8892b" />
                            <rect x="112" y="6" width="9" height="28" fill="#c9a227" />
                        </svg>
                        <p className={styles.sub}>DATA line pull-up resistor, 10 kΩ</p>
                    </div>
                </Card>
                <Card title="Sampling interval" span={4}>
                    <FallingRuler />
                    <p className={styles.sub}>The sensor is polled every 2 s: each reading drops a new ruler.</p>
                </Card>
                <Card title="Data coverage" span={4}>
                    <dl className={styles.dl}>
                        <dt>Records</dt><dd>{data.length}</dd>
                        <dt>Valid</dt><dd>{stats.validShare} %</dd>
                        <dt>First</dt><dd>{formatTime(stats.first)}</dd>
                        <dt>Last</dt><dd>{formatTime(stats.last)}</dd>
                        <dt>Duration</dt><dd>{stats.minutes} min</dd>
                    </dl>
                </Card>

                <Card title="Temperature timeline" span={6}>
                    <Sparkline values={stats.temps} color="#ffe600" unit="°C" />
                    <p className={styles.sub}>{stats.temps.length} valid points</p>
                </Card>
                <Card title="Humidity timeline" span={6}>
                    <Sparkline values={stats.hums} color="#00ffc8" unit="%" />
                    <p className={styles.sub}>{stats.hums.length} valid points</p>
                </Card>
            </div>
        </>
    );
};
