"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowRight,
    faBagShopping,
    faCheck,
    faPause,
    faPlay,
} from "@fortawesome/free-solid-svg-icons";
import { MenuItem, getDynamicMenuItems } from "@/app/data/menu";
import { buildCartLineId, useCartStore } from "@/app/store/cartStore";
import { trackEvent } from "@/lib/analytics";
import styles from "./BhauNiKahani.module.css";

interface BhauNiKahaniProps {
    items: MenuItem[];
}

type DepthTier = "far" | "mid" | "near";

interface IngredientOrbitSpec {
    src: string;
    width: number;
    height: number;
    depth: DepthTier;
    /** Percentage position inside the food stage */
    x: string;
    y: string;
    /** Base rotation angle in degrees */
    rot: number;
    /** Unique drift duration (s) and negative delay (s) */
    dur: number;
    delay: number;
}

interface StarProductConfig {
    id: string;
    fallbackName: string;
    fallbackPrice: number;
    fallbackDesc: string;
    category: string;
    opening: string;
    inside: string;
    taste: string;
    cutout400: string;
    cutout760: string;
    width: number;
    height: number;
    /** Per-item unique zero-gravity float parameters */
    floatDur: number;
    floatY: number;
    floatX: number;
    tiltX: number;
    tiltY: number;
    tiltZ: number;
    variant: "A" | "B";
    ingredients: IngredientOrbitSpec[];
}

const ING = {
    olive: { src: "/food/ingredients/olive-ring.webp", width: 139, height: 140 },
    coriander: { src: "/food/ingredients/coriander-leaf.webp", width: 131, height: 140 },
    onion: { src: "/food/ingredients/red-onion-ring.webp", width: 139, height: 140 },
    capsicum: { src: "/food/ingredients/capsicum-cube.webp", width: 137, height: 140 },
    corn: { src: "/food/ingredients/sweet-corn.webp", width: 140, height: 127 },
    paneer: { src: "/food/ingredients/paneer-cube.webp", width: 133, height: 140 },
    fry: { src: "/food/ingredients/golden-fry.webp", width: 132, height: 140 },
    chili: { src: "/food/ingredients/chili-flake.webp", width: 140, height: 126 },
    cheese: { src: "/food/ingredients/cheese-curl.webp", width: 140, height: 129 },
    garlic: { src: "/food/ingredients/garlic-clove.webp", width: 140, height: 134 },
    sesame: { src: "/food/ingredients/sesame-seed.webp", width: 140, height: 119 },
    sev: { src: "/food/ingredients/sev-cluster.webp", width: 140, height: 134 },
} as const;

