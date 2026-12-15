const avg = (a) => a.reduce((s, v) => s + v, 0) / a.length;

export const formatTime = (ts) =>
    new Date(ts).toLocaleString("en-GB", {
        day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit",
    });

export const getDewPoint = (t, h) => {
    if (t == null || h == null || h <= 0) return null;
    const a = 17.62;
    const b = 243.12;
    const gamma = Math.log(h / 100) + (a * t) / (b + t);
    return (b * gamma) / (a - gamma);
};

export const getComfort = (t, h) => {
    if (t == null || h == null) return "—";
    if (t < 18) return "Cool";
    if (t > 24) return "Warm";
    if (h < 40) return "Dry";
    if (h > 60) return "Humid";
    return "Comfortable";
};

export const getStats = (records) => {
    const valid = records.filter((r) => r.temperature != null && r.humidity != null);
    if (!valid.length) return null;

    const t = valid.map((r) => r.temperature);
    const h = valid.map((r) => r.humidity);
    const mx = avg(t), my = avg(h);
    let sxy = 0, sxx = 0, syy = 0;
    valid.forEach((r) => {
        sxy += (r.temperature - mx) * (r.humidity - my);
        sxx += (r.temperature - mx) ** 2;
        syy += (r.humidity - my) ** 2;
    });
    const k = sxx ? sxy / sxx : 0;
    const count = (level) => records.filter((r) => r.level === level).length;
    const latest = valid[0];

    return {
        latest,
        tMin: Math.min(...t), tMax: Math.max(...t),
        hMin: Math.min(...h), hMax: Math.max(...h),
        counts: { INFO: count("INFO"), WARNING: count("WARNING"), ERROR: count("ERROR") },
        points: valid.map((r) => [r.temperature, r.humidity, r.level, r.timestamp]),
        temps: t.slice().reverse(),
        hums: h.slice().reverse(),
        line: { k, b: my - k * mx, r2: sxx && syy ? (sxy * sxy) / (sxx * syy) : 0 },
        validCount: valid.length,
        invalidCount: records.length - valid.length,
        validShare: Math.round((valid.length / records.length) * 100),
        dewPoint: getDewPoint(latest.temperature, latest.humidity),
        comfort: getComfort(latest.temperature, latest.humidity),
        first: records[records.length - 1].timestamp,
        last: records[0].timestamp,
        minutes: Math.round(
            (new Date(records[0].timestamp) - new Date(records[records.length - 1].timestamp)) / 60000
        ),
    };
};
