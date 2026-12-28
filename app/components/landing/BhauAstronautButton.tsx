"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { trackEvent } from "@/lib/analytics";
import styles from "./BhauAstronautButton.module.css";

export default function BhauAstronautButton() {
    const anchorRef = useRef<HTMLDivElement>(null);
    const [isNear, setIsNear] = useState(false);

    useEffect(() => {
        const el = anchorRef.current;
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

    return (
        <div ref={anchorRef} className={styles.anchor}>
            {isNear && (
                <div className={styles.astronautWrap} aria-hidden="true">
                    <span className={styles.seatShadow} />
                    <img
                        src="/bhau/bhau-astronaut-sit-left.webp"
                        alt=""
                        width={540}
                        height={720}
                        loading="lazy"
                        decoding="async"
                        draggable={false}
                        className={styles.astronautImg}
                    />
                </div>
            )}

            <Link
                href="/menu/"
                onClick={() => trackEvent("menu_viewed", { source: "bhau_ni_kahani_header" })}
                className={styles.fullMenuBtn}
            >
                <span>Full menu</span>
                <FontAwesomeIcon icon={faArrowRight} className={styles.btnIcon} aria-hidden="true" />
            </Link>
        </div>
    );
}
