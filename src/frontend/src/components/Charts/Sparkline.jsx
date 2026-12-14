import styles from "./Charts.module.scss";

const W = 300, H = 70;

export const Sparkline = ({ values }) => {
    const min = Math.min(...values), max = Math.max(...values);
    const pts = values.map(
        (v, i) => `${(i / (values.length - 1 || 1)) * W},${H - 4 - ((v - min) / (max - min || 1)) * (H - 8)}`
    );

    return (
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={styles.spark}>
            <polygon points={`0,${H} ${pts.join(" ")} ${W},${H}`} className={styles.sparkArea} />
            <polyline points={pts.join(" ")} className={styles.sparkLine} />
        </svg>
    );
};