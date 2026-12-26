"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faChevronLeft,
    faChevronRight,
    faMinus,
    faPlus,
} from "@fortawesome/free-solid-svg-icons";
import { MenuItem, extras as globalExtras } from "@/app/data/menu";
import { isRealDishPhoto } from "@/app/components/MenuCard";
import { buildCartLineId, useCartStore } from "@/app/store/cartStore";
import { useHasMounted } from "@/lib/useHasMounted";
import styles from "./ProductSlider.module.css";

interface ProductSliderProps {
    categoryId: string;
    categoryName: string;
    items: MenuItem[];
}

const CATEGORY_FALLBACK_FOOD: Record<string, string> = {
    burger: "/food/burger.webp",
    "french-fries": "/food/fries.webp",
    sandwich: "/food/sandwich.webp",
    pizza: "/food/pizza.webp",
    "garlic-bread": "/food/garlic-bread.webp",
};

function getItemImage(item: MenuItem, categoryId: string): string {
    if (item.image && isRealDishPhoto(item.image)) {
        // Prefer pre-optimized local product image if available, else raw image
        if (item.image.startsWith("http")) {
            return `/products/${item.id}-600.webp`;
        }
        return item.image;
    }
    return CATEGORY_FALLBACK_FOOD[categoryId] || "/food/burger.webp";
}

