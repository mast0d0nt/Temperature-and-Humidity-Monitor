import styles from "./Led.module.scss";

const tone = { INFO: "ok", WARNING: "warn", ERROR: "err" };

export const Led = ({ level }) => {
    return <i className={`${styles.led} ${styles[tone[level]]}`} />;
};