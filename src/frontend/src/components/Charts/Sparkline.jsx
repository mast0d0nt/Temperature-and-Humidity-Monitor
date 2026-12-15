import styles from "./Charts.module.scss";

const W = 300, H = 70;

export const Sparkline = ({ values, color, unit = "" }) => {
    if (!values?.length) return null;

    const min = Math.min(...values);
    const max = Math.max(...values);
    const pts = values.map(
        (v, i) => `${(i / (values.length - 1 || 1)) * W},${H - 4 - ((v - min) / (max - min || 1)) * (H - 8)}`
    );
    const strokeStyle = color ? { stroke: color, filter: `drop-shadow(0 0 3px ${color})` } : undefined;
    const suffix = unit ? ` ${unit}` : "";

    return (
        <>
            <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className={styles.spark}>
                <polygon points={`0,${H} ${pts.join(" ")} ${W},${H}`} className={styles.sparkArea} />
                <polyline points={pts.join(" ")} className={styles.sparkLine} style={strokeStyle} />
            </svg>
            <p className={styles.bounds}>
                min {min.toFixed(1)}{suffix} · max {max.toFixed(1)}{suffix}
            </p>
        </>
    );
};
