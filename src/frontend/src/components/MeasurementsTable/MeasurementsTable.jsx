import { Link } from "react-router";
import { Led } from "../Led/Led";
import { formatTime } from "../../utils/stats";
import styles from "./MeasurementsTable.module.scss";

export const MeasurementsTable = ({ rows }) => (
    <div className={styles.wrap}>
        <table className={styles.table}>
            <thead>
                <tr>
                    <th>Time</th>
                    <th>Level</th>
                    <th>°C</th>
                    <th>%</th>
                    <th>uuid</th>
                </tr>
            </thead>
            <tbody>
                {rows.map((r) => (
                    <tr key={r.uuid}>
                        <td>{formatTime(r.timestamp)}</td>
                        <td><span className={styles.level}><Led level={r.level} />{r.level}</span></td>
                        <td>{r.temperature ?? "—"}</td>
                        <td>{r.humidity ?? "—"}</td>
                        <td><Link to={`/measurements/${r.uuid}`}>{r.uuid.slice(0, 8)}…</Link></td>
                    </tr>
                ))}
            </tbody>
        </table>
    </div>
);