import { Link, useLocation } from "react-router";
import styles from "./NotFound.module.scss";

export const NotFound = () => {
    const { pathname } = useLocation();

    return (
        <section className={styles.notFound}>
            <p className={styles.code} data-text="404">404</p>
            <p className={styles.title}>The requested resource not found</p>
            <p className={styles.path}>{pathname}</p>
            <Link className={styles.link} to="/">cd /home</Link>
        </section>
    );
};