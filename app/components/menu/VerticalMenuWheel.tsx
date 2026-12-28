"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faMinus,
    faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { MenuCategory, MenuItem, extras as globalExtras } from "@/app/data/menu";
import { isRealDishPhoto } from "@/app/components/MenuCard";
import { buildCartLineId, useCartStore } from "@/app/store/cartStore";
import { useHasMounted } from "@/lib/useHasMounted";
import styles from "./VerticalMenuWheel.module.css";

interface VerticalMenuWheelProps {
    categories: (MenuCategory & { count: number })[];
    activeCatIndex: number;
    onSelectCategory: (index: number) => void;
    items: MenuItem[];
}

const CATEGORY_IMAGES: Record<string, string> = {
    burger: "/food/burger-400.webp",
    "french-fries": "/food/fries-400.webp",
    sandwich: "/food/sandwich-v2-400.webp",
    pizza: "/food/pizza-400.webp",
    "garlic-bread": "/food/garlic-bread-400.webp",
};

const CATEGORY_FALLBACK_FOOD: Record<string, string> = {
    burger: "/food/burger.webp",
    "french-fries": "/food/fries.webp",
    sandwich: "/food/sandwich-v2.webp",
    pizza: "/food/pizza.webp",
    "garlic-bread": "/food/garlic-bread.webp",
};

function getCategoryImg(id: string): string {
    return CATEGORY_IMAGES[id] || "/food/burger-400.webp";
}

function getItemImage(item: MenuItem, categoryId: string): string {
    if (item.image && isRealDishPhoto(item.image)) {
        return item.image.trim();
    }
    return CATEGORY_FALLBACK_FOOD[categoryId] || "/food/burger.webp";
}

function posMod(n: number, m: number): number {
    if (m <= 0) return 0;
    return ((n % m) + m) % m;
}

/**
 * Attach non-passive mouse-wheel and two-finger trackpad scroll handling
 * with directional accumulation so discrete mouse notches and smooth
 * laptop trackpad gestures step items without scrolling the outer page.
 */
function bindWheelStepper(
    el: HTMLElement,
    onStep: (dir: number) => void,
    threshold = 42
): () => void {
    let accum = 0;
    let lastTime = 0;

    const onWheel = (e: WheelEvent) => {
        e.preventDefault();
        e.stopPropagation();

        const now = performance.now();
        if (now - lastTime > 200) accum = 0;
        lastTime = now;

        const raw = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        const norm = e.deltaMode === 1 ? raw * 28 : raw;
        if (norm === 0) return;

        if (accum !== 0 && Math.sign(norm) !== Math.sign(accum)) {
            accum = 0;
        }

        accum += norm;
        if (Math.abs(accum) >= threshold) {
            const dir = Math.sign(accum);
            accum -= dir * threshold;
            accum = Math.max(-threshold * 1.5, Math.min(threshold * 1.5, accum));
            onStep(dir);
        }
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
}

const CAT_SLOT_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];
const PROD_SLOT_OFFSETS = [-3, -2, -1, 0, 1, 2, 3];

