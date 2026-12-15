import { useEffect, useId, useRef, useState } from "react";
import { formatTime } from "../../utils/stats";
import styles from "./Charts.module.scss";

const M = { top: 22, right: 14, bottom: 32, left: 38 };

const niceTicks = (min, max, n = 5) => {
    const raw = (max - min) / n || 1;
    const pow = 10 ** Math.floor(Math.log10(raw));
    const step = [1, 2, 5, 10].map((m) => m * pow).find((s) => s >= raw);
    const values = [];
    for (let v = Math.ceil(min / step) * step; v <= max + 1e-9; v += step) {
        values.push(+v.toFixed(10));
    }
    return { values, digits: step < 1 ? 1 : 0 };
};

export const ScatterChart = ({ points, line, marker }) => {
    const ref = useRef(null);
    const clipId = useId().replace(/:/g, "");
    const [width, setWidth] = useState(0);
    const [hovered, setHovered] = useState(null);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        const observer = new ResizeObserver(([entry]) =>
            setWidth(Math.round(entry.contentRect.width))
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const height = Math.round(Math.min(320, Math.max(200, width * 0.4)));
    const xs = points.map((p) => p[0]);
    const ys = points.map((p) => p[1]);
    const padX = (Math.max(...xs) - Math.min(...xs)) * 0.08 || 0.5;
    const padY = (Math.max(...ys) - Math.min(...ys)) * 0.12 || 1;
    const x0 = Math.min(...xs) - padX, x1 = Math.max(...xs) + padX;
    const y0 = Math.min(...ys) - padY, y1 = Math.max(...ys) + padY;

    const plotW = width - M.left - M.right;
    const plotH = height - M.top - M.bottom;
    const X = (v) => M.left + ((v - x0) / (x1 - x0)) * plotW;
    const Y = (v) => M.top + plotH - ((v - y0) / (y1 - y0)) * plotH;
    const xt = niceTicks(x0, x1, width < 420 ? 4 : 7);
    const yt = niceTicks(y0, y1, 5);

    return (
        <div ref={ref} className={styles.chart}>
            {width > 0 && (
                <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
                    <defs>
                        <clipPath id={clipId}>
                            <rect x={M.left} y={M.top} width={plotW} height={plotH} />
                        </clipPath>
                    </defs>

                    {yt.values.map((v) => (
                        <g key={`y${v}`}>
                            <line x1={M.left} x2={width - M.right} y1={Y(v)} y2={Y(v)} className={styles.gl} />
                            <text x={M.left - 6} y={Y(v) + 4} textAnchor="end" className={styles.tx}>
                                {v.toFixed(yt.digits)}
                            </text>
                        </g>
                    ))}
                    {xt.values.map((v) => (
                        <g key={`x${v}`}>
                            <line x1={X(v)} x2={X(v)} y1={M.top} y2={height - M.bottom} className={styles.gl} />
                            <text x={X(v)} y={height - M.bottom + 16} textAnchor="middle" className={styles.tx}>
                                {v.toFixed(xt.digits)}
                            </text>
                        </g>
                    ))}

                    <text x={M.left} y={12} className={styles.tx}>humidity, %</text>
                    <text x={width - M.right} y={height - 4} textAnchor="end" className={styles.tx}>
                        temperature, °C
                    </text>

                    <line
                        x1={X(x0)} y1={Y(line.b + line.k * x0)}
                        x2={X(x1)} y2={Y(line.b + line.k * x1)}
                        strokeDasharray="6 4"
                        clipPath={`url(#${clipId})`}
                        className={styles.line}
                    />

                    {points.map(([t, h, level, ts], i) => {
                        const cx = X(t);
                        const cy = Y(h);
                        const isActive = hovered?.index === i;

                        return (
                            <circle
                                key={i}
                                cx={cx}
                                cy={cy}
                                r={isActive ? "5" : "3.6"}
                                className={`${level === "WARNING" ? styles.dotWarn : styles.dot} ${isActive ? styles.dotActive : ""}`}
                                onMouseEnter={() => setHovered({ index: i, t, h, ts, x: cx, y: cy })}
                                onMouseLeave={() => setHovered(null)}
                            />
                        );
                    })}

                    {marker && (
                        <circle cx={X(marker[0])} cy={Y(marker[1])} r="7" className={styles.marker} />
                    )}
                </svg>
            )}

            {hovered && (
                <div
                    className={styles.tip}
                    style={{
                        left: `${Math.min(Math.max(hovered.x + 6, 72), Math.max(72, width - 72))}px`,
                        top: `${Math.max(hovered.y - 4, 44)}px`,
                    }}
                >
                    {hovered.ts && <div className={styles.tipTime}>{formatTime(hovered.ts)}</div>}
                    <div>
                        {hovered.t.toFixed(1)} °C · {hovered.h.toFixed(0)} %
                    </div>
                </div>
            )}

            <div className={styles.legend}>
                <span className={styles.keyInfo}>INFO</span>
                <span className={styles.keyWarn}>WARNING</span>
                {marker && <span className={styles.keyNow}>latest</span>}
                <span className={styles.keyLine}>regression</span>
            </div>
        </div>
    );
};