const STAR_PRODUCTS: StarProductConfig[] = [
    {
        id: "burger-bhau-special",
        fallbackName: "Bhau Special Open Burger",
        fallbackPrice: 100,
        fallbackDesc:
            "Signature open burger loaded with double aloo tikki patties, melted cheese, and house special sauce.",
        category: "Burger",
        opening: "Double bhukh no ek j upaay!",
        inside: "Two crispy aloo tikki patties, melted cheese, and house special sauce on an open bun.",
        taste: "Hearty, cheesy, and filling from the first bite to the last.",
        cutout400: "/food/star/burger-bhau-special-400.webp",
        cutout760: "/food/star/burger-bhau-special.webp",
        width: 760,
        height: 390,
        floatDur: 5.6,
        floatY: 16,
        floatX: 8,
        tiltX: 4.5,
        tiltY: 5.5,
        tiltZ: 2.2,
        variant: "A",
        ingredients: [
            { ...ING.olive, depth: "near", x: "9%", y: "13%", rot: -16, dur: 6.4, delay: -1.2 },
            { ...ING.coriander, depth: "mid", x: "83%", y: "12%", rot: 14, dur: 7.8, delay: -3.1 },
            { ...ING.onion, depth: "far", x: "11%", y: "79%", rot: 18, dur: 9.6, delay: -2.4 },
            { ...ING.capsicum, depth: "mid", x: "86%", y: "78%", rot: -22, dur: 7.2, delay: -4.5 },
            { ...ING.cheese, depth: "near", x: "48%", y: "6%", rot: 9, dur: 6.8, delay: -0.8 },
        ],
    },
    {
        id: "burger-tandoori-tadka",
        fallbackName: "Tandoori Tadka Burger",
        fallbackPrice: 50,
        fallbackDesc:
            "Smoky tandoori masala patty paired with creamy tadka sauce and crisp vegetables inside a soft bun.",
        category: "Burger",
        opening: "Saanj padi, bhukh laagi?",
        inside: "A tandoori masala patty, creamy tadka sauce, and fresh veggies in a soft bun.",
        taste: "Smoky, desi, and warm.",
        cutout400: "/food/star/burger-tandoori-tadka-400.webp",
        cutout760: "/food/star/burger-tandoori-tadka.webp",
        width: 715,
        height: 670,
        floatDur: 6.8,
        floatY: 14,
        floatX: -9,
        tiltX: 4.0,
        tiltY: -6.0,
        tiltZ: -2.6,
        variant: "B",
        ingredients: [
            { ...ING.onion, depth: "near", x: "10%", y: "14%", rot: 15, dur: 6.6, delay: -2.1 },
            { ...ING.chili, depth: "mid", x: "85%", y: "16%", rot: -24, dur: 8.1, delay: -1.4 },
            { ...ING.cheese, depth: "near", x: "87%", y: "78%", rot: 19, dur: 6.9, delay: -3.7 },
            { ...ING.coriander, depth: "far", x: "12%", y: "74%", rot: -12, dur: 10.2, delay: -5.0 },
            { ...ING.capsicum, depth: "far", x: "89%", y: "48%", rot: 28, dur: 9.4, delay: -2.8 },
        ],
    },
    {
        id: "burger-korean",
        fallbackName: "Korean Burger",
        fallbackPrice: 50,
        fallbackDesc:
            "Crisp veg patty coated with spicy-sweet Korean-style sauce, fresh lettuce, and crunchy vegetables.",
        category: "Burger",
        opening: "Thodu spicy, thodu sweet — mood banavi de!",
        inside: "A crisp veg patty coated in spicy-sweet Korean-style sauce with fresh lettuce and crunchy veggies.",
        taste: "Bold, saucy, and crisp in every bite.",
        cutout400: "/food/star/burger-korean-400.webp",
        cutout760: "/food/star/burger-korean.webp",
        width: 701,
        height: 624,
        floatDur: 6.1,
        floatY: 18,
        floatX: 10,
        tiltX: 5.0,
        tiltY: 4.8,
        tiltZ: 2.8,
        variant: "A",
        ingredients: [
            { ...ING.sesame, depth: "near", x: "11%", y: "13%", rot: -18, dur: 6.2, delay: -0.9 },
            { ...ING.chili, depth: "near", x: "86%", y: "15%", rot: 22, dur: 6.7, delay: -2.7 },
            { ...ING.onion, depth: "mid", x: "10%", y: "76%", rot: -14, dur: 8.4, delay: -4.2 },
            { ...ING.cheese, depth: "mid", x: "87%", y: "76%", rot: 12, dur: 7.5, delay: -1.9 },
            { ...ING.sesame, depth: "far", x: "7%", y: "44%", rot: 35, dur: 9.8, delay: -3.5 },
        ],
    },
    {
        id: "fries-loaded",
        fallbackName: "Loaded Fries",
        fallbackPrice: 100,
        fallbackDesc:
            "Crispy golden fries topped with creamy sauces and melted cheese for a rich street-style snack.",
        category: "French Fries",
        opening: "Friends sathe beshi ne khava ni maja!",
        inside: "Crispy golden fries topped generously with creamy sauces and melted cheese.",
        taste: "Warm, rich, and crunchy street-style comfort.",
        cutout400: "/food/star/fries-loaded-400.webp",
        cutout760: "/food/star/fries-loaded.webp",
        width: 760,
        height: 343,
        floatDur: 7.4,
        floatY: 13,
        floatX: -7,
        tiltX: 3.6,
        tiltY: -5.0,
        tiltZ: -1.9,
        variant: "B",
        ingredients: [
            { ...ING.fry, depth: "near", x: "10%", y: "15%", rot: -28, dur: 6.5, delay: -1.6 },
            { ...ING.cheese, depth: "near", x: "81%", y: "16%", rot: 16, dur: 6.9, delay: -3.8 },
            { ...ING.chili, depth: "mid", x: "16%", y: "76%", rot: 26, dur: 7.9, delay: -0.7 },
            { ...ING.fry, depth: "mid", x: "80%", y: "73%", rot: 32, dur: 8.3, delay: -4.6 },
            { ...ING.coriander, depth: "far", x: "48%", y: "7%", rot: -10, dur: 10.4, delay: -2.2 },
        ],
    },
    {
        id: "pizza-cheese-burst",
        fallbackName: "Cheese Burst Pizza (7 inch)",
        fallbackPrice: 150,
        fallbackDesc:
            "7-inch pizza filled with molten cheese inside the crust and topped with extra mozzarella.",
        category: "Pizza",
        opening: "Cheese lovers mate aavi gayu che real treat!",
        inside: "A crisp 7-inch crust filled with molten cheese inside and topped with extra mozzarella.",
        taste: "Creamy, stretchy, and deeply cheesy.",
        cutout400: "/food/star/pizza-cheese-burst-400.webp",
        cutout760: "/food/star/pizza-cheese-burst.webp",
        width: 696,
        height: 450,
        floatDur: 6.3,
        floatY: 15,
        floatX: 9,
        tiltX: 4.8,
        tiltY: 5.2,
        tiltZ: 2.0,
        variant: "A",
        ingredients: [
            { ...ING.corn, depth: "near", x: "10%", y: "14%", rot: -14, dur: 6.1, delay: -1.1 },
            { ...ING.capsicum, depth: "mid", x: "85%", y: "14%", rot: 20, dur: 7.7, delay: -2.9 },
            { ...ING.cheese, depth: "near", x: "85%", y: "78%", rot: -18, dur: 6.7, delay: -4.1 },
            { ...ING.onion, depth: "far", x: "12%", y: "76%", rot: 12, dur: 9.7, delay: -1.8 },
            { ...ING.chili, depth: "far", x: "50%", y: "7%", rot: -26, dur: 10.1, delay: -3.4 },
        ],
    },
    {
        id: "sandwich-indori-jumbo",
        fallbackName: "Indori Jumbo Sandwich",
        fallbackPrice: 80,
        fallbackDesc:
            "A 3-layer jumbo sandwich with a spicy Indori-style filling and paneer, served on crunchy toast.",
        category: "Sandwich",
        opening: "Full plate jovo chhe? Aa try karo!",
        inside: "Three layers of crunchy toast packed with spicy Indori-style filling and soft paneer.",
        taste: "Bold masala crunch with a rich, satisfying bite.",
        cutout400: "/food/star/sandwich-indori-jumbo-v2-400.webp",
        cutout760: "/food/star/sandwich-indori-jumbo-v2.webp",
        width: 720,
        height: 453,
        floatDur: 7.8,
        floatY: 14,
        floatX: -8,
        tiltX: 4.2,
        tiltY: -5.6,
        tiltZ: -2.4,
        variant: "B",
        ingredients: [
            { ...ING.paneer, depth: "near", x: "11%", y: "15%", rot: 18, dur: 6.4, delay: -2.5 },
            { ...ING.sev, depth: "near", x: "80%", y: "15%", rot: -12, dur: 6.8, delay: -0.9 },
            { ...ING.capsicum, depth: "mid", x: "14%", y: "75%", rot: 25, dur: 8.2, delay: -3.6 },
            { ...ING.onion, depth: "mid", x: "81%", y: "74%", rot: -19, dur: 7.6, delay: -1.3 },
            { ...ING.coriander, depth: "far", x: "47%", y: "7%", rot: 11, dur: 10.5, delay: -4.8 },
        ],
    },
    {
        id: "garlic-veg-loaded",
        fallbackName: "Veg Loaded Bread",
        fallbackPrice: 100,
        fallbackDesc:
            "Toasted garlic bread topped with fresh vegetables, melted cheese, and house sauces.",
        category: "Garlic Bread",
        opening: "Garam garam toast, sweet corn ane loaded cheese!",
        inside: "Toasted garlic bread brushed with herb butter and loaded with sweet corn, crisp capsicum, black olives, and cheese.",
        taste: "Buttery, garlicky, and crisp around the edges.",
        cutout400: "/food/star/garlic-veg-loaded-400.webp",
        cutout760: "/food/star/garlic-veg-loaded.webp",
        width: 706,
        height: 439,
        floatDur: 5.9,
        floatY: 17,
        floatX: 8,
        tiltX: 4.4,
        tiltY: 5.0,
        tiltZ: 2.5,
        variant: "A",
        ingredients: [
            { ...ING.corn, depth: "near", x: "10%", y: "16%", rot: 16, dur: 6.3, delay: -1.7 },
            { ...ING.olive, depth: "near", x: "80%", y: "14%", rot: -20, dur: 6.7, delay: -3.2 },
            { ...ING.garlic, depth: "mid", x: "14%", y: "73%", rot: -14, dur: 8.0, delay: -0.6 },
            { ...ING.capsicum, depth: "mid", x: "81%", y: "73%", rot: 22, dur: 7.4, delay: -4.4 },
            { ...ING.cheese, depth: "far", x: "46%", y: "6%", rot: 8, dur: 9.9, delay: -2.9 },
        ],
    },
    {
        id: "burger-african-peri-peri",
        fallbackName: "African Peri Peri Burger",
        fallbackPrice: 50,
        fallbackDesc:
            "Fiery peri peri seasoning layered over a crisp veg patty with fresh vegetables for a bold, tangy flavour.",
        category: "Burger",
        opening: "Teekhu pasand che? Ahiya aavo!",
        inside: "A crisp veg patty layered with fiery peri peri seasoning and fresh vegetables.",
        taste: "Tangy, zesty, and full of heat.",
        cutout400: "/food/star/burger-african-peri-peri-400.webp",
        cutout760: "/food/star/burger-african-peri-peri.webp",
        width: 697,
        height: 650,
        floatDur: 7.1,
        floatY: 15,
        floatX: -10,
        tiltX: 4.6,
        tiltY: -6.2,
        tiltZ: -2.8,
        variant: "B",
        ingredients: [
            { ...ING.chili, depth: "near", x: "10%", y: "15%", rot: -22, dur: 6.2, delay: -2.0 },
            { ...ING.sesame, depth: "mid", x: "85%", y: "14%", rot: 24, dur: 7.9, delay: -0.8 },
            { ...ING.onion, depth: "far", x: "11%", y: "76%", rot: 15, dur: 9.8, delay: -3.9 },
            { ...ING.cheese, depth: "near", x: "86%", y: "77%", rot: -16, dur: 6.6, delay: -1.5 },
            { ...ING.capsicum, depth: "far", x: "7%", y: "44%", rot: 29, dur: 10.1, delay: -4.7 },
        ],
    },
];

