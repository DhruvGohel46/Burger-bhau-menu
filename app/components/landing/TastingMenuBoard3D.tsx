"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faChevronLeft,
    faChevronRight,
    faClock,
    faPlus,
    faRotate,
    faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import { MenuItem, extras as globalExtras, getDynamicMenuItems } from "@/app/data/menu";
import { isRealDishPhoto } from "@/app/components/MenuCard";
import { STORE } from "@/app/data/storeConfig";
import { buildCartLineId, useCartStore } from "@/app/store/cartStore";
import { supabase } from "@/lib/supabase";
import { useHasMounted } from "@/lib/useHasMounted";
import { trackEvent } from "@/lib/analytics";
import PureVegStamp from "@/app/components/PureVegStamp";
import styles from "./TastingMenuBoard3D.module.css";

interface TastingMenuBoard3DProps {
    items: MenuItem[];
}

function getPriceTicket(item: MenuItem): string {
    if (item.variants && item.variants.length > 0) {
        const prices = item.variants.map((v) => v.price);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `₹${min}` : `₹${min} – ₹${max}`;
    }
    return `₹${item.price ?? 0}`;
}

function getPrepEstimate(category: string): string {
    if (!STORE.claims.prepTimes.enabled) return "";
    const cat = category.toLowerCase();
    const b = STORE.claims.prepTimes.board;
    if (cat === "pizza") return b.pizza;
    if (cat === "garlic bread") return b["garlic bread"];
    if (cat === "french fries") return b["french fries"];
    return b.default;
}

function getLedgerVariants(item: MenuItem): { label: string; price: number }[] {
    if (item.variants && item.variants.length > 0) {
        return item.variants.map((v) => ({
            label: v.label,
            price: v.price,
        }));
    }
    return [{ label: "Single serving", price: item.price ?? 0 }];
}