export default function ProductSlider({
    categoryId,
    categoryName,
    items,
}: ProductSliderProps) {
    const hasMounted = useHasMounted();
    const cartItems = useCartStore((s) => s.cartItems);
    const addItem = useCartStore((s) => s.addItem);
    const increaseQty = useCartStore((s) => s.increaseQty);
    const decreaseQty = useCartStore((s) => s.decreaseQty);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);

    const [activeIdx, setActiveIdx] = useState(0);
    const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
    const [animKey, setAnimKey] = useState(0);

    const dragStartX = useRef<number | null>(null);
    const [dragDelta, setDragDelta] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    // Reset slider to index 0 and trigger staggered category-change slide-in
    useEffect(() => {
        setActiveIdx(0);
        setAnimKey((k) => k + 1);
    }, [categoryId]);

    const safeIdx = Math.min(activeIdx, Math.max(0, items.length - 1));
    const activeItem = items[safeIdx];

    const goTo = (idx: number) => {
        if (items.length === 0) return;
        setActiveIdx(Math.max(0, Math.min(items.length - 1, idx)));
    };

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest("button, a")) return;
        dragStartX.current = e.clientX;
        setIsDragging(true);
        setDragDelta(0);
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging || dragStartX.current === null) return;
        setDragDelta(e.clientX - dragStartX.current);
    };

    const handlePointerUp = () => {
        if (!isDragging) return;
        if (Math.abs(dragDelta) > 42) {
            goTo(dragDelta < 0 ? safeIdx + 1 : safeIdx - 1);
        }
        dragStartX.current = null;
        setIsDragging(false);
        setDragDelta(0);
    };

    const selectedVariantForActive = useMemo(() => {
        if (!activeItem?.variants || activeItem.variants.length === 0) return undefined;
        const chosenId = selectedVariants[activeItem.id];
        return (
            activeItem.variants.find((v) => v.id === chosenId) ||
            activeItem.variants[0]
        );
    }, [activeItem, selectedVariants]);

    if (!activeItem) return null;

    const handleAddActive = () => {
        const isExtrasAllowed =
            activeItem.category.toLowerCase() === "burger" ||
            activeItem.category.toLowerCase() === "sandwich";
        const hasExtras = isExtrasAllowed && globalExtras.length > 0;

        if (hasExtras) {
            setPreviewItem(activeItem);
            return;
        }

        const price = selectedVariantForActive
            ? selectedVariantForActive.price
            : activeItem.price ?? 0;

        const lineId = buildCartLineId({
            itemId: activeItem.id,
            variantId: selectedVariantForActive?.id,
        });

        addItem({
            id: lineId,
            itemId: activeItem.id,
            name: activeItem.name,
            price,
            image: getItemImage(activeItem, categoryId),
            variantLabel: selectedVariantForActive?.label,
        });
    };

    const activeLineId = buildCartLineId({
        itemId: activeItem.id,
        variantId: selectedVariantForActive?.id,
    });
    const activeCartLine = hasMounted
        ? cartItems.find((c) => c.id === activeLineId)
        : undefined;
    const activeQty = activeCartLine?.quantity ?? 0;

    // Show prev, active, next cards in the horizontal track
    const visibleOffsets = [-1, 0, 1];

    return (
        <section
            id={`section-${categoryId}`}
            className={styles.sliderSection}
            aria-label={`${categoryName} slider`}
        >
            {/* Position Header + Arrows */}
            <div className={styles.topControls}>
                <button
                    type="button"
                    onClick={() => goTo(safeIdx - 1)}
                    disabled={safeIdx === 0}
                    className={styles.arrowBtn}
                    aria-label="Previous dish"
                >
                    <FontAwesomeIcon icon={faChevronLeft} />
                </button>

                <span className={styles.positionPill} aria-live="polite">
                    {safeIdx + 1} / {items.length}
                </span>

                <button
                    type="button"
                    onClick={() => goTo(safeIdx + 1)}
                    disabled={safeIdx >= items.length - 1}
                    className={styles.arrowBtn}
                    aria-label="Next dish"
                >
                    <FontAwesomeIcon icon={faChevronRight} />
                </button>
            </div>

            {/* Horizontal Drag/Swipe Track */}
            <div
                key={animKey}
                className={styles.trackStage}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
            >
                {visibleOffsets.map((offset) => {
                    const idx = safeIdx + offset;
                    const item = items[idx];
                    if (!item) return null;

                    const isCenter = offset === 0;
                    const cardImg = getItemImage(item, categoryId);
                    const txPercent = offset * 104;
                    const dragPx = isDragging ? dragDelta * 0.45 : 0;
                    const scale = isCenter ? 1 : 0.82;
                    const opacity = isCenter ? 1 : 0.52;

                    const itemVariant =
                        isCenter && selectedVariantForActive
                            ? selectedVariantForActive
                            : item.variants?.[0];
                    const itemPrice = itemVariant ? itemVariant.price : item.price ?? 0;

                    return (
                        <article
                            key={item.id}
                            onClick={() => {
                                if (!isCenter) goTo(idx);
                            }}
                            className={`${styles.slideCard} ${isCenter ? styles.centerCard : styles.sideCard}`}
                            style={{
                                transform: `translate3d(calc(${txPercent}% + ${dragPx.toFixed(1)}px), 0, 0) scale(${scale})`,
                                opacity,
                                zIndex: isCenter ? 4 : 2,
                                transition: isDragging
                                    ? "none"
                                    : "transform 0.38s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.3s ease",
                                animationDelay: `${Math.abs(offset) * 70}ms`,
                            }}
                        >
                            <div className={styles.cardImgWrap}>
                                <img
                                    src={cardImg}
                                    alt={item.name}
                                    width={360}
                                    height={270}
                                    loading={isCenter ? "eager" : "lazy"}
                                    decoding="async"
                                    className={styles.cardImg}
                                    onError={(e) => {
                                        const target = e.currentTarget;
                                        const fallback = CATEGORY_FALLBACK_FOOD[categoryId] || "/food/burger.webp";
                                        if (!target.src.endsWith(fallback)) {
                                            target.src = fallback;
                                        }
                                    }}
                                />
                                <span className={styles.vegDotWrap} aria-label="100% Pure Veg">
                                    <span className={styles.vegDot} />
                                </span>
                            </div>

                            <div className={styles.cardBody}>
                                <div className={styles.titleRow}>
                                    <h3 className={styles.itemTitle}>{item.name}</h3>
                                    <span className={styles.priceText}>₹{itemPrice}</span>
                                </div>

                                {isCenter && (
                                    <>
                                        <p className={styles.itemDesc}>{item.description}</p>

                                        {item.variants && item.variants.length > 0 && (
                                            <div className={styles.variantRow} role="radiogroup" aria-label="Choose option">
                                                {item.variants.map((v) => {
                                                    const isSelected = v.id === selectedVariantForActive?.id;
                                                    return (
                                                        <button
                                                            key={v.id}
                                                            type="button"
                                                            onClick={() =>
                                                                setSelectedVariants((prev) => ({
                                                                    ...prev,
                                                                    [item.id]: v.id,
                                                                }))
                                                            }
                                                            className={`${styles.variantChip} ${isSelected ? styles.variantChipActive : ""}`}
                                                            aria-pressed={isSelected}
                                                        >
                                                            <span>{v.label}</span>
                                                            <strong>₹{v.price}</strong>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}

                                        <div className={styles.actionWrap}>
                                            {activeQty > 0 ? (
                                                <div className={styles.qtyControl}>
                                                    <button
                                                        type="button"
                                                        onClick={() => decreaseQty(activeLineId)}
                                                        className={styles.qtyBtn}
                                                        aria-label={`Decrease quantity of ${item.name}`}
                                                    >
                                                        <FontAwesomeIcon icon={faMinus} />
                                                    </button>
                                                    <span className={styles.qtyValue}>{activeQty} in order</span>
                                                    <button
                                                        type="button"
                                                        onClick={() => increaseQty(activeLineId)}
                                                        className={styles.qtyBtn}
                                                        aria-label={`Increase quantity of ${item.name}`}
                                                    >
                                                        <FontAwesomeIcon icon={faPlus} />
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={handleAddActive}
                                                    className={styles.addBtn}
                                                >
                                                    <FontAwesomeIcon icon={faPlus} className={styles.addIcon} aria-hidden="true" />
                                                    <span>Add to Order · ₹{itemPrice}</span>
                                                </button>
                                            )}
                                        </div>
                                    </>
                                )}
                            </div>
                        </article>
                    );
                })}
            </div>
        </section>
    );
}