// Few lightweight warm dust particles per slide (animate only while visible)
const PARTICLE_SLOTS = [
    { x: "8%", y: "16%", size: 5, dur: 12.5, delay: -1.4 },
    { x: "22%", y: "78%", size: 4, dur: 15.2, delay: -4.2 },
    { x: "42%", y: "12%", size: 6, dur: 13.8, delay: -7.1 },
    { x: "66%", y: "84%", size: 4, dur: 16.4, delay: -2.8 },
    { x: "88%", y: "22%", size: 7, dur: 14.0, delay: -5.5 },
    { x: "92%", y: "66%", size: 5, dur: 17.5, delay: -8.9 },
    { x: "31%", y: "44%", size: 4, dur: 11.8, delay: -3.3 },
    { x: "58%", y: "34%", size: 5, dur: 14.6, delay: -6.2 },
    { x: "14%", y: "58%", size: 6, dur: 16.0, delay: -9.4 },
];

interface SpinPhysics {
    angleY: number;
    velY: number;
    tiltX: number;
    velX: number;
    dragging: boolean;
    moved: boolean;
    pointerId: number;
    startX: number;
    startY: number;
    startAngleY: number;
    lastX: number;
    lastTime: number;
    rafId: number;
}

function createInitialPhysics(): SpinPhysics {
    return {
        angleY: 0,
        velY: 0,
        tiltX: 0,
        velX: 0,
        dragging: false,
        moved: false,
        pointerId: -1,
        startX: 0,
        startY: 0,
        startAngleY: 0,
        lastX: 0,
        lastTime: 0,
        rafId: 0,
    };
}

