"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBolt, faDiamondTurnRight, faTag, faUtensils } from "@fortawesome/free-solid-svg-icons";
import { STORE, getStoreStatus, StoreStatusResult } from "@/app/data/storeConfig";
import { supabase } from "@/lib/supabase";
import { trackEvent } from "@/lib/analytics";
import DistanceCard from "./DistanceCard";
import styles from "./HeroSection.module.css";

function clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
}

function formatHeroStatus(status: StoreStatusResult): { isOpen: boolean; label: string } {
    const raw = status.statusText || "";
    if (status.isOpen) {
        const match = raw.match(/closes at (.+)/i);
        const closeTime = match ? match[1].replace(/:00\s*/g, " ").trim() : "11 PM";
        return { isOpen: true, label: `Open now · closes ${closeTime}` };
    }
    const openMatch = raw.match(/opens (?:at )?(.+)/i);
    const openTime = openMatch ? openMatch[1].replace(/:00\s*/g, " ").trim() : "11 AM";
    return { isOpen: false, label: `Closed · opens ${openTime}` };
}

export default function HeroSection() {
    const sectionRef = useRef<HTMLElement>(null);
    const sceneWrapRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    const [heroStatus, setHeroStatus] = useState<{ isOpen: boolean; label: string }>({
        isOpen: true,
        label: "Open now · closes 11 PM",
    });

    useEffect(() => {
        setHeroStatus(formatHeroStatus(getStoreStatus()));

        async function syncHours() {
            try {
                const { data } = await supabase
                    .from("shop_settings")
                    .select("special_hours")
                    .eq("id", 1)
                    .single();
                if (data && data.special_hours !== undefined) {
                    setHeroStatus(formatHeroStatus(getStoreStatus(data.special_hours)));
                }
            } catch {
                // Keep default status
            }
        }
        syncHours();
    }, []);

    useEffect(() => {
        const section = sectionRef.current;
        const sceneWrap = sceneWrapRef.current;
        const content = contentRef.current;
        if (!section || !sceneWrap || !content) return;

        const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (prefersReduced) return;

        let rafId = 0;

        const updateScroll = () => {
            rafId = 0;
            const rect = section.getBoundingClientRect();
            const total = Math.max(rect.height * 0.85, 320);
            const t = clamp(-rect.top / total, 0, 1);

            const sceneScale = 1 + t * 0.22;
            const sceneOpacity = 1 - smoothstep(0.45, 0.98, t);
            sceneWrap.style.transform = `scale(${sceneScale.toFixed(4)})`;
            sceneWrap.style.opacity = sceneOpacity.toFixed(3);

            const textY = -t * 24;
            const textOpacity = 1 - smoothstep(0.14, 0.68, t);
            content.style.transform = `translate3d(0, ${textY.toFixed(1)}px, 0)`;
            content.style.opacity = textOpacity.toFixed(3);
        };

        const onScroll = () => {
            if (!rafId) {
                rafId = window.requestAnimationFrame(updateScroll);
            }
        };

        updateScroll();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });

        return () => {
            if (rafId) window.cancelAnimationFrame(rafId);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    return (
        <section
            ref={sectionRef}
            className={styles.hero}
            aria-labelledby="hero-heading"
        >
            {/* Single continuous street scene: blurred/darkened surroundings + sharp shop outline + warm road spill */}
            <div ref={sceneWrapRef} className={styles.sceneWrap}>
                {/* Sharp foreground masked radially to the shop outline (first in DOM for fast LCP) */}
                <div className={styles.sharpLayer}>
                    <picture className={styles.scenePicture}>
                        <source
                            media="(min-width: 768px)"
                            type="image/webp"
                            srcSet="/shop-hero-desktop.webp"
                        />
                        <source
                            media="(max-width: 767px)"
                            type="image/webp"
                            srcSet="/shop-hero-mobile.webp"
                        />
                        <img
                            src="/shop-hero-mobile.webp"
                            alt="Burger Bhau outlet storefront Beside Axis Bank on Rolex Road, Kothariya, Rajkot"
                            width={800}
                            height={1422}
                            fetchPriority="high"
                            loading="eager"
                            decoding="async"
                            className={styles.sceneImg}
                        />
                    </picture>
                </div>

                {/* Blurred & darkened surroundings of the exact same continuous street scene */}
                <div className={styles.blurLayer} aria-hidden="true">
                    <picture className={styles.scenePicture}>
                        <source
                            media="(min-width: 768px)"
                            type="image/webp"
                            srcSet="/shop-hero-desktop.webp"
                        />
                        <source
                            media="(max-width: 767px)"
                            type="image/webp"
                            srcSet="/shop-hero-mobile.webp"
                        />
                        <img
                            src="/shop-hero-mobile.webp"
                            alt=""
                            width={800}
                            height={1422}
                            loading="eager"
                            decoding="async"
                            className={`${styles.sceneImg} ${styles.blurImg}`}
                        />
                    </picture>
                    <div className={styles.surroundingsDarken} />
                </div>

                {/* Soft warm light spilling from the shop onto the road */}
                <div className={styles.warmLightSpill} aria-hidden="true" />
            </div>

            {/* Text & buttons (Left on desktop, Bottom on mobile) */}
            <div className={styles.container}>
                <div ref={contentRef} className={styles.contentWrap}>
                    {/* Single bright readable status line */}
                    <div className={styles.statusLine} role="status" aria-live="polite">
                        <span
                            className={`${styles.statusDot} ${heroStatus.isOpen ? styles.dotOpen : styles.dotClosed}`}
                            aria-hidden="true"
                        />
                        <span>{heroStatus.label}</span>
                    </div>

                    <p className={styles.headline} aria-hidden="true">
                        <span className={styles.headlineLockup}>
                            <span className={styles.headlineLine}>Burger</span>
                            <span className={styles.headlineLine}>Bhau</span>
                            <span className={styles.headlineSub}>Kothariya</span>
                        </span>
                    </p>
                    <h1 id="hero-heading" className="sr-only">
                        Burger Bhau Kothariya — Pure Veg Fast Food in Rajkot
                    </h1>

                    <p className={styles.locationLine}>
                        100% Pure Veg · Beside Axis Bank, Rolex Road, Rajkot
                    </p>

                    {/* Core USPs: Starting price + configurable preparation estimate */}
                    <div className={styles.uspRow} aria-label="Key store highlights">
                        <div className={styles.uspPill}>
                            <FontAwesomeIcon icon={faTag} className={styles.uspIcon} aria-hidden="true" />
                            <span>
                                Starting at <strong>₹30</strong>
                            </span>
                        </div>
                        {STORE.claims.prepTimes.enabled && STORE.claims.prepTimes.heroLabel && (
                            <div className={styles.uspPill}>
                                <FontAwesomeIcon icon={faBolt} className={styles.uspIcon} aria-hidden="true" />
                                <span>
                                    Prepared fresh in <strong>{STORE.claims.prepTimes.heroLabel}</strong>
                                </span>
                            </div>
                        )}
                    </div>

                    {/* Smaller semi-transparent Gujarati distance card */}
                    <div className={styles.distanceWrap}>
                        <DistanceCard />
                    </div>

                    <div className={styles.actions}>
                        <a
                            href={STORE.mapsDirectionsUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => trackEvent("directions_click", { source: "hero" })}
                            className={styles.primaryBtn}
                        >
                            <FontAwesomeIcon icon={faDiamondTurnRight} className={styles.btnIcon} aria-hidden="true" />
                            <span>Get Directions</span>
                        </a>
                        <Link
                            href="/menu/"
                            onClick={() => trackEvent("menu_viewed", { source: "hero" })}
                            className={styles.secondaryBtn}
                        >
                            <FontAwesomeIcon icon={faUtensils} className={styles.btnIcon} aria-hidden="true" />
                            <span>View Menu</span>
                        </Link>
                    </div>
                </div>
            </div>
        </section>
    );
}
