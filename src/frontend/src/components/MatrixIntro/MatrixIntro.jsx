import { useEffect, useRef, useState } from "react";
import styles from "./MatrixIntro.module.scss";

const CHARS = "01アイウエオカキクケコサシスセソ<>/{}$#=*";
const FONT_SIZE = 16;

let hasPlayedIntro = false;

export const MatrixIntro = ({ duration = 3000, fadeDuration = 900 }) => {
    const canvasRef = useRef(null);
    const [fading, setFading] = useState(false);
    const [done, setDone] = useState(() => {
        if (typeof window === "undefined") return true;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
        if (hasPlayedIntro) return true;
        hasPlayedIntro = true;
        return false;
    });

    useEffect(() => {
        if (done) return;

        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        let cols = 0;
        let drops = [];
        let rafId = 0;
        let lastTime = 0;

        const resize = () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
            cols = Math.ceil(canvas.width / FONT_SIZE);
            drops = Array.from({ length: cols }, () => Math.random() * -30);
        };

        resize();
        window.addEventListener("resize", resize);

        const draw = () => {
            ctx.fillStyle = "rgba(1, 10, 4, 0.16)";
            ctx.fillRect(0, 0, canvas.width, canvas.height);

            ctx.font = `${FONT_SIZE}px "Fira Code", "JetBrains Mono", monospace`;
            for (let i = 0; i < cols; i++) {
                const y = drops[i] * FONT_SIZE;
                const char = CHARS[(Math.random() * CHARS.length) | 0];
                ctx.fillStyle = Math.random() < 0.08 ? "#d4ff3a" : "#b6ff00";
                ctx.fillText(char, i * FONT_SIZE, y);

                if (y > canvas.height && Math.random() > 0.96) {
                    drops[i] = 0;
                }
                drops[i] += 0.75 + (i % 4) * 0.2;
            }
        };

        const loop = (now) => {
            if (!document.hidden && now - lastTime > 45) {
                draw();
                lastTime = now;
            }
            rafId = requestAnimationFrame(loop);
        };

        rafId = requestAnimationFrame(loop);

        const fadeTimer = window.setTimeout(() => {
            setFading(true);
        }, duration);

        const hideTimer = window.setTimeout(() => {
            setDone(true);
        }, duration + fadeDuration);

        return () => {
            cancelAnimationFrame(rafId);
            window.removeEventListener("resize", resize);
            clearTimeout(fadeTimer);
            clearTimeout(hideTimer);
        };
    }, [done, duration, fadeDuration]);

    if (done) return null;

    return (
        <canvas
            ref={canvasRef}
            aria-hidden="true"
            className={`${styles.rain} ${fading ? styles.fadeOut : ""}`}
            style={{ "--fade-ms": `${fadeDuration}ms` }}
        />
    );
};
