"use client";

import Image from "next/image";
import { MenuItem, extras as globalExtras } from "@/app/data/menu";
import { buildCartLineId, useCartStore } from "@/app/store/cartStore";
import { useHasMounted } from "@/lib/useHasMounted";
import styles from "./MenuCard.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBoxOpen,
    faBreadSlice,
    faBurger,
    faMinus,
    faPizzaSlice,
    faPlus,
    faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import { useEffect, useMemo, useState } from "react";

function categoryPlaceholderIcon(category: string) {
    switch (category.trim().toLowerCase()) {
        case "burger":
            return faBurger;
        case "pizza":
            return faPizzaSlice;
        case "garlic bread":
            return faBreadSlice;
        case "french fries":
            return faBoxOpen;
        default:
            return faUtensils;
    }
}

export function isRealDishPhoto(image?: string | null): boolean {
    if (!image) return false;
    const trimmed = image.trim();
    return (
        trimmed !== "" &&
        !trimmed.startsWith("/productimage/") &&
        !trimmed.startsWith("/logo-") &&
        trimmed !== "/BURGER-BHAU-logo.webp"
    );
}

export default function MenuCard({ item }: { item: MenuItem }) {
    const hasMounted = useHasMounted();
    const cartItems = useCartStore((s) => s.cartItems);
    const addItem = useCartStore((s) => s.addItem);
    const increaseQty = useCartStore((s) => s.increaseQty);
    const decreaseQty = useCartStore((s) => s.decreaseQty);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);

    const matchingLines = cartItems.filter((c) => c.itemId === item.id);
    const cartQtyForItem = matchingLines.reduce((sum, c) => sum + c.quantity, 0);
    const displayQty = hasMounted ? cartQtyForItem : 0;

    const hasVariants = (item.variants?.length ?? 0) > 0;
    const hasRealPhoto = isRealDishPhoto(item.image);
    const imageSrc = hasRealPhoto ? item.image.trim() : "";
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
        setImgFailed(false);
    }, [imageSrc]);

    const isExtrasAllowed = item.category.toLowerCase() === "burger" || item.category.toLowerCase() === "sandwich";
    const allowedExtras = isExtrasAllowed ? globalExtras : [];
    const hasOptions = hasVariants || allowedExtras.length > 0;

    const priceLabel = useMemo(() => {
        if (hasVariants && item.variants) {
            const prices = item.variants.map((v) => v.price);
            const min = Math.min(...prices);
            const max = Math.max(...prices);
            return min === max ? `₹${min}` : `₹${min} / ₹${max}`;
        }
        return `₹${item.price ?? 0}`;
    }, [hasVariants, item.price, item.variants]);

    const handleAdd = () => {
        if (hasOptions) {
            setPreviewItem(item);
            return;
        }

        const lineId = buildCartLineId({
            itemId: item.id,
        });

        addItem({
            id: lineId,
            itemId: item.id,
            name: item.name,
            price: item.price ?? 0,
            image: imageSrc,
        });
    };

    const handleOpenPreview = () => {
        setPreviewItem(item);
    };

    return (
        <div
            id={item.id}
            className={styles.card}
            role="button"
            tabIndex={0}
            aria-label={`View ${item.name} details`}
            onClick={handleOpenPreview}
            onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleOpenPreview();
                }
            }}
        >
            {/* 1. Left Section: Real Dish Photography or Category Dish Emblem */}
            <div className={styles.imageWrap}>
                {hasRealPhoto && !imgFailed ? (
                    <Image
                        src={imageSrc}
                        alt={`${item.name} - Burger Bhau Kothariya`}
                        width={76}
                        height={76}
                        loading="lazy"
                        style={{ objectFit: "cover" }}
                        onError={() => setImgFailed(true)}
                    />
                ) : (
                    <div className={styles.imagePlaceholder} aria-hidden="true">
                        <FontAwesomeIcon
                            icon={categoryPlaceholderIcon(item.category)}
                            width={20}
                            height={20}
                            className={styles.placeholderIcon}
                        />
                        <span className={styles.placeholderLabel}>Kitchen Dish</span>
                    </div>
                )}
            </div>

            {/* 2. Right Body: Ledger Title + Dotted Leader + Price, Description, Actions */}
            <div className={styles.body}>
                {(item.is_bestseller || item.is_recommended || item.is_new || item.is_popular) && (
                    <div className={styles.tagRow}>
                        {item.is_bestseller && (
                            <span className={`${styles.tag} ${styles.tagAccent}`}>Bestseller</span>
                        )}
                        {item.is_recommended && (
                            <span className={styles.tag}>Recommended</span>
                        )}
                        {item.is_new && (
                            <span className={styles.tag}>New</span>
                        )}
                        {item.is_popular && (
                            <span className={styles.tag}>Popular</span>
                        )}
                    </div>
                )}

                <div className={styles.titleLedgerRow}>
                    <h3 className={styles.title}>{item.name}</h3>
                    <span className={styles.leaderLine} aria-hidden="true" />
                    <span className={styles.price}>{priceLabel}</span>
                </div>

                <p className={styles.desc}>{item.description}</p>

                <div className={styles.bottomRow}>
                    <span className={styles.variantHint}>
                        {hasOptions ? "Choose option to add" : "Pure Veg"}
                    </span>

                    {displayQty === 0 ? (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                handleAdd();
                            }}
                            className={styles.addButton}
                            aria-label={hasOptions ? `Choose options to add ${item.name} to cart` : `Add ${item.name} to cart`}
                        >
                            + Add
                        </button>
                    ) : (
                        <div className={styles.qty}>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const firstLine = matchingLines[0];
                                    if (firstLine) decreaseQty(firstLine.id);
                                }}
                                className={styles.qtyBtn}
                                aria-label={`Decrease quantity of ${item.name}`}
                            >
                                <FontAwesomeIcon icon={faMinus} width={12} height={12} />
                            </button>
                            <span className={styles.qtyVal}>{displayQty}</span>
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const firstLine = matchingLines[0];
                                    if (firstLine) {
                                        increaseQty(firstLine.id);
                                    } else {
                                        handleAdd();
                                    }
                                }}
                                className={styles.qtyBtn}
                                aria-label={`Increase quantity of ${item.name}`}
                            >
                                <FontAwesomeIcon icon={faPlus} width={12} height={12} />
                            </button>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
