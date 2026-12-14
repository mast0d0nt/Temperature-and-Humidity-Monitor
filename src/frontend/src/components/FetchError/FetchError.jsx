import styles from "./FetchError.module.scss";

export const FetchError = ({ message }) => {
    return (
        <div className={styles.error} role="alert">
            <p className={styles.label}>[ ERROR ]</p>
            <p className={styles.message}>{message || "Failed to fetch"}</p>
            <p className={styles.hint}>check that the backend is running</p>
        </div>
    );
};