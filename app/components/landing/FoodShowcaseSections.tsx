"use client";

import { useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faBolt, faTag } from "@fortawesome/free-solid-svg-icons";
import { MenuItem } from "@/app/data/menu";
import { STORE } from "@/app/data/storeConfig";
import { trackEvent } from "@/lib/analytics";
import BhauVerticalLadder from "./BhauVerticalLadder";
import styles from "./FoodShowcaseSections.module.css";

interface FoodShowcaseSectionsProps {
    items: MenuItem[];
}

interface CategoryShowcaseConfig {
    category: string;
    slug: string;
    href: string;
    ctaLabel: string;
    heading: string;
    prepTime: string;
    copy: string;
    image400: string;
    image720: string;
    imageAlt: string;
    width: number;
    height: number;
}

const SHOWCASE_CATEGORIES: CategoryShowcaseConfig[] = [
    {
        category: "Burger",
        slug: "section-burger",
        href: "/burgers-in-rajkot/",
        ctaLabel: "Explore burgers",
        heading: "Burger",
        prepTime: STORE.claims.prepTimes.enabled ? STORE.claims.prepTimes.showcase.burger || "" : "",
        copy: "Hot crispy patties inside soft toasted buns with house sauces and melted cheese, assembled fresh the moment you order.",
        image400: "/food/burger-400-opt.webp",
        image720: "/food/burger-opt.webp",
        imageAlt: "Freshly prepared tandoori veg burger with melted cheese and crispy patty at Burger Bhau Kothariya",
        width: 640,
        height: 606,
    },
    {
        category: "French Fries",
        slug: "section-french-fries",
        href: "/pure-veg-fast-food-rajkot/",
        ctaLabel: "Explore fast food",
        heading: "French Fries",
        prepTime: STORE.claims.prepTimes.enabled ? STORE.claims.prepTimes.showcase["french fries"] || "" : "",
        copy: "Golden crisp fries tossed in classic salt, fiery peri peri masala, or drizzled generously with warm cheese and mayo.",
        image400: "/food/fries-400-opt.webp",
        image720: "/food/fries-opt.webp",
        imageAlt: "Loaded crispy French fries drizzled with creamy cheese sauce and tangy dressing at Burger Bhau Kothariya",
        width: 640,
        height: 380,
    },
    {
        category: "Sandwich",
        slug: "section-sandwich",
        href: "/pure-veg-fast-food-rajkot/",
        ctaLabel: "Explore fast food",
        heading: "Sandwich",
        prepTime: STORE.claims.prepTimes.enabled ? STORE.claims.prepTimes.showcase.sandwich || "" : "",
        copy: "Double- and triple-layer grilled sandwiches packed with spiced paneer, crunchy sev, fresh veggies, and molten cheese.",
        image400: "/food/sandwich-v2-400-opt.webp",
        image720: "/food/sandwich-v2-opt.webp",
        imageAlt: "Crispy grilled double-layer veg sandwich packed with diced peppers, onions, shredded cabbage, and spicy creamy sauce at Burger Bhau Kothariya",
        width: 640,
        height: 397,
    },
    {
        category: "Pizza",
        slug: "section-pizza",
        href: "/pizza-in-rajkot/",
        ctaLabel: "Explore pizzas",
        heading: "Pizza",
        prepTime: STORE.claims.prepTimes.enabled ? STORE.claims.prepTimes.showcase.pizza || "" : "",
        copy: "Freshly baked 7-inch pizzas with blistered crusts, sweet corn, crisp capsicum, and rich seven-cheese or cheese burst pulls.",
        image400: "/food/pizza-400-opt.webp",
        image720: "/food/pizza-opt.webp",
        imageAlt: "7-inch pure veg cheese burst pizza with molten cheese pull and fresh toppings at Burger Bhau Kothariya",
        width: 640,
        height: 415,
    },
    {
        category: "Garlic Bread",
        slug: "section-garlic-bread",
        href: "/pure-veg-fast-food-rajkot/",
        ctaLabel: "Explore fast food",
        heading: "Garlic Bread",
        prepTime: STORE.claims.prepTimes.enabled ? STORE.claims.prepTimes.showcase["garlic bread"] || "" : "",
        copy: "Soft toasted baguette slices brushed with herb garlic butter and loaded with sweet corn, capsicum, olives, and cheese.",
        image400: "/food/garlic-bread-400-opt.webp",
        image720: "/food/garlic-bread-opt.webp",
        imageAlt: "Veg loaded cheese garlic bread slices with sweet corn and black olives at Burger Bhau Kothariya",
        width: 640,
        height: 412,
    },
];

function clamp(val: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, val));
}

function getStartingPrice(items: MenuItem[], category: string): number {
    const matching = items.filter(
        (item) => item.category.trim().toLowerCase() === category.trim().toLowerCase()
    );
    const prices = matching
        .flatMap((item) =>
            item.variants && item.variants.length > 0
                ? item.variants.map((v) => v.price)
                : [item.price ?? 0]
        )
        .filter((p) => p > 0);
    if (prices.length === 0) {
        if (category === "Burger") return 40;
        if (category === "Sandwich") return 30;
        return 50;
    }
    return Math.min(...prices);
}

export default function FoodShowcaseSections({ items }: FoodShowcaseSectionsProps) {
    const rowRefs = useRef<(HTMLElement | null)[]>([]);
    const imgWrapRefs = useRef<(HTMLDivElement | null)[]>([]);
    const shadowRefs = useRef<(HTMLDivElement | null)[]>([]);
    const textWrapRefs = useRef<(HTMLDivElement | null)[]>([]);

    const startingPrices = useMemo(() => {
        const map: Record<string, number> = {};
        for (const cfg of SHOWCASE_CATEGORIES) {
            map[cfg.category] = getStartingPrice(items, cfg.category);
        }
        return map;
    }, [items]);

    useEffect(() => {
        const prefersReduced =
            typeof window !== "undefined" &&
            window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (prefersReduced) return;

        let rafId = 0;

        const updateRows = () => {
            rafId = 0;
            const vh = window.innerHeight || 800;
            const vw = window.innerWidth || 390;
            const imgTravelX = Math.max(vw * 0.92, 360);
            const textTravelX = Math.max(vw * 0.58, 220);

            SHOWCASE_CATEGORIES.forEach((_, idx) => {
                const row = rowRefs.current[idx];
                const imgEl = imgWrapRefs.current[idx];
                const shadowEl = shadowRefs.current[idx];
                const textEl = textWrapRefs.current[idx];
                if (!row || !imgEl || !textEl) return;

                const rect = row.getBoundingClientRect();
                // Scrub from completely off-screen at bottom entrance to settled at 42% viewport height
                const startY = vh * 1.02;
                const endY = vh * 0.42;
                const rawP = clamp((startY - rect.top) / (startY - endY), 0, 1);
                const eased = 1 - Math.pow(1 - rawP, 2.2);
                const rem = 1 - eased;

                // Even index: image sweeps in from off-screen left (-1), text from off-screen right (+1)
                // Odd index: image sweeps in from off-screen right (+1), text from off-screen left (-1)
                const imgDir = idx % 2 === 0 ? -1 : 1;
                const imgX = imgDir * rem * imgTravelX;
                const imgY = rem * 42;
                const rotY = -imgDir * rem * 28;
                const rotZ = imgDir * rem * 11;
                const scale = 0.78 + eased * 0.22;
                const imgOpacity = clamp(eased * 1.5, 0, 1);

                imgEl.style.transform = `perspective(1100px) translate3d(${imgX.toFixed(1)}px, ${imgY.toFixed(1)}px, 0) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${scale.toFixed(4)})`;
                imgEl.style.opacity = imgOpacity.toFixed(3);

                if (shadowEl) {
                    const sScale = 0.65 + eased * 0.35;
                    const sOpacity = eased * 0.85;
                    shadowEl.style.transform = `translate3d(${(imgX * 0.55).toFixed(1)}px, 0, 0) scale(${sScale.toFixed(3)})`;
                    shadowEl.style.opacity = sOpacity.toFixed(3);
                }

                const textX = -imgDir * rem * textTravelX;
                const textY = rem * 24;
                const textOpacity = clamp(eased * 1.45, 0, 1);
                textEl.style.transform = `translate3d(${textX.toFixed(1)}px, ${textY.toFixed(1)}px, 0)`;
                textEl.style.opacity = textOpacity.toFixed(3);
            });
        };

        const onScroll = () => {
            if (!rafId) {
                rafId = window.requestAnimationFrame(updateRows);
            }
        };

        updateRows();
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", onScroll, { passive: true });

        return () => {
            if (rafId) window.cancelAnimationFrame(rafId);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", onScroll);
        };
    }, []);

    return (
        <section id="food-showcase" className={styles.showcase} aria-label="Our fresh menu categories">
            {/* Scroll-synced rear-view Bhau climbing down the center vertical ladder */}
            <BhauVerticalLadder />

            <div className={styles.container}>
                {SHOWCASE_CATEGORIES.map((cfg, idx) => {
                    const isReversed = idx % 2 === 1;
                    const startPrice = startingPrices[cfg.category];
                    return (
                        <article
                            key={cfg.category}
                            ref={(el) => {
                                rowRefs.current[idx] = el;
                            }}
                            className={`${styles.row} ${isReversed ? styles.rowReversed : ""}`}
                        >
                            {/* Visual Side */}
                            <div className={styles.visualCol}>
                                <div
                                    ref={(el) => {
                                        imgWrapRefs.current[idx] = el;
                                    }}
                                    className={styles.imgStage}
                                >
                                    <img
                                        src={cfg.image720}
                                        srcSet={`${cfg.image400} 420w, ${cfg.image720} ${cfg.width}w`}
                                        sizes="(max-width: 767px) 84vw, 46vw"
                                        alt={cfg.imageAlt}
                                        width={cfg.width}
                                        height={cfg.height}
                                        loading="eager"
                                        decoding="async"
                                        className={styles.foodImg}
                                    />
                                </div>
                                <div
                                    ref={(el) => {
                                        shadowRefs.current[idx] = el;
                                    }}
                                    className={styles.groundShadow}
                                    aria-hidden="true"
                                />
                            </div>

                            {/* Text Side */}
                            <div
                                ref={(el) => {
                                    textWrapRefs.current[idx] = el;
                                }}
                                className={styles.textCol}
                            >
                                <div className={styles.uspBadges}>
                                    <span className={styles.priceBadge}>
                                        <FontAwesomeIcon icon={faTag} className={styles.badgeIcon} aria-hidden="true" />
                                        <span>Starting at ₹{startPrice}</span>
                                    </span>
                                    {cfg.prepTime && (
                                        <span className={styles.prepBadge}>
                                            <FontAwesomeIcon icon={faBolt} className={styles.badgeIcon} aria-hidden="true" />
                                            <span>{cfg.prepTime}</span>
                                        </span>
                                    )}
                                </div>
                                <h2 className={styles.categoryHeading}>{cfg.heading}</h2>
                                <p className={styles.categoryCopy}>{cfg.copy}</p>
                                <Link
                                    href={cfg.href}
                                    onClick={() =>
                                        trackEvent("menu_viewed", {
                                            source: "home_food_section",
                                            category: cfg.category,
                                        })
                                    }
                                    className={styles.viewMenuBtn}
                                >
                                    <span>{cfg.ctaLabel}</span>
                                    <FontAwesomeIcon icon={faArrowRight} className={styles.btnIcon} aria-hidden="true" />
                                </Link>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