export default function VerticalMenuWheel({
    categories,
    activeCatIndex,
    onSelectCategory,
    items,
}: VerticalMenuWheelProps) {
    const hasMounted = useHasMounted();
    const cartItems = useCartStore((s) => s.cartItems);
    const addItem = useCartStore((s) => s.addItem);
    const increaseQty = useCartStore((s) => s.increaseQty);
    const decreaseQty = useCartStore((s) => s.decreaseQty);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);

    // Unbounded monotonic virtual indices so wheel items ALWAYS roll continuously
    // in one direction around the circle and never teleport across center
    const [virtualCatIdx, setVirtualCatIdx] = useState(activeCatIndex);
    const [virtualProdIdx, setVirtualProdIdx] = useState(0);

    const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
    const [catAnimDir, setCatAnimDir] = useState<"up" | "down">("down");
    const [catAnimKey, setCatAnimKey] = useState(0);
    const [wheelRimDeg, setWheelRimDeg] = useState(0);

    // One-time first-visit swipe discovery rotation hint
    const [hintOffset, setHintOffset] = useState(0);

    const prevCatVirtualRef = useRef(activeCatIndex);
    const prevProdVirtualRef = useRef(0);

    // Category swipe & wheel state
    const catWheelRef = useRef<HTMLDivElement | null>(null);
    const catDragStartY = useRef<number | null>(null);
    const [catDragDelta, setCatDragDelta] = useState(0);
    const [isCatDragging, setIsCatDragging] = useState(false);

    // Product swipe state
    const prodDragStartY = useRef<number | null>(null);
    const [prodDragDelta, setProdDragDelta] = useState(0);
    const [isProdDragging, setIsProdDragging] = useState(false);

    // Desktop vertical slider drag + wheel / two-finger trackpad scroll state
    const sliderRailRef = useRef<HTMLDivElement | null>(null);
    const sliderTrackRef = useRef<HTMLDivElement | null>(null);
    const sliderCascadeRef = useRef<number | null>(null);
    const [isSliderDragging, setIsSliderDragging] = useState(false);
    const [sliderDragFrac, setSliderDragFrac] = useState<number | null>(null);

    const catLen = categories.length;
    const itemLen = items.length;
    const safeActiveCatIdx = posMod(virtualCatIdx, catLen);
    const activeCategory = categories[safeActiveCatIdx] || categories[0];

    // Keep virtualCatIdx synchronized if external prop (like #section-pizza hash) changes
    useEffect(() => {
        if (catLen === 0) return;
        const currentMod = posMod(virtualCatIdx, catLen);
        if (currentMod !== activeCatIndex) {
            let diff = activeCatIndex - currentMod;
            if (catLen > 2) {
                if (diff > Math.floor(catLen / 2)) diff -= catLen;
                if (diff < -Math.floor(catLen / 2)) diff += catLen;
            }
            setVirtualCatIdx((v) => v + diff);
        }
    }, [activeCatIndex, catLen, virtualCatIdx]);

    // First-visit rotation nudge so visitors immediately notice the swipeable wheel
    useEffect(() => {
        if (typeof window === "undefined") return;
        const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (reduced) return;
        try {
            if (sessionStorage.getItem("bb_menu_wheel_hint") === "1") return;
            sessionStorage.setItem("bb_menu_wheel_hint", "1");
        } catch {
            // Ignore storage restriction
        }

        const t1 = window.setTimeout(() => setHintOffset(-0.34), 300);
        const t2 = window.setTimeout(() => setHintOffset(0), 780);
        return () => {
            window.clearTimeout(t1);
            window.clearTimeout(t2);
        };
    }, []);

    // Co-rotate wheel and pivot product stage on category switch
    useEffect(() => {
        if (prevCatVirtualRef.current !== virtualCatIdx) {
            const delta = virtualCatIdx - prevCatVirtualRef.current;
            setCatAnimDir(delta >= 0 ? "down" : "up");
            setCatAnimKey((k) => k + 1);
            setWheelRimDeg((d) => d - delta * 36);
            prevCatVirtualRef.current = virtualCatIdx;
            setVirtualProdIdx(0);
            prevProdVirtualRef.current = 0;
        }
    }, [virtualCatIdx]);

    // Co-rotate wheel rim whenever product position changes
    useEffect(() => {
        if (prevProdVirtualRef.current !== virtualProdIdx) {
            const delta = virtualProdIdx - prevProdVirtualRef.current;
            setWheelRimDeg((d) => d - delta * 12);
            prevProdVirtualRef.current = virtualProdIdx;
        }
    }, [virtualProdIdx]);

    const stepCategory = (delta: number) => {
        if (catLen <= 1 || delta === 0) return;
        const clamped = Math.max(-2, Math.min(2, delta));
        const nextVirtual = virtualCatIdx + clamped;
        setVirtualCatIdx(nextVirtual);
        onSelectCategory(posMod(nextVirtual, catLen));
    };

    const catStepRef = useRef(stepCategory);
    catStepRef.current = stepCategory;

    const stepProduct = (delta: number) => {
        if (itemLen <= 1 || delta === 0) return;
        const clamped = Math.max(-2, Math.min(2, delta));
        setVirtualProdIdx((v) => v + clamped);
    };

    const clearCascade = () => {
        if (sliderCascadeRef.current !== null) {
            window.clearInterval(sliderCascadeRef.current);
            sliderCascadeRef.current = null;
        }
    };

    useEffect(() => clearCascade, []);

    // Wheel + two-finger trackpad gestures on Category Wheel
    useEffect(() => {
        const el = catWheelRef.current;
        if (!el || catLen <= 1) return;
        return bindWheelStepper(
            el,
            (dir) => catStepRef.current(dir),
            52
        );
    }, [catLen]);

    // Wheel + two-finger trackpad gestures on desktop product slider
    useEffect(() => {
        const el = sliderRailRef.current;
        if (!el || itemLen <= 1) return;
        return bindWheelStepper(
            el,
            (dir) => {
                clearCascade();
                setVirtualProdIdx((v) => v + dir);
            },
            42
        );
    }, [itemLen]);

    const scrubToIndex = (targetIdx: number, cascadeIfFar = false) => {
        if (itemLen <= 1) return;
        const clampedTarget = Math.max(0, Math.min(itemLen - 1, targetIdx));
        const currentIdx = posMod(virtualProdIdx, itemLen);
        const diff = clampedTarget - currentIdx;
        if (diff === 0) return;

        clearCascade();
        if (!cascadeIfFar || Math.abs(diff) <= 2) {
            stepProduct(diff);
            return;
        }

        const dir = Math.sign(diff);
        let remaining = Math.abs(diff);
        setVirtualProdIdx((v) => v + dir);
        remaining -= 1;
        sliderCascadeRef.current = window.setInterval(() => {
            if (remaining <= 0) {
                clearCascade();
                return;
            }
            setVirtualProdIdx((v) => v + dir);
            remaining -= 1;
        }, 42);
    };

    const getSliderFractionFromClientY = (clientY: number) => {
        const el = sliderTrackRef.current;
        if (!el) return 0;
        const rect = el.getBoundingClientRect();
        return Math.max(0, Math.min(1, (clientY - rect.top) / Math.max(1, rect.height)));
    };

    const onSliderPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest("button")) return;
        setIsSliderDragging(true);
        e.currentTarget.setPointerCapture(e.pointerId);
        const frac = getSliderFractionFromClientY(e.clientY);
        setSliderDragFrac(frac);
        if (itemLen > 1) {
            scrubToIndex(Math.round(frac * (itemLen - 1)), true);
        }
    };

    const onSliderPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isSliderDragging) return;
        const frac = getSliderFractionFromClientY(e.clientY);
        setSliderDragFrac(frac);
        if (itemLen > 1) {
            scrubToIndex(Math.round(frac * (itemLen - 1)), true);
        }
    };

    const onSliderPointerUp = () => {
        if (!isSliderDragging) return;
        setIsSliderDragging(false);
        setSliderDragFrac(null);
    };

    const onSliderPointerLeave = () => {
        if (!isSliderDragging) return;
        setIsSliderDragging(false);
        setSliderDragFrac(null);
    };

    // Category gesture handlers
    const onCatPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        catDragStartY.current = e.clientY;
        setIsCatDragging(true);
        setCatDragDelta(0);
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const onCatPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isCatDragging || catDragStartY.current === null) return;
        setCatDragDelta(e.clientY - catDragStartY.current);
    };

    const onCatPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isCatDragging) return;
        const steps = Math.round(-catDragDelta / 58);
        if (steps !== 0) {
            stepCategory(steps);
        } else if (Math.abs(catDragDelta) < 8) {
            const btn = (document.elementFromPoint(e.clientX, e.clientY) as HTMLElement | null)?.closest(
                "button[data-cat-offset]"
            ) as HTMLElement | null;
            if (btn?.dataset.catOffset) {
                stepCategory(Number(btn.dataset.catOffset));
            }
        }
        catDragStartY.current = null;
        setIsCatDragging(false);
        setCatDragDelta(0);
    };

    // Product gesture handlers
    const onProdPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest("button, a")) return;
        prodDragStartY.current = e.clientY;
        setIsProdDragging(true);
        setProdDragDelta(0);
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const onProdPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isProdDragging || prodDragStartY.current === null) return;
        setProdDragDelta(e.clientY - prodDragStartY.current);
    };

    const onProdPointerUp = () => {
        if (!isProdDragging) return;
        const steps = Math.round(-prodDragDelta / 64);
        if (steps !== 0) {
            stepProduct(steps);
        }
        prodDragStartY.current = null;
        setIsProdDragging(false);
        setProdDragDelta(0);
    };

    // Monotonic conveyor belt slots for categories
    const wheelCategories = useMemo(() => {
        if (catLen === 0) return [];
        const offsets = catLen === 1 ? [0] : CAT_SLOT_OFFSETS;
        return offsets.map((slotOffset) => {
            const vIdx = virtualCatIdx + slotOffset;
            const cat = categories[posMod(vIdx, catLen)];
            return { cat, vIdx, offset: slotOffset };
        });
    }, [categories, catLen, virtualCatIdx]);

    // Monotonic conveyor belt slots for products (safe even when itemLen <= 3)
    const wheelProducts = useMemo(() => {
        if (itemLen === 0) return [];
        const offsets = itemLen === 1 ? [0] : PROD_SLOT_OFFSETS;
        return offsets.map((slotOffset) => {
            const vIdx = virtualProdIdx + slotOffset;
            const item = items[posMod(vIdx, itemLen)];
            return { item, vIdx, offset: slotOffset };
        });
    }, [items, itemLen, virtualProdIdx]);

    const getChosenVariant = (item: MenuItem) => {
        if (!item.variants || item.variants.length === 0) return undefined;
        const chosenId = selectedVariants[item.id];
        return item.variants.find((v) => v.id === chosenId) || item.variants[0];
    };

    const handleAddItem = (item: MenuItem) => {
        const isExtrasAllowed =
            item.category.toLowerCase() === "burger" ||
            item.category.toLowerCase() === "sandwich";
        const hasExtras = isExtrasAllowed && globalExtras.length > 0;

        if (hasExtras) {
            setPreviewItem(item);
            return;
        }
        const chosen = getChosenVariant(item);
        const price = chosen ? chosen.price : item.price ?? 0;
        const lineId = buildCartLineId({
            itemId: item.id,
            variantId: chosen?.id,
        });
        addItem({
            id: lineId,
            itemId: item.id,
            name: item.name,
            price,
            image: getItemImage(item, activeCategory.id),
            variantLabel: chosen?.label,
        });
    };

    if (!activeCategory) return null;

    const catDragProgress = isCatDragging
        ? Math.max(-1.15, Math.min(1.15, catDragDelta / 120))
        : hintOffset;
    const prodDragProgress = isProdDragging
        ? Math.max(-1.15, Math.min(1.15, prodDragDelta / 145))
        : hintOffset;

    const activeRimDeg = wheelRimDeg + catDragProgress * 36 + prodDragProgress * 12;
    const safeProdDisplayIdx = posMod(virtualProdIdx, itemLen);

    return (
        <section className={styles.wheelShell} aria-label="Interactive menu wheel">
            {/* Solid half-circle wheel emerging from the left edge */}
            <div
                className={styles.solidHalfWheel}
                style={{
                    transform: `translate3d(0, -50%, 0) rotate(${activeRimDeg}deg)`,
                    transition: isCatDragging || isProdDragging ? "none" : undefined,
                }}
                aria-hidden="true"
            >
                <div className={styles.wheelSpokeRing} />
                <div className={styles.wheelInnerRim} />
            </div>

            {/* Outer guide ring curving right through the 3 cards */}
            <div className={styles.outerProductArcGuide} aria-hidden="true" />

            {/* LEFT 25%: Category nodes riding continuously on the solid half-wheel */}
            <div
                ref={catWheelRef}
                className={styles.catArcColumn}
                onPointerDown={onCatPointerDown}
                onPointerMove={onCatPointerMove}
                onPointerUp={onCatPointerUp}
                onPointerCancel={onCatPointerUp}
                role="tablist"
                aria-label="Menu categories"
            >
                <div className={styles.catArcItems}>
                    {wheelCategories.map(({ cat, vIdx, offset }) => {
                        const o = offset + catDragProgress;
                        const absO = Math.abs(o);
                        const isSelected = offset === 0 && !isCatDragging && hintOffset === 0;
                        const isFar = absO >= 1.38;

                        // Strict polar circle coordinates locked to the solid wheel disc & dashed track
                        // Mobile: cx = -166, R_track = 228, step = 30deg
                        // Desktop: cx = -60, R_track = 222, step = 36deg
                        const mRad = (o * 30 * Math.PI) / 180;
                        const mx = -166 + 228 * Math.cos(mRad);
                        const my = 228 * Math.sin(mRad);

                        const dRad = (o * 36 * Math.PI) / 180;
                        const dx = -60 + 222 * Math.cos(dRad);
                        const dy = 222 * Math.sin(dRad);

                        const scale = Math.max(0.68, 1.06 - absO * 0.2);
                        const opacity = isFar
                            ? 0
                            : absO > 1
                            ? Math.max(0, 0.85 * (1 - (absO - 1) / 0.38))
                            : Math.max(0.85, 1 - absO * 0.15);

                        return (
                            <button
                                key={`cat-${vIdx}`}
                                type="button"
                                role="tab"
                                data-cat-offset={offset}
                                aria-selected={offset === 0}
                                aria-hidden={isFar}
                                tabIndex={offset === 0 ? 0 : -1}
                                onClick={() => stepCategory(offset)}
                                className={`${styles.catNode} ${
                                    isSelected ? styles.catNodeSelected : ""
                                }`}
                                style={
                                    {
                                        "--mx": `${mx.toFixed(1)}px`,
                                        "--my": `${my.toFixed(1)}px`,
                                        "--dx": `${dx.toFixed(1)}px`,
                                        "--dy": `${dy.toFixed(1)}px`,
                                        "--cs": scale.toFixed(3),
                                        opacity: Number(opacity.toFixed(2)),
                                        zIndex: offset === 0 ? 6 : Math.abs(offset) === 1 ? 4 : 1,
                                        pointerEvents: isFar ? "none" : "auto",
                                        transition: isCatDragging ? "none" : undefined,
                                    } as React.CSSProperties
                                }
                            >
                                <span className={styles.catThumbWrap}>
                                    <img
                                        src={getCategoryImg(cat.id)}
                                        alt={`${cat.name} at Burger Bhau Kothariya`}
                                        width={76}
                                        height={76}
                                        loading="lazy"
                                        decoding="async"
                                        className={styles.catThumb}
                                    />
                                </span>
                                <span className={styles.catLabel}>
                                    {cat.name}
                                    {offset === 0 && (
                                        <span className={styles.catCountInline}> · {cat.count}</span>
                                    )}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* RIGHT 75%: Outer product curve */}
            <div
                className={styles.prodArcColumn}
                onPointerDown={onProdPointerDown}
                onPointerMove={onProdPointerMove}
                onPointerUp={onProdPointerUp}
                onPointerCancel={onProdPointerUp}
                aria-label={`${activeCategory.name} items`}
            >
                {/* Pivoting container for category-change rotation */}
                <div
                    key={catAnimKey}
                    className={`${styles.prodStage} ${
                        catAnimKey > 0
                            ? catAnimDir === "down"
                                ? styles.prodStageRotateInDown
                                : styles.prodStageRotateInUp
                            : ""
                    }`}
                >
                    {wheelProducts.map(({ item, vIdx, offset }) => {
                        const o = offset + prodDragProgress;
                        const absO = Math.abs(o);
                        const isCenterSlot = offset === 0;
                        const isFar = absO > 1.45;

                        const chosenVariant = getChosenVariant(item);
                        const activePrice = chosenVariant ? chosenVariant.price : item.price ?? 0;
                        const lineId = buildCartLineId({
                            itemId: item.id,
                            variantId: chosenVariant?.id,
                        });
                        const cartEntry = hasMounted
                            ? cartItems.find((c) => c.id === lineId)
                            : undefined;
                        const qty = cartEntry?.quantity || 0;

                        const tx = 10 - 30 * Math.pow(absO, 1.35);
                        const rotDeg = o * 5.8;
                        const scale = isCenterSlot
                            ? Math.max(0.86, 1 - absO * 0.14)
                            : Math.max(0.72, 1 - absO * 0.12);
                        const opacity = isFar ? 0 : Math.max(0.74, 1 - absO * 0.16);

                        return (
                            <article
                                key={`prod-${catAnimKey}-${vIdx}`}
                                aria-hidden={isFar}
                                className={`${styles.prodCard} ${
                                    isCenterSlot ? styles.prodCardCenter : styles.prodCardSide
                                }`}
                                onClick={() => {
                                    if (!isCenterSlot) {
                                        stepProduct(offset);
                                    }
                                }}
                                style={{
                                    transform: `translate3d(${tx.toFixed(1)}px, calc(${o.toFixed(
                                        3
                                    )} * var(--prod-step-y)), 0) translate3d(0, -50%, 0) rotate(${rotDeg.toFixed(
                                        2
                                    )}deg) scale(${scale.toFixed(3)})`,
                                    opacity: Number(opacity.toFixed(2)),
                                    zIndex: offset === 0 ? 6 : Math.abs(offset) === 1 ? 3 : 1,
                                    pointerEvents: isFar ? "none" : "auto",
                                    transition: isProdDragging ? "none" : undefined,
                                }}
                            >
                                {isCenterSlot ? (
                                    <div className={styles.centerStack}>
                                        <button
                                            type="button"
                                            className={styles.centerImgBtn}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setPreviewItem(item);
                                            }}
                                            aria-label={`Preview ${item.name}`}
                                        >
                                            <img
                                                src={getItemImage(item, activeCategory.id)}
                                                alt={`${item.name} at Burger Bhau Kothariya`}
                                                width={360}
                                                height={180}
                                                loading="eager"
                                                decoding="async"
                                                className={styles.centerImg}
                                                onError={(e) => {
                                                    const fallback =
                                                        CATEGORY_FALLBACK_FOOD[activeCategory.id] ||
                                                        "/food/burger.webp";
                                                    if (!e.currentTarget.src.endsWith(fallback)) {
                                                        e.currentTarget.src = fallback;
                                                    }
                                                }}
                                            />
                                        </button>

                                        <div className={styles.centerBody}>
                                            <div className={styles.prodTitleRow}>
                                                <span className={styles.vegDot} aria-label="Pure Veg" />
                                                <h3 className={styles.prodNameCenter}>{item.name}</h3>
                                                <span className={styles.prodPriceCenter}>
                                                    ₹{activePrice}
                                                </span>
                                            </div>

                                            <p className={styles.prodDesc}>{item.description}</p>

                                            {item.variants && item.variants.length > 0 && (
                                                <div
                                                    className={styles.variantGrid}
                                                    role="group"
                                                    aria-label="Cheese and size options"
                                                >
                                                    {item.variants.map((v) => {
                                                        const isVActive = chosenVariant?.id === v.id;
                                                        return (
                                                            <button
                                                                key={v.id}
                                                                type="button"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    setSelectedVariants((prev) => ({
                                                                        ...prev,
                                                                        [item.id]: v.id,
                                                                    }));
                                                                }}
                                                                className={`${styles.variantChip} ${
                                                                    isVActive
                                                                        ? styles.variantChipActive
                                                                        : ""
                                                                }`}
                                                                aria-pressed={isVActive}
                                                            >
                                                                <span>{v.label}</span>
                                                                <span className={styles.variantPrice}>
                                                                    ₹{v.price}
                                                                </span>
                                                            </button>
                                                        );
                                                    })}
                                                </div>
                                            )}

                                            <div className={styles.centerActionRow}>
                                                {qty > 0 ? (
                                                    <div
                                                        className={styles.qtyStepper}
                                                        onClick={(e) => e.stopPropagation()}
                                                    >
                                                        <button
                                                            type="button"
                                                            onClick={() => decreaseQty(lineId)}
                                                            className={styles.qtyBtn}
                                                            aria-label={`Decrease ${item.name} quantity`}
                                                        >
                                                            <FontAwesomeIcon icon={faMinus} />
                                                        </button>
                                                        <span className={styles.qtyNum}>{qty}</span>
                                                        <button
                                                            type="button"
                                                            onClick={() => increaseQty(lineId)}
                                                            className={styles.qtyBtn}
                                                            aria-label={`Increase ${item.name} quantity`}
                                                        >
                                                            <FontAwesomeIcon icon={faPlus} />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            handleAddItem(item);
                                                        }}
                                                        className={styles.addBtnMain}
                                                    >
                                                        <FontAwesomeIcon icon={faPlus} />
                                                        <span>Add to Order · ₹{activePrice}</span>
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ) : (
                                    <div className={styles.sideRow}>
                                        <div className={styles.sideImgWrap}>
                                            <img
                                                src={getItemImage(item, activeCategory.id)}
                                                alt={`${item.name} at Burger Bhau Kothariya`}
                                                width={112}
                                                height={112}
                                                loading="eager"
                                                decoding="async"
                                                className={styles.sideImg}
                                                onError={(e) => {
                                                    const fallback =
                                                        CATEGORY_FALLBACK_FOOD[activeCategory.id] ||
                                                        "/food/burger.webp";
                                                    if (!e.currentTarget.src.endsWith(fallback)) {
                                                        e.currentTarget.src = fallback;
                                                    }
                                                }}
                                            />
                                        </div>
                                        <div className={styles.sideInfo}>
                                            <div className={styles.sideNameRow}>
                                                <span className={styles.vegDot} aria-label="Pure Veg" />
                                                <h3 className={styles.sideName}>{item.name}</h3>
                                            </div>
                                            <span className={styles.sidePriceBadge}>
                                                ₹{activePrice}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            </div>

            {/* Desktop Rightmost Product Slider (mouse wheel, trackpad two-finger scroll, or drag) */}
            {itemLen > 1 && (
                <div
                    ref={sliderRailRef}
                    className={styles.desktopSliderRail}
                    aria-label={`${activeCategory.name} quick scroll slider`}
                >
                    <div
                        ref={sliderTrackRef}
                        className={`${styles.sliderTrack} ${
                            isSliderDragging ? styles.sliderTrackActive : ""
                        }`}
                        onPointerDown={onSliderPointerDown}
                        onPointerMove={onSliderPointerMove}
                        onPointerUp={onSliderPointerUp}
                        onPointerCancel={onSliderPointerLeave}
                    >
                        <div
                            className={styles.sliderGroove}
                            role="slider"
                            tabIndex={0}
                            aria-label={`Select dish in ${activeCategory.name}`}
                            aria-orientation="vertical"
                            aria-valuemin={1}
                            aria-valuemax={itemLen}
                            aria-valuenow={safeProdDisplayIdx + 1}
                            aria-valuetext={items[safeProdDisplayIdx]?.name}
                            onKeyDown={(e) => {
                                if (e.key === "ArrowDown" || e.key === "ArrowRight") {
                                    e.preventDefault();
                                    clearCascade();
                                    stepProduct(1);
                                } else if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
                                    e.preventDefault();
                                    clearCascade();
                                    stepProduct(-1);
                                }
                            }}
                        >
                            <div
                                className={styles.sliderGrooveFill}
                                style={{
                                    transform: `scaleY(${
                                        sliderDragFrac !== null
                                            ? sliderDragFrac
                                            : itemLen > 1
                                            ? safeProdDisplayIdx / (itemLen - 1)
                                            : 0
                                    })`,
                                }}
                            />
                        </div>

                        {items.map((it, idx) => {
                            const pct = itemLen > 1 ? (idx / (itemLen - 1)) * 100 : 50;
                            const isCurrent = idx === safeProdDisplayIdx;
                            return (
                                <button
                                    key={`tick-${it.id}`}
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        scrubToIndex(idx, true);
                                    }}
                                    className={`${styles.sliderTick} ${
                                        isCurrent ? styles.sliderTickActive : ""
                                    }`}
                                    style={{ top: `${pct}%` }}
                                    aria-label={`${idx + 1}. ${it.name}`}
                                    title={`${it.name} · ₹${it.price ?? it.variants?.[0]?.price ?? ""}`}
                                />
                            );
                        })}

                        <div
                            className={styles.sliderThumb}
                            style={{
                                transform: `translate3d(-50%, ${
                                    (sliderDragFrac !== null
                                        ? sliderDragFrac
                                        : itemLen > 1
                                        ? safeProdDisplayIdx / (itemLen - 1)
                                        : 0.5) * 290
                                }px, 0)`,
                            }}
                            aria-hidden="true"
                        >
                            <span className={styles.sliderGripLines} />
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
