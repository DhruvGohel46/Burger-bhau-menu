"use client";

import { useRef } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faClock, faXmark } from "@fortawesome/free-solid-svg-icons";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { STORE } from "@/app/data/storeConfig";
import PureVegStamp from "@/app/components/PureVegStamp";
import styles from "./ItemPreviewModal.module.css";
import type { MenuExtra, MenuItem, MenuVariant } from "@/app/data/menu";

export type ItemPreviewSelection = {
    variantId?: string;
    extras: string[];
};

function formatPrice(p: number) {
    return `₹${p}`;
}

function displayVariantLabel(category: string | undefined, variant: MenuVariant) {
    const cat = (category || "").toLowerCase();

    if (cat === "pizza") {
        if (variant.id === "regular") return "Dine-in";
        if (variant.id === "jumbo") return "Parcel";
    }

    if ((cat === "burger" || cat === "sandwich") && STORE.claims.cheeseVariantLabels.enabled) {
        if (variant.id === "regular") return STORE.claims.cheeseVariantLabels.regularLabel;
        if (variant.id === "jumbo") return STORE.claims.cheeseVariantLabels.cheeseLabel;
    }

    return variant.label;
}

function getPrepTime(item: MenuItem | null) {
    if (!item || !item.category || !STORE.claims.prepTimes.enabled) return undefined;
    const cat = item.category.toLowerCase();
    return STORE.claims.prepTimes.modal[cat] || undefined;
}

export default function ItemPreviewModal({
    open,
    item,
    availableExtras,
    selection,
    onChange,
    onClose,
    onConfirm,
}: {
    open: boolean;
    item: MenuItem | null;
    availableExtras: MenuExtra[];
    selection: ItemPreviewSelection;
    onChange: (next: ItemPreviewSelection) => void;
    onClose: () => void;
    onConfirm: () => void;
}) {
    const sheetRef = useRef<HTMLDivElement>(null);
    const isDialogOpen = Boolean(open && item);
    useFocusTrap(isDialogOpen, sheetRef, onClose);

    const variants: MenuVariant[] = item?.variants ?? [];
    const hasVariants = variants.length > 0;

    const selectedVariant = hasVariants
        ? variants.find((v) => v.id === selection.variantId) ?? variants[0]
        : undefined;

    const extrasTotal = availableExtras
        .filter((e) => selection.extras.includes(e.id))
        .reduce((sum, e) => sum + e.price, 0);

    const basePrice = selectedVariant?.price ?? item?.price ?? 0;
    const total = basePrice + extrasTotal;

    const prep = getPrepTime(item);

    const setVariant = (id: string) => {
        onChange({ ...selection, variantId: id });
    };

    const toggleExtra = (id: string) => {
        const exists = selection.extras.includes(id);
        const nextExtras = exists
            ? selection.extras.filter((x) => x !== id)
            : [...selection.extras, id];
        onChange({ ...selection, extras: nextExtras });
    };

    return (
        <AnimatePresence>
            {isDialogOpen && item && (
                <>
                    {/* Solid Espresso Ink Backdrop */}
                    <motion.div
                        key="preview-backdrop"
                        className={styles.backdrop}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        onClick={onClose}
                    />

                    {/* Accessible Dialog Sheet */}
                    <motion.div
                        ref={sheetRef}
                        key={`preview-sheet-${item.id}`}
                        className={styles.sheet}
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 24 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="item-preview-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <button
                            type="button"
                            className={styles.close}
                            onClick={onClose}
                            aria-label="Close dish preview"
                        >
                            <FontAwesomeIcon icon={faXmark} width={16} height={16} />
                        </button>

                        <div className={styles.grabber} aria-hidden="true">
                            <div className={styles.grabberBar} />
                        </div>

                        {/* Framed Dish Artwork (shown only when real dish photography exists) */}
                        {item.image &&
                            item.image.trim() !== "" &&
                            !item.image.startsWith("/logo-") &&
                            item.image !== "/BURGER-BHAU-logo.webp" &&
                            !item.image.startsWith("/productimage/") && (
                                <div className={styles.heroWrap}>
                                    <div className={styles.hero}>
                                        <Image
                                            src={item.image.trim()}
                                            alt={`${item.name} - Burger Bhau Kothariya`}
                                            fill
                                            sizes="(max-width: 540px) 100vw, 500px"
                                            className={styles.heroImg}
                                            priority
                                        />
                                    </div>
                                </div>
                            )}

                        {/* Modal Body */}
                        <div className={styles.content}>
                            <div className={styles.header}>
                                <div className={styles.badgeRow}>
                                    <PureVegStamp variant="compact" />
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

                                <h2 id="item-preview-modal-title" className={styles.title}>
                                    {item.name}
                                </h2>
                                {item.description ? <p className={styles.desc}>{item.description}</p> : null}

                                {prep ? (
                                    <div className={styles.metaRow}>
                                        <span className={styles.metaPill}>
                                            <FontAwesomeIcon icon={faClock} width={13} height={13} className={styles.metaIcon} />
                                            <span>Freshly prepared in {prep}</span>
                                        </span>
                                    </div>
                                ) : null}
                            </div>

                            {/* Price Variants */}
                            {hasVariants ? (
                                <div className={styles.section}>
                                    <h3 className={styles.sectionTitle}>Choose serving option (Required)</h3>
                                    <div className={styles.chips}>
                                        {variants.map((v) => {
                                            const on = v.id === selectedVariant?.id;
                                            return (
                                                <button
                                                    key={v.id}
                                                    type="button"
                                                    aria-pressed={on}
                                                    className={`${styles.chip} ${on ? styles.chipOn : ""}`}
                                                    onClick={() => setVariant(v.id)}
                                                >
                                                    <span className={styles.chipLeft}>
                                                        <span className={styles.radioDot} aria-hidden="true" />
                                                        <span className={styles.chipLabel}>
                                                            {displayVariantLabel(item.category, v)}
                                                        </span>
                                                    </span>
                                                    <span className={styles.chipPrice}>{formatPrice(v.price)}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}

                            {availableExtras.length > 0 ? (
                                <div className={styles.section}>
                                    <h3 className={styles.sectionTitle}>Optional add-ons</h3>
                                    <div className={styles.chips}>
                                        {availableExtras.map((extra) => {
                                            const on = selection.extras.includes(extra.id);
                                            return (
                                                <button
                                                    key={extra.id}
                                                    type="button"
                                                    aria-pressed={on}
                                                    className={`${styles.chip} ${on ? styles.chipOn : ""}`}
                                                    onClick={() => toggleExtra(extra.id)}
                                                >
                                                    <span className={styles.chipLeft}>
                                                        <span className={styles.radioDot} aria-hidden="true" />
                                                        <span className={styles.chipLabel}>{extra.name}</span>
                                                    </span>
                                                    <span className={styles.chipPrice}>+{formatPrice(extra.price)}</span>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            ) : null}
                        </div>

                        {/* Add to Order CTA */}
                        <div className={styles.footer}>
                            <div className={styles.priceDisplay}>
                                <span className={styles.priceLabel}>Item total</span>
                                <span className={styles.priceAmount}>{formatPrice(total)}</span>
                            </div>
                            <button
                                className={styles.primary}
                                type="button"
                                onClick={onConfirm}
                            >
                                Add to Order — {formatPrice(total)}
                            </button>
                        </div>
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