export default function TastingMenuBoard3D({ items }: TastingMenuBoard3DProps) {
    const hasMounted = useHasMounted();
    const addItem = useCartStore((s) => s.addItem);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);
    const cartItems = useCartStore((s) => s.cartItems);

    const [liveItems, setLiveItems] = useState<MenuItem[]>(items);
    const [highlightedIds, setHighlightedIds] = useState<string[]>(STORE.highlightedItems);
    const [failedImgUrl, setFailedImgUrl] = useState<string>("");

    useEffect(() => {
        async function syncDynamicBoard() {
            try {
                const { data } = await supabase
                    .from("shop_settings")
                    .select("highlighted_items")
                    .eq("id", 1)
                    .single();
                if (data && Array.isArray(data.highlighted_items) && data.highlighted_items.length > 0) {
                    setHighlightedIds(data.highlighted_items);
                }
            } catch {
                // Keep defaults or local highlights
            }
            try {
                const local = localStorage.getItem("bb_admin_highlighted_items");
                if (local) {
                    const parsed = JSON.parse(local);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        setHighlightedIds(parsed);
                    }
                }
            } catch {
                // Ignore localStorage error
            }
            try {
                const fetched = await getDynamicMenuItems();
                if (fetched && fetched.length > 0) {
                    setLiveItems(fetched);
                }
            } catch {
                // Keep initial SSR items
            }
        }
        syncDynamicBoard();
    }, []);

    const featuredItems = useMemo(() => {
        const picked = highlightedIds
            .map((id) => liveItems.find((item) => item.id === id))
            .filter((item): item is MenuItem => Boolean(item));
        return picked.length >= 2 ? picked : liveItems.slice(0, 8);
    }, [highlightedIds, liveItems]);

    const [activeIndex, setActiveIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);

    const stageRef = useRef<HTMLDivElement>(null);
    const rafRef = useRef<number | null>(null);
    const pointerTargetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
    const swipeRef = useRef<{ x: number; y: number; active: boolean }>({
        x: 0,
        y: 0,
        active: false,
    });

    const safeIndex = featuredItems.length > 0 ? activeIndex % featuredItems.length : 0;
    const activeItem = featuredItems[safeIndex];

    const goToSlide = useCallback(
        (nextIndex: number) => {
            if (featuredItems.length === 0) return;
            const wrapped = (nextIndex + featuredItems.length) % featuredItems.length;
            setActiveIndex(wrapped);
            setIsFlipped(false);
        },
        [featuredItems.length]
    );

    const handlePrev = useCallback(() => {
        goToSlide(safeIndex - 1);
    }, [goToSlide, safeIndex]);

    const handleNext = useCallback(() => {
        goToSlide(safeIndex + 1);
    }, [goToSlide, safeIndex]);

    const handleFlipToggle = useCallback(() => {
        setIsFlipped((prev) => !prev);
    }, []);

    // 60fps desktop pointer tilt via CSS custom properties (zero React setState)
    useEffect(() => {
        const el = stageRef.current;
        if (!el || typeof window === "undefined") return;

        const hoverQuery = window.matchMedia("(hover: hover) and (pointer: fine)");
        const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

        const applyTilt = () => {
            rafRef.current = null;
            if (!stageRef.current) return;
            stageRef.current.style.setProperty("--tilt-x", `${pointerTargetRef.current.x.toFixed(2)}deg`);
            stageRef.current.style.setProperty("--tilt-y", `${pointerTargetRef.current.y.toFixed(2)}deg`);
        };

        const handlePointerMove = (e: PointerEvent) => {
            if (!hoverQuery.matches || motionQuery.matches || window.innerWidth < 768) {
                return;
            }
            const rect = el.getBoundingClientRect();
            if (rect.width <= 0 || rect.height <= 0) return;

            const normX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
            const normY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;

            // Clamp within ±7deg
            const clampedTiltY = Math.max(-7, Math.min(7, normX * 7));
            const clampedTiltX = Math.max(-7, Math.min(7, -normY * 7));

            pointerTargetRef.current = { x: clampedTiltX, y: clampedTiltY };
            if (rafRef.current === null) {
                rafRef.current = window.requestAnimationFrame(applyTilt);
            }
        };

        const handlePointerLeave = () => {
            pointerTargetRef.current = { x: 0, y: 0 };
            if (rafRef.current !== null) {
                window.cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
            el.style.setProperty("--tilt-x", "0deg");
            el.style.setProperty("--tilt-y", "0deg");
        };

        el.addEventListener("pointermove", handlePointerMove, { passive: true });
        el.addEventListener("pointerleave", handlePointerLeave);

        return () => {
            el.removeEventListener("pointermove", handlePointerMove);
            el.removeEventListener("pointerleave", handlePointerLeave);
            if (rafRef.current !== null) {
                window.cancelAnimationFrame(rafRef.current);
                rafRef.current = null;
            }
        };
    }, []);

    // Touch / pointer swipe detection with 45px horizontal threshold
    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        const target = e.target as HTMLElement | null;
        if (target && target.closest("button, a")) return;
        swipeRef.current = { x: e.clientX, y: e.clientY, active: true };
    };

    const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!swipeRef.current.active) return;
        const dx = e.clientX - swipeRef.current.x;
        const dy = e.clientY - swipeRef.current.y;
        swipeRef.current.active = false;

        if (Math.abs(dx) >= 45 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            if (dx < 0) {
                handleNext();
            } else {
                handlePrev();
            }
        }
    };

    const handlePointerCancel = () => {
        swipeRef.current.active = false;
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "ArrowRight") {
            e.preventDefault();
            handleNext();
        } else if (e.key === "ArrowLeft") {
            e.preventDefault();
            handlePrev();
        }
    };

    if (!activeItem) {
        return null;
    }

    const hasVariants = (activeItem.variants?.length ?? 0) > 0;
    const isExtrasAllowed =
        activeItem.category.toLowerCase() === "burger" ||
        activeItem.category.toLowerCase() === "sandwich";
    const allowedExtras = isExtrasAllowed ? globalExtras : [];

    const itemCartQty = hasMounted
        ? cartItems
              .filter((c) => c.itemId === activeItem.id)
              .reduce((sum, c) => sum + c.quantity, 0)
        : 0;

    const handleAddToOrder = () => {
        trackEvent("tasting_board_add_click", { item_id: activeItem.id, item_name: activeItem.name });
        if (hasVariants || allowedExtras.length > 0) {
            setPreviewItem(activeItem);
            return;
        }
        const imageSrc = isRealDishPhoto(activeItem.image) ? activeItem.image.trim() : "";
        const lineId = buildCartLineId({ itemId: activeItem.id });
        addItem({
            id: lineId,
            itemId: activeItem.id,
            name: activeItem.name,
            price: activeItem.price ?? 0,
            image: imageSrc,
        });
    };

    const ledgerVariants = getLedgerVariants(activeItem);
    const hasRealPhoto = isRealDishPhoto(activeItem.image);
    const imageSrc = hasRealPhoto ? activeItem.image.trim() : "";
    const showDishPhoto = Boolean(imageSrc && failedImgUrl !== imageSrc);

    return (
        <section className={styles.section} aria-labelledby="tasting-board-heading">
            <div className={styles.container}>
                <div className={styles.layout}>
                    <div className={styles.introCol}>
                        <h2 id="tasting-board-heading" className={styles.heading}>
                            From our kitchen tasting board
                        </h2>
                        <p className={styles.lead}>
                            Flip through our house specials, inspect tasting notes and street-honest pricing, and add straight to your order docket.
                        </p>

                        <div className={styles.boardNotes}>
                            <div className={styles.noteRow}>
                                <span className={styles.noteLabel}>Kitchen promise</span>
                                <span className={styles.noteDots} aria-hidden="true" />
                                <span className={styles.noteValue}>100% Pure Veg</span>
                            </div>
                            <div className={styles.noteRow}>
                                <span className={styles.noteLabel}>Preparation</span>
                                <span className={styles.noteDots} aria-hidden="true" />
                                <span className={styles.noteValue}>Fresh on order</span>
                            </div>
                            <div className={styles.noteRow}>
                                <span className={styles.noteLabel}>Featured dishes</span>
                                <span className={styles.noteDots} aria-hidden="true" />
                                <span className={styles.noteValue}>{featuredItems.length} specials</span>
                            </div>
                        </div>

                        <div className={styles.introActions}>
                            <Link href="/menu/" className={styles.browseAllLink}>
                                <FontAwesomeIcon icon={faUtensils} className={styles.linkIcon} aria-hidden="true" />
                                <span>Browse all {items.length} items</span>
                            </Link>
                        </div>
                    </div>

                    <div
                        className={styles.carouselCol}
                        role="region"
                        aria-roledescription="carousel"
                        aria-label="Signature Burger Bhau tasting board"
                        onKeyDown={handleKeyDown}
                    >
                        <div className={styles.srLive} aria-live="polite">
                            Dish {safeIndex + 1} of {featuredItems.length}: {activeItem.name}, {getPriceTicket(activeItem)}
                        </div>

                        <div
                            ref={stageRef}
                            className={`${styles.stage} ${isFlipped ? styles.stageFlipped : ""}`}
                            onPointerDown={handlePointerDown}
                            onPointerUp={handlePointerUp}
                            onPointerCancel={handlePointerCancel}
                        >
                            <div className={styles.flipper}>
                                {/* FRONT FACE */}
                                <div
                                    className={`${styles.face} ${styles.faceFront} ${!isFlipped ? styles.faceActive : styles.faceInactive}`}
                                    aria-hidden={isFlipped}
                                    inert={isFlipped ? true : undefined}
                                >
                                    <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                    <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                    <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                    <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                    <div className={styles.planeTop}>
                                        <span className={styles.boardBranch}>{activeItem.category}</span>
                                        <span className={styles.priceTicket}>{getPriceTicket(activeItem)}</span>
                                    </div>

                                    <div className={styles.planePhoto}>
                                        <div className={styles.photoFrame}>
                                            {showDishPhoto ? (
                                                <img
                                                    src={imageSrc}
                                                    alt={`${activeItem.name} at Burger Bhau Kothariya`}
                                                    width={480}
                                                    height={360}
                                                    loading="eager"
                                                    decoding="async"
                                                    draggable={false}
                                                    onDragStart={(e) => e.preventDefault()}
                                                    onError={() => setFailedImgUrl(imageSrc)}
                                                    className={styles.dishImg}
                                                />
                                            ) : (
                                                <div className={styles.photoFallback} aria-hidden="true">
                                                    <FontAwesomeIcon icon={faUtensils} width={32} height={32} />
                                                    <span>Prepared Fresh at Counter</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className={styles.stampRow}>
                                            <PureVegStamp variant="compact" onBoard />
                                            <span className={styles.slideCounter}>
                                                {safeIndex + 1} / {featuredItems.length}
                                            </span>
                                        </div>
                                    </div>

                                    <div className={styles.planeContent}>
                                        <h3 className={styles.dishTitle}>{activeItem.name}</h3>
                                        <p className={styles.dishDesc}>{activeItem.description}</p>
                                    </div>

                                    <div className={styles.planeActions}>
                                        <button
                                            type="button"
                                            onClick={handleFlipToggle}
                                            aria-pressed={isFlipped}
                                            tabIndex={isFlipped ? -1 : 0}
                                            className={styles.flipBtn}
                                        >
                                            <FontAwesomeIcon icon={faRotate} className={styles.btnIcon} aria-hidden="true" />
                                            <span>Tasting notes</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleAddToOrder}
                                            tabIndex={isFlipped ? -1 : 0}
                                            className={styles.orderBtn}
                                        >
                                            <FontAwesomeIcon icon={faPlus} className={styles.btnIcon} aria-hidden="true" />
                                            <span>
                                                {itemCartQty > 0 ? `Add more (${itemCartQty})` : "Add to Order"}
                                            </span>
                                        </button>
                                    </div>
                                </div>

                                {/* BACK FACE */}
                                <div
                                    className={`${styles.face} ${styles.faceBack} ${isFlipped ? styles.faceActive : styles.faceInactive}`}
                                    aria-hidden={!isFlipped}
                                    inert={!isFlipped ? true : undefined}
                                >
                                    <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                    <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                    <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                    <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                    <div className={styles.planeTop}>
                                        <PureVegStamp variant="compact" onBoard />
                                        {getPrepEstimate(activeItem.category) && (
                                            <span className={styles.prepBadge}>
                                                <FontAwesomeIcon icon={faClock} className={styles.btnIcon} aria-hidden="true" />
                                                <span>{getPrepEstimate(activeItem.category)}</span>
                                            </span>
                                        )}
                                    </div>

                                    <div className={styles.backBody}>
                                        <h3 className={styles.dishTitle}>{activeItem.name}</h3>
                                        <p className={styles.backCopy}>{activeItem.description}</p>

                                        <div className={styles.ledgerBox}>
                                            <p className={styles.ledgerTitle}>Counter rate card</p>
                                            <ul className={styles.ledgerList}>
                                                {ledgerVariants.map((variant) => (
                                                    <li key={variant.label} className={styles.ledgerRow}>
                                                        <span className={styles.ledgerLabel}>{variant.label}</span>
                                                        <span className={styles.ledgerDots} aria-hidden="true" />
                                                        <span className={styles.ledgerPrice}>₹{variant.price}</span>
                                                    </li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>

                                    <div className={styles.planeActions}>
                                        <button
                                            type="button"
                                            onClick={handleFlipToggle}
                                            aria-pressed={isFlipped}
                                            tabIndex={!isFlipped ? -1 : 0}
                                            className={styles.flipBtn}
                                        >
                                            <FontAwesomeIcon icon={faRotate} className={styles.btnIcon} aria-hidden="true" />
                                            <span>Back to dish</span>
                                        </button>

                                        <button
                                            type="button"
                                            onClick={handleAddToOrder}
                                            tabIndex={!isFlipped ? -1 : 0}
                                            className={styles.orderBtn}
                                        >
                                            <FontAwesomeIcon icon={faPlus} className={styles.btnIcon} aria-hidden="true" />
                                            <span>
                                                {itemCartQty > 0 ? `Add more (${itemCartQty})` : "Add to Order"}
                                            </span>
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Carousel Controls */}
                        <div className={styles.controlsRow}>
                            <button
                                type="button"
                                onClick={handlePrev}
                                className={styles.navArrowBtn}
                                aria-label="Previous dish on tasting board"
                            >
                                <FontAwesomeIcon icon={faChevronLeft} aria-hidden="true" />
                            </button>

                            <div className={styles.dotsWrap} role="tablist" aria-label="Select featured dish">
                                {featuredItems.map((item, idx) => (
                                    <button
                                        key={item.id}
                                        type="button"
                                        role="tab"
                                        aria-selected={idx === safeIndex}
                                        aria-label={`Show ${item.name}`}
                                        onClick={() => goToSlide(idx)}
                                        className={`${styles.dotBtn} ${idx === safeIndex ? styles.dotBtnActive : ""}`}
                                    >
                                        <span className={styles.dotVisual} aria-hidden="true" />
                                    </button>
                                ))}
                            </div>

                            <button
                                type="button"
                                onClick={handleNext}
                                className={styles.navArrowBtn}
                                aria-label="Next dish on tasting board"
                            >
                                <FontAwesomeIcon icon={faChevronRight} aria-hidden="true" />
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
