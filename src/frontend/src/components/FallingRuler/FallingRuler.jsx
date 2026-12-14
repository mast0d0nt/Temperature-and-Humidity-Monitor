import styles from "./FallingRuler.module.scss";

export const FallingRuler = () => (
    <div className={styles.box} aria-hidden="true">
        <i className={styles.ruler} />
    </div>
);