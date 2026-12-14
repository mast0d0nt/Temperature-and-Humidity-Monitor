import { NavLink, Outlet } from "react-router";
import styles from "./Layout.module.scss";

const links = [
    { to: "/", label: "Home", end: true },
    { to: "/measurements", label: "Measurements" },
    { to: "/config", label: "Config" },
    { to: "/predict", label: "Predict" },
];

export const Layout = () => {
    return (
        <>
            <header className={styles.header}>
                <NavLink to="/" className={styles.brand}>
                    <i className={styles.led} />
                    climate_monitor
                </NavLink>

                <nav className={styles.nav}>
                    {links.map(({ to, label, end }) => (
                        <NavLink
                            key={to}
                            to={to}
                            end={end}
                            className={({ isActive }) =>
                                isActive ? `${styles.link} ${styles.active}` : styles.link
                            }
                        >
                            {label}
                        </NavLink>
                    ))}
                </nav>
            </header>
            <main><Outlet /></main>
        </>
    );
};