function formatPriceLabel(item: MenuItem): string {
    if (item.variants && item.variants.length > 0) {
        const prices = item.variants.map((v) => v.price);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `₹${min}` : `₹${min} / ₹${max}`;
    }
    return `₹${item.price ?? 0}`;
}

function clamp(v: number, min: number, max: number): number {
    return Math.min(max, Math.max(min, v));
}

export default function BhauNiKahani({ items }: BhauNiKahaniProps) {
    const addItem = useCartStore((s) => s.addItem);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);

    const [allItems, setAllItems] = useState<MenuItem[]>(items);
    const [addedId, setAddedId] = useState<string | null>(null);
    const [isPaused, setIsPaused] = useState(false);

    const slideRefs = useRef<(HTMLElement | null)[]>([]);
    const scrollLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
    const spinLayerRefs = useRef<(HTMLDivElement | null)[]>([]);
    const physicsRefs = useRef<SpinPhysics[]>(STAR_PRODUCTS.map(() => createInitialPhysics()));
    const visibleSetRef = useRef<Set<number>>(new Set([0]));
    const reducedMotionRef = useRef<boolean>(false);
    const pausedRef = useRef<boolean>(false);

    useEffect(() => {
        pausedRef.current = isPaused;
    }, [isPaused]);

    // Sync live prices / variants / names from Supabase while preserving the 8 Star Products
    useEffect(() => {
        let mounted = true;
        async function syncMenu() {
            try {
                const dynamic = await getDynamicMenuItems();
                if (mounted && dynamic && dynamic.length > 0) {
                    setAllItems(dynamic);
                }
            } catch {
                // Keep initial SSR items
            }
        }
        syncMenu();
        return () => {
            mounted = false;
        };
    }, []);

    const starEntries = useMemo(() => {
        return STAR_PRODUCTS.map((cfg) => {
            const matched = allItems.find((it) => it.id === cfg.id);
            const resolvedItem: MenuItem = matched ?? {
                id: cfg.id,
                name: cfg.fallbackName,
                category: cfg.category,
                description: cfg.fallbackDesc,
                image: cfg.cutout760,
                price: cfg.fallbackPrice,
            };
            return { cfg, item: resolvedItem };
        });
    }, [allItems]);

    // Visibility-gated animations (animate only what is on screen) + scroll-driven fallback for older Android browsers
    useEffect(() => {
        if (typeof window === "undefined") return;

        const motionMql = window.matchMedia("(prefers-reduced-motion: reduce)");
        reducedMotionRef.current = motionMql.matches;

        const supportsNativeScrollTimeline =
            typeof CSS !== "undefined" &&
            typeof CSS.supports === "function" &&
            CSS.supports("(animation-timeline: view()) and (animation-range: entry)");

        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    const idxAttr = (entry.target as HTMLElement).dataset.starIndex;
                    const idx = idxAttr ? Number(idxAttr) : -1;
                    if (idx < 0) continue;

                    if (entry.isIntersecting) {
                        visibleSetRef.current.add(idx);
                        entry.target.classList.add(styles.slideActive);
                    } else {
                        visibleSetRef.current.delete(idx);
                        entry.target.classList.remove(styles.slideActive);
                    }
                }
            },
            { rootMargin: "140px 0px 140px 0px", threshold: [0, 0.02] }
        );

        slideRefs.current.forEach((el) => {
            if (el) io.observe(el);
        });

        let scrollRaf = 0;

        const updateFallbackScroll = () => {
            scrollRaf = 0;
            if (supportsNativeScrollTimeline || reducedMotionRef.current || pausedRef.current) {
                return;
            }
            const vh = window.innerHeight || 800;

            visibleSetRef.current.forEach((idx) => {
                const slide = slideRefs.current[idx];
                const scrollEl = scrollLayerRefs.current[idx];
                if (!slide || !scrollEl) return;

                const rect = slide.getBoundingClientRect();
                const total = rect.height + vh;
                const progress = total > 0 ? clamp((vh - rect.top) / total, 0, 1) : 0.5;

                // Entry 0 -> 0.30 floats in from below (+95px -> 0);
                // Middle 0.30 -> 0.70 stays steady;
                // Exit 0.70 -> 1.0 floats away upward (0 -> -110px)
                let yOffset = 0;
                let opacity = 1;
                let scale = 1;

                if (progress < 0.30) {
                    const t = progress / 0.30;
                    const eased = 1 - Math.pow(1 - t, 2);
                    yOffset = (1 - eased) * 95;
                    opacity = clamp(eased * 1.15, 0, 1);
                    scale = 0.90 + eased * 0.10;
                } else if (progress > 0.70) {
                    const t = (progress - 0.70) / 0.30;
                    const eased = Math.pow(t, 1.8);
                    yOffset = -eased * 110;
                    opacity = clamp(1 - eased * 1.1, 0, 1);
                    scale = 1 - eased * 0.10;
                }

                scrollEl.style.transform = `translate3d(0, ${yOffset.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`;
                scrollEl.style.opacity = opacity.toFixed(3);

                // Parallax ingredients by depth tier
                const ingNodes = slide.querySelectorAll<HTMLElement>("[data-ing-depth]");
                ingNodes.forEach((node) => {
                    const tier = node.dataset.ingDepth;
                    const mult = tier === "near" ? 1.55 : tier === "far" ? 0.55 : 1.0;
                    node.style.transform = `translate3d(0, ${(yOffset * mult).toFixed(1)}px, 0)`;
                });
            });
        };

        const onScroll = () => {
            if (!supportsNativeScrollTimeline && !scrollRaf && visibleSetRef.current.size > 0) {
                scrollRaf = window.requestAnimationFrame(updateFallbackScroll);
            }
        };

        const onMotionChange = () => {
            reducedMotionRef.current = motionMql.matches;
        };

        motionMql.addEventListener?.("change", onMotionChange);

        if (!supportsNativeScrollTimeline) {
            updateFallbackScroll();
            window.addEventListener("scroll", onScroll, { passive: true });
            window.addEventListener("resize", onScroll, { passive: true });
        }

        const physicsSnapshot = physicsRefs.current;

        return () => {
            io.disconnect();
            motionMql.removeEventListener?.("change", onMotionChange);
            if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
            if (!supportsNativeScrollTimeline) {
                window.removeEventListener("scroll", onScroll);
                window.removeEventListener("resize", onScroll);
            }
            physicsSnapshot.forEach((p) => {
                if (p.rafId) window.cancelAnimationFrame(p.rafId);
            });
        };
    }, []);

    const startPhysicsLoop = useCallback((idx: number) => {
        const p = physicsRefs.current[idx];
        const el = spinLayerRefs.current[idx];
        if (!p || !el) return;
        if (p.rafId) return;

        let prevTime = performance.now();

        const step = (now: number) => {
            const dt = Math.min((now - prevTime) / 1000, 0.04);
            prevTime = now;

            if (p.dragging) {
                el.style.transform = `perspective(960px) rotateY(${p.angleY.toFixed(2)}deg) rotateX(${p.tiltX.toFixed(2)}deg)`;
                p.rafId = window.requestAnimationFrame(step);
                return;
            }

            const rest = Math.round(p.angleY / 360) * 360;
            if (Math.abs(p.velY) > 260) {
                p.velY *= Math.exp(-2.8 * dt);
                p.angleY += p.velY * dt;
            } else {
                const accY = -14.0 * (p.angleY - rest) - 6.8 * p.velY;
                p.velY += accY * dt;
                p.angleY += p.velY * dt;
            }

            const accX = -18.0 * p.tiltX - 7.5 * p.velX;
            p.velX += accX * dt;
            p.tiltX += p.velX * dt;

            el.style.transform = `perspective(960px) rotateY(${p.angleY.toFixed(2)}deg) rotateX(${p.tiltX.toFixed(2)}deg)`;

            const settled =
                Math.abs(p.angleY - rest) < 0.12 &&
                Math.abs(p.velY) < 0.6 &&
                Math.abs(p.tiltX) < 0.1 &&
                Math.abs(p.velX) < 0.5;

            if (settled) {
                p.angleY = 0;
                p.velY = 0;
                p.tiltX = 0;
                p.velX = 0;
                p.rafId = 0;
                el.style.transform = "";
                return;
            }

            p.rafId = window.requestAnimationFrame(step);
        };

        p.rafId = window.requestAnimationFrame(step);
    }, []);

    const triggerSpinImpulse = useCallback(
        (idx: number) => {
            if (reducedMotionRef.current || pausedRef.current) return;
            const p = physicsRefs.current[idx];
            if (!p) return;
            // Impulse spins smoothly ~360 deg and slowly settles back
            p.velY = (p.velY >= 0 ? 1 : -1) * 900;
            p.velX = 28;
            startPhysicsLoop(idx);
        },
        [startPhysicsLoop]
    );

    const handleFoodPointerDown = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        const p = physicsRefs.current[idx];
        if (!p) return;
        p.pointerId = e.pointerId;
        p.startX = e.clientX;
        p.startY = e.clientY;
        p.lastX = e.clientX;
        p.lastTime = performance.now();
        p.startAngleY = p.angleY;
        p.dragging = false;
        p.moved = false;
    };

    const handleFoodPointerMove = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
        const p = physicsRefs.current[idx];
        const target = e.currentTarget;
        if (!p || p.pointerId !== e.pointerId) return;
        if (reducedMotionRef.current || pausedRef.current) return;

        const dx = e.clientX - p.startX;
        const dy = e.clientY - p.startY;

        if (!p.dragging) {
            if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
                // User is scrolling vertically; release drag tracking cleanly
                p.pointerId = -1;
                return;
            }
            if (Math.abs(dx) > 7 && Math.abs(dx) >= Math.abs(dy)) {
                p.dragging = true;
                p.moved = true;
                target.classList.add(styles.stageDragging);
                try {
                    target.setPointerCapture(e.pointerId);
                } catch {
                    // Ignore capture fallback
                }
                startPhysicsLoop(idx);
            } else {
                return;
            }
        }

        const now = performance.now();
        const dt = Math.max((now - p.lastTime) / 1000, 0.004);
        const stepDx = e.clientX - p.lastX;
        p.angleY = p.startAngleY + dx * 0.85;
        p.tiltX = clamp(-dy * 0.12, -16, 16);
        p.velY = clamp((stepDx * 0.85) / dt, -950, 950);
        p.lastX = e.clientX;
        p.lastTime = now;
    };

    const handleFoodPointerUp = (idx: number, e: React.PointerEvent<HTMLDivElement>) => {
        const p = physicsRefs.current[idx];
        const target = e.currentTarget;
        if (!p || p.pointerId !== e.pointerId) return;

        const wasDragging = p.dragging;
        const wasMoved = p.moved;
        p.dragging = false;
        p.pointerId = -1;
        target.classList.remove(styles.stageDragging);

        try {
            if (target.hasPointerCapture(e.pointerId)) {
                target.releasePointerCapture(e.pointerId);
            }
        } catch {
            // Ignore
        }

        if (wasDragging) {
            startPhysicsLoop(idx);
        } else if (!wasMoved) {
            triggerSpinImpulse(idx);
        }
    };

    const handleFoodKeyDown = (idx: number, e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "Enter") {
            e.preventDefault();
            triggerSpinImpulse(idx);
        } else if (e.key === " ") {
            e.preventDefault();
        }
    };

    const handleFoodKeyUp = (idx: number, e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === " ") {
            e.preventDefault();
            triggerSpinImpulse(idx);
        }
    };

    const handleAddToOrder = (item: MenuItem) => {
        trackEvent("menu_item_click", { item_name: item.name, source: "bhau_ni_kahani" });
        if (item.variants && item.variants.length > 0) {
            setPreviewItem(item);
            return;
        }
        const price = item.price ?? 0;
        const lineId = buildCartLineId({ itemId: item.id });
        addItem({
            id: lineId,
            itemId: item.id,
            name: item.name,
            price,
            image: item.image,
        });
        setAddedId(item.id);
        window.setTimeout(() => setAddedId((prev) => (prev === item.id ? null : prev)), 1800);
    };

    return (
        <section
            id="bhau-ni-kahani"
            className={`${styles.section} ${isPaused ? styles.sectionPaused : ""}`}
            aria-labelledby="kahani-heading"
        >
            {/* Section Header */}
            <header className={styles.headBlock}>
                <div className={styles.headCopy}>
                    <span className={styles.eyebrow}>Star Products</span>
                    <h2 id="kahani-heading" className={styles.sectionTitle}>
                        Stars in Our Galaxy
                    </h2>
                    <p className={styles.sectionLead}>
                        Our 8 signature picks in zero gravity.
                    </p>
                </div>

                <div className={styles.headActions}>
                    <button
                        type="button"
                        onClick={() => setIsPaused((prev) => !prev)}
                        className={styles.pauseBtn}
                        aria-label={isPaused ? "Resume floating animation" : "Pause floating animation"}
                    >
                        <FontAwesomeIcon
                            icon={isPaused ? faPlay : faPause}
                            className={styles.btnIcon}
                            aria-hidden="true"
                        />
                        <span>{isPaused ? "Play float" : "Pause float"}</span>
                    </button>

                    <Link
                        href="/menu/"
                        onClick={() => trackEvent("menu_viewed", { source: "bhau_ni_kahani_header" })}
                        className={styles.skipLink}
                    >
                        <span>Full menu</span>
                        <FontAwesomeIcon icon={faArrowRight} className={styles.btnIcon} aria-hidden="true" />
                    </Link>
                </div>
            </header>

            {/* Full-Viewport Zero-Gravity Star Product Screens */}
            <div className={styles.slidesList}>
                {starEntries.map(({ cfg, item }, idx) => {
                    const isReversed = idx % 2 === 1;
                    const isAdded = addedId === item.id;
                    const priceLabel = formatPriceLabel(item);
                    const floatStyle = {
                        "--float-dur": `${cfg.floatDur}s`,
                        "--float-y": `${cfg.floatY}px`,
                        "--float-x": `${cfg.floatX}px`,
                        "--tilt-x": `${cfg.tiltX}deg`,
                        "--tilt-y": `${cfg.tiltY}deg`,
                        "--tilt-z": `${cfg.tiltZ}deg`,
                    } as React.CSSProperties;

                    return (
                        <article
                            key={cfg.id}
                            data-star-index={idx}
                            ref={(el) => {
                                slideRefs.current[idx] = el;
                            }}
                            className={`${styles.slide} ${isReversed ? styles.slideReversed : ""}`}
                        >
                            {/* Soft warm glowing cosmic dust particles (only animated when slide is visible) */}
                            <div className={styles.particleField} aria-hidden="true">
                                {PARTICLE_SLOTS.map((pt, pIdx) => (
                                    <span
                                        key={pIdx}
                                        className={styles.particle}
                                        style={
                                            {
                                                left: pt.x,
                                                top: pt.y,
                                                width: `${pt.size}px`,
                                                height: `${pt.size}px`,
                                                "--pt-dur": `${pt.dur}s`,
                                                "--pt-delay": `${pt.delay - idx * 1.3}s`,
                                            } as React.CSSProperties
                                        }
                                    />
                                ))}
                            </div>

                            <div className={styles.slideGrid}>
                                {/* Food Side (Top on mobile, alternating Left/Right on desktop) */}
                                <div className={styles.visualCol}>
                                    {/* Warm radial nebula aura so food stands out cleanly */}
                                    <div className={styles.cosmicAura} aria-hidden="true" />

                                    <div
                                        ref={(el) => {
                                            scrollLayerRefs.current[idx] = el;
                                        }}
                                        className={styles.scrollLayer}
                                    >
                                        {/* Real Ingredients floating at 3 depths */}
                                        <div className={styles.ingredientsLayer} aria-hidden="true">
                                            {cfg.ingredients.map((ing, iIdx) => (
                                                <div
                                                    key={iIdx}
                                                    data-ing-depth={ing.depth}
                                                    className={`${styles.ingScroll} ${
                                                        ing.depth === "far"
                                                            ? styles.ingScrollFar
                                                            : ing.depth === "near"
                                                              ? styles.ingScrollNear
                                                              : styles.ingScrollMid
                                                    }`}
                                                    style={{ left: ing.x, top: ing.y }}
                                                >
                                                    <div
                                                        className={`${styles.ingFloat} ${
                                                            ing.depth === "far"
                                                                ? styles.ingDepthFar
                                                                : ing.depth === "near"
                                                                  ? styles.ingDepthNear
                                                                  : styles.ingDepthMid
                                                        }`}
                                                        style={
                                                            {
                                                                "--ing-dur": `${ing.dur}s`,
                                                                "--ing-delay": `${ing.delay}s`,
                                                                "--ing-rot": `${ing.rot}deg`,
                                                            } as React.CSSProperties
                                                        }
                                                    >
                                                        <img
                                                            src={ing.src}
                                                            alt=""
                                                            width={ing.width}
                                                            height={ing.height}
                                                            loading="lazy"
                                                            decoding="async"
                                                            draggable={false}
                                                            className={styles.ingImg}
                                                        />
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {/* Main Dish Cutout: Zero-G Float + Tap/Drag Spin */}
                                        <div
                                            className={`${styles.floatLayer} ${
                                                cfg.variant === "A" ? styles.floatOrbitA : styles.floatOrbitB
                                            }`}
                                            style={floatStyle}
                                        >
                                            <div
                                                ref={(el) => {
                                                    spinLayerRefs.current[idx] = el;
                                                }}
                                                role="button"
                                                tabIndex={0}
                                                aria-label={`${item.name}. Tap, drag horizontally, or press Enter to spin`}
                                                onPointerDown={(e) => handleFoodPointerDown(idx, e)}
                                                onPointerMove={(e) => handleFoodPointerMove(idx, e)}
                                                onPointerUp={(e) => handleFoodPointerUp(idx, e)}
                                                onPointerCancel={(e) => handleFoodPointerUp(idx, e)}
                                                onKeyDown={(e) => handleFoodKeyDown(idx, e)}
                                                onKeyUp={(e) => handleFoodKeyUp(idx, e)}
                                                className={styles.spinTarget}
                                            >
                                                <img
                                                    src={cfg.cutout760}
                                                    srcSet={`${cfg.cutout400} 420w, ${cfg.cutout760} ${cfg.width}w`}
                                                    sizes="(max-width: 819px) 84vw, 44vw"
                                                    alt={`${item.name} at Burger Bhau Kothariya`}
                                                    width={cfg.width}
                                                    height={cfg.height}
                                                    loading="eager"
                                                    decoding="async"
                                                    draggable={false}
                                                    className={styles.foodCutout}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Steady, Readable Story & Order Side */}
                                <div className={styles.storyCol}>
                                    <h3 className={styles.itemName}>{item.name}</h3>
                                    <p className={styles.openingLine}>{cfg.opening}</p>
                                    <p className={styles.insideLine}>{cfg.inside}</p>
                                    <p className={styles.tasteLine}>{cfg.taste}</p>

                                    <div className={styles.orderRow}>
                                        <span className={styles.priceBadge}>{priceLabel}</span>

                                        <button
                                            type="button"
                                            onClick={() => handleAddToOrder(item)}
                                            className={`${styles.addBtn} ${isAdded ? styles.addBtnAdded : ""}`}
                                        >
                                            <FontAwesomeIcon
                                                icon={isAdded ? faCheck : faBagShopping}
                                                className={styles.btnIcon}
                                                aria-hidden="true"
                                            />
                                            <span>{isAdded ? "Added to Order" : "Add to Order"}</span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
