"use client";

import { useEffect, useRef, useState } from "react";
import styles from "./BhauStarAstronautLadder.module.css";

const TOTAL_FRAMES = 8;
const PX_PER_FRAME = 42;

export default function BhauStarAstronautLadder() {
    const trackRef = useRef<HTMLDivElement>(null);
    const spriteRef = useRef<HTMLDivElement>(null);
    const [isNear, setIsNear] = useState(false);

    useEffect(() => {
        const el = trackRef.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            setIsNear(true);
            return;
        }

        const io = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setIsNear(true);
                    io.disconnect();
                }
            },
            { rootMargin: "320px 0px 320px 0px", threshold: 0 }
        );

        io.observe(el);
        return () => io.disconnect();
    }, []);

    // Same 8-frame scroll-synced rear-view climbing animation as FoodShowcaseSections
    useEffect(() => {
        if (!isNear || typeof window === "undefined") return;

        const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
        let rafId = 0;

        const syncClimbFrame = () => {
            rafId = 0;
            const track = trackRef.current;
            const sprite = spriteRef.current;
            if (!track || !sprite) return;

            if (mql.matches) {
                sprite.style.backgroundPositionX = "0%";
                return;
            }

            const rect = track.getBoundingClientRect();
            const vh = window.innerHeight || 800;
            const anchorY = vh * 0.34;
            const scrolled = Math.max(0, anchorY - rect.top);
            const clamped = Math.min(scrolled, Math.max(0, rect.height - 220));
            const frameIdx = Math.floor(clamped / PX_PER_FRAME) % TOTAL_FRAMES;
            const posPct = (frameIdx / (TOTAL_FRAMES - 1)) * 100;
            sprite.style.backgroundPositionX = `${posPct.toFixed(4)}%`;
        };

        const onScroll = () => {
            if (!rafId) {
                rafId = window.requestAnimationFrame(syncClimbFrame);
            }
        };

        syncClimbFrame();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });
        mql.addEventListener?.("change", syncClimbFrame);

        return () => {
            if (rafId) window.cancelAnimationFrame(rafId);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
            mql.removeEventListener?.("change", syncClimbFrame);
        };
    }, [isNear]);

    return (
        <div ref={trackRef} className={styles.ladderColumn} aria-hidden="true">
            {/* Continuous cosmic golden vertical ladder rails & repeating rungs */}
            <div className={styles.ladderRails}>
                <span className={styles.railLeft} />
                <span className={styles.railRight} />
                <div className={styles.rungsRepeat} />
            </div>

            {/* Sticky rear-view climber stepping hand-over-hand down the ladder on scroll */}
            <div className={styles.climberSticky}>
                <div
                    ref={spriteRef}
                    className={styles.climberSprite}
                    style={
                        isNear
                            ? { backgroundImage: 'url("/bhau/bhau-astronaut-ladder-sprite.webp")' }
                            : undefined
                    }
                />
            </div>
        </div>
    );
}
