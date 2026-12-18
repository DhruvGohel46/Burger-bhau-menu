"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMinus, faPlus, faUtensils } from "@fortawesome/free-solid-svg-icons";
import { MenuItem, extras as globalExtras, getDynamicMenuItems } from "@/app/data/menu";
import { isRealDishPhoto } from "@/app/components/MenuCard";
import { STORE } from "@/app/data/storeConfig";
import { buildCartLineId, useCartStore } from "@/app/store/cartStore";
import { useHasMounted } from "@/lib/useHasMounted";
import { trackEvent } from "@/lib/analytics";
import { supabase } from "@/lib/supabase";
import PureVegStamp from "@/app/components/PureVegStamp";
import styles from "./MostLovedSection.module.css";

interface MostLovedProps {
    items: MenuItem[];
}

const CATEGORY_TABS = [
    { id: "all", label: "All Specials" },
    { id: "Burger", label: "Burgers" },
    { id: "French Fries", label: "Fries" },
    { id: "Sandwich", label: "Sandwiches" },
    { id: "Pizza", label: "Pizza" },
    { id: "Garlic Bread", label: "Garlic Bread" },
] as const;

export default function MostLovedSection({ items }: MostLovedProps) {
    const hasMounted = useHasMounted();
    const cartItems = useCartStore((s) => s.cartItems);
    const addItem = useCartStore((s) => s.addItem);
    const decreaseQty = useCartStore((s) => s.decreaseQty);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);

    const [highlightedIds, setHighlightedIds] = useState<string[]>(STORE.highlightedItems);
    const [allItems, setAllItems] = useState<MenuItem[]>(items);
    const [activeTab, setActiveTab] = useState<string>("all");
    const [isNetlifyHost, setIsNetlifyHost] = useState(false);
    const [failedProxyUrls, setFailedProxyUrls] = useState<Record<string, true>>({});
    const [failedDirectUrls, setFailedDirectUrls] = useState<Record<string, true>>({});

    useEffect(() => {
        if (typeof window !== "undefined") {
            const host = window.location.hostname;
            setIsNetlifyHost(host.includes("netlify") || host.includes("burgerbhaukothariya.in"));
        }

        async function fetchAdminHighlights() {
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
                // Ignore and check localStorage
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
                // Keep default
            }

            try {
                const dynamicItems = await getDynamicMenuItems();
                if (dynamicItems && dynamicItems.length > 0) {
                    setAllItems(dynamicItems);
                }
            } catch {
                // Keep initial items
            }
        }
        fetchAdminHighlights();
    }, []);

    const highlighted = highlightedIds
        .map((id) => allItems.find((item) => item.id === id))
        .filter((item): item is MenuItem => Boolean(item));

    const specialsList = highlighted.length >= 2 ? highlighted : allItems.slice(0, 8);
    const displayItems =
        activeTab === "all"
            ? specialsList
            : allItems.filter((item) => item.category?.toLowerCase() === activeTab.toLowerCase());

    const handleAddAction = (item: MenuItem) => {
        const hasVariants = (item.variants?.length ?? 0) > 0;
        const isExtrasAllowed =
            item.category.toLowerCase() === "burger" ||
            item.category.toLowerCase() === "sandwich";
        const allowedExtras = isExtrasAllowed ? globalExtras : [];

        trackEvent("menu_item_add_click", { item_name: item.name, source: "most_loved" });

        if (hasVariants || allowedExtras.length > 0) {
            setPreviewItem(item);
            return;
        }

        const imageSrc = isRealDishPhoto(item.image) ? item.image.trim() : "";
        const lineId = buildCartLineId({ itemId: item.id });
        addItem({
            id: lineId,
            itemId: item.id,
            name: item.name,
            price: item.price ?? 0,
            image: imageSrc,
        });
    };

    const handleDecreaseAction = (itemId: string) => {
        const firstLine = useCartStore.getState().cartItems.find((c) => c.itemId === itemId);
        if (firstLine) {
            decreaseQty(firstLine.id);
        }
    };

    return (
        <section id="house-specials" className={styles.section} aria-labelledby="most-loved-heading">
            <div className={styles.container}>
                <div className={styles.headBlock}>
                    <div>
                        <h2 id="most-loved-heading" className={styles.title}>
                            Most loved in Kothariya
                        </h2>
                        <p className={styles.lead}>
                            Regulars&apos; top picks across burgers, fries, pizza and sandwiches.
                        </p>
                    </div>
                    <Link
                        href="/menu/"
                        onClick={() => trackEvent("menu_viewed", { source: "most_loved_header" })}
                        className={styles.viewAllLink}
                    >
                        <span>View full menu</span>
                    </Link>
                </div>

                {/* Category Filter Tabs */}
                <div className={styles.tabsRow} role="tablist" aria-label="Filter house specials by category">
                    {CATEGORY_TABS.map((tab) => {
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => setActiveTab(tab.id)}
                                className={`${styles.tabBtn} ${isActive ? styles.tabBtnActive : ""}`}
                            >
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* Cards Grid */}
                <div className={styles.grid}>
                    {displayItems.map((item) => {
                        const priceText =
                            item.variants && item.variants.length > 0
                                ? `₹${Math.min(...item.variants.map((v) => v.price))} / ₹${Math.max(...item.variants.map((v) => v.price))}`
                                : `₹${item.price ?? 0}`;

                        const hasRealPhoto = isRealDishPhoto(item.image);
                        const rawImg = hasRealPhoto ? item.image.trim() : "";
                        const isRemote = rawImg.startsWith("http");
                        const proxyFailed = Boolean(rawImg && failedProxyUrls[rawImg]);
                        const directFailed = Boolean(rawImg && failedDirectUrls[rawImg]);
                        const useNetlifyCdn = isRemote && isNetlifyHost && !proxyFailed;
                        const optimizedSrc = useNetlifyCdn
                            ? `/.netlify/images?url=${encodeURIComponent(rawImg)}&w=400&q=75&fm=webp`
                            : rawImg;
                        const optimizedSrcSet = useNetlifyCdn
                            ? `/.netlify/images?url=${encodeURIComponent(rawImg)}&w=260&q=75&fm=webp 260w, /.netlify/images?url=${encodeURIComponent(rawImg)}&w=400&q=75&fm=webp 400w, /.netlify/images?url=${encodeURIComponent(rawImg)}&w=600&q=75&fm=webp 600w`
                            : undefined;

                        const cartQty = hasMounted
                            ? cartItems
                                  .filter((c) => c.itemId === item.id)
                                  .reduce((sum, c) => sum + c.quantity, 0)
                            : 0;

                        return (
                            <article key={item.id} className={styles.card}>
                                <div className={styles.imageWrap}>
                                    {hasRealPhoto && !directFailed ? (
                                        <img
                                            src={optimizedSrc}
                                            srcSet={optimizedSrcSet}
                                            sizes="(max-width: 600px) 50vw, (max-width: 1024px) 33vw, 25vw"
                                            alt={`${item.name} at Burger Bhau Kothariya`}
                                            width={300}
                                            height={225}
                                            loading="lazy"
                                            decoding="async"
                                            className={styles.cardImg}
                                            onError={() => {
                                                if (useNetlifyCdn) {
                                                    setFailedProxyUrls((prev) => ({ ...prev, [rawImg]: true }));
                                                } else if (rawImg) {
                                                    setFailedDirectUrls((prev) => ({ ...prev, [rawImg]: true }));
                                                }
                                            }}
                                        />
                                    ) : (
                                        <div className={styles.imageFallback} aria-hidden="true">
                                            <FontAwesomeIcon icon={faUtensils} width={28} height={28} />
                                        </div>
                                    )}
                                    <span className={styles.categoryBadge}>{item.category}</span>
                                </div>

                                <div className={styles.cardBody}>
                                    <div className={styles.stampRow}>
                                        <PureVegStamp variant="compact" label="Pure Veg" />
                                    </div>

                                    {/* Dotted bill-ledger price leader */}
                                    <div className={styles.ledgerRow}>
                                        <h3 className={styles.itemName}>{item.name}</h3>
                                        <span className={styles.ledgerDots} aria-hidden="true" />
                                        <span className={styles.price}>{priceText}</span>
                                    </div>

                                    <p className={styles.itemDesc}>{item.description}</p>

                                    <div className={styles.cardFooter}>
                                        {cartQty === 0 ? (
                                            <button
                                                type="button"
                                                onClick={() => handleAddAction(item)}
                                                className={styles.addBtn}
                                                aria-label={`Add ${item.name} to cart`}
                                            >
                                                <FontAwesomeIcon icon={faPlus} className={styles.btnIcon} aria-hidden="true" />
                                                <span>Add</span>
                                            </button>
                                        ) : (
                                            <div className={styles.qtyControl} role="group" aria-label={`Quantity for ${item.name}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDecreaseAction(item.id)}
                                                    className={styles.qtyBtn}
                                                    aria-label={`Decrease quantity of ${item.name}`}
                                                >
                                                    <FontAwesomeIcon icon={faMinus} className={styles.btnIcon} aria-hidden="true" />
                                                </button>
                                                <span className={styles.qtyVal}>{cartQty}</span>
                                                <button
                                                    type="button"
                                                    onClick={() => handleAddAction(item)}
                                                    className={styles.qtyBtn}
                                                    aria-label={`Increase quantity of ${item.name}`}
                                                >
                                                    <FontAwesomeIcon icon={faPlus} className={styles.btnIcon} aria-hidden="true" />
                                                </button>
                                            </div>
                                        )}

                                        <Link
                                            href={`/menu/#${item.id}`}
                                            onClick={() =>
                                                trackEvent("menu_item_click", {
                                                    item_name: item.name,
                                                    source: "most_loved",
                                                })
                                            }
                                            className={styles.orderLink}
                                        >
                                            Details
                                        </Link>
                                    </div>
                                </div>
                            </article>
                        );
                    })}
                </div>

                <div className={styles.bottomCta}>
                    <Link
                        href="/menu/"
                        onClick={() => trackEvent("menu_viewed", { source: "most_loved_footer" })}
                        className={styles.fullMenuBtn}
                    >
                        <span>Explore full menu with 40+ items</span>
                    </Link>
                </div>
            </div>
        </section>
    );
}
