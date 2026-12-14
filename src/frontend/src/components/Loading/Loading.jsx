import styles from "./Loading.module.scss";

export const Loading = () => {
    return (
        <div className={styles.loading} role="status" aria-live="polite">
            <p className={styles.text}>Loading...<span className={styles.cursor} /></p>
            <div className={styles.bar}><i className={styles.fill} /></div>
        </div>
    );
};