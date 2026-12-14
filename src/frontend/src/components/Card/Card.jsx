import { Link } from "react-router";
import styles from "./Card.module.scss";

export const Card = ({ title, span = 4, compact, variant, link, children }) => {
    const cls = [styles.card, variant && styles[variant], compact && styles.compact]
        .filter(Boolean)
        .join(" ");

    return (
        <section className={cls} style={{ "--span": span }}>
            {title && <h2 className={styles.title}>{title}</h2>}
            <div className={styles.body}>{children}</div>
            {link && <Link className={styles.link} to={link.to}>{link.label}</Link>}
        </section>
    );
};