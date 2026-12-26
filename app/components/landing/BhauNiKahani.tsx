"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight, faBagShopping, faCheck } from "@fortawesome/free-solid-svg-icons";
import { MenuItem, getDynamicMenuItems } from "@/app/data/menu";
import { STORE } from "@/app/data/storeConfig";
import { buildCartLineId, useCartStore } from "@/app/store/cartStore";
import { supabase } from "@/lib/supabase";
import { trackEvent } from "@/lib/analytics";
import styles from "./BhauNiKahani.module.css";

interface BhauNiKahaniProps {
    items: MenuItem[];
}

interface StoryMeta {
    opening: string;
    inside: string;
    taste: string;
    cutout400: string;
    cutout720: string;
}

const STORY_CONTENT: Record<string, StoryMeta> = {
    "burger-bhau-special": {
        opening: "Double bhukh no ek j upaay!",
        inside: "Two crispy aloo tikki patties, melted cheese, and house special sauce on an open bun.",
        taste: "Hearty, cheesy, and filling from the first bite to the last.",
        cutout400: "/food/star-bhau-special-400.webp",
        cutout720: "/food/star-bhau-special.webp",
    },
    "burger-tandoori-tadka": {
        opening: "Saanj padi, bhukh laagi?",
        inside: "A tandoori masala patty, creamy tadka sauce, and fresh veggies in a soft bun.",
        taste: "Smoky, desi, and warm.",
        cutout400: "/food/burger-400.webp",
        cutout720: "/food/burger.webp",
    },
    "burger-korean": {
        opening: "Thodu spicy, thodu sweet — mood banavi de!",
        inside: "A crisp veg patty coated in spicy-sweet Korean-style sauce with fresh lettuce and crunchy veggies.",
        taste: "Bold, saucy, and crisp in every bite.",
        cutout400: "/food/star-korean-400.webp",
        cutout720: "/food/star-korean.webp",
    },
    "fries-loaded": {
        opening: "Friends sathe beshi ne khava ni maja!",
        inside: "Crispy golden fries topped generously with creamy sauces and melted cheese.",
        taste: "Warm, rich, and crunchy street-style comfort.",
        cutout400: "/food/fries-400.webp",
        cutout720: "/food/fries.webp",
    },
    "pizza-cheese-burst": {
        opening: "Cheese lovers mate aavi gayu che real treat!",
        inside: "A crisp 7-inch crust filled with molten cheese inside and topped with extra mozzarella.",
        taste: "Creamy, stretchy, and deeply cheesy.",
        cutout400: "/food/pizza-400.webp",
        cutout720: "/food/pizza.webp",
    },
    "sandwich-indori-jumbo": {
        opening: "Full plate jovo chhe? Aa try karo!",
        inside: "Three layers of crunchy toast packed with spicy Indori-style filling and soft paneer.",
        taste: "Bold masala crunch with a rich, satisfying bite.",
        cutout400: "/food/sandwich-400.webp",
        cutout720: "/food/sandwich.webp",
    },
    "garlic-cheesy-7": {
        opening: "Garam garam toast ane saat cheese no jaadu!",
        inside: "Toasted garlic bread loaded with a rich seven-cheese blend.",
        taste: "Buttery, garlicky, and crisp around the edges.",
        cutout400: "/food/garlic-bread-400.webp",
        cutout720: "/food/garlic-bread.webp",
    },
    "burger-african-peri-peri": {
        opening: "Teekhu pasand che? Ahiya aavo!",
        inside: "A crisp veg patty layered with fiery peri peri seasoning and fresh vegetables.",
        taste: "Tangy, zesty, and full of heat.",
        cutout400: "/food/star-peri-peri-400.webp",
        cutout720: "/food/star-peri-peri.webp",
    },
};

function formatPriceLabel(item: MenuItem): string {
    if (item.variants && item.variants.length > 0) {
        const prices = item.variants.map((v) => v.price);
        const min = Math.min(...prices);
        const max = Math.max(...prices);
        return min === max ? `₹${min}` : `₹${min} / ₹${max}`;
    }
    return `₹${item.price ?? 0}`;
}

export default function BhauNiKahani({ items }: BhauNiKahaniProps) {
    const addItem = useCartStore((s) => s.addItem);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);

    const [highlightedIds, setHighlightedIds] = useState<string[]>(STORE.highlightedItems);
    const [allItems, setAllItems] = useState<MenuItem[]>(items);
    const [addedId, setAddedId] = useState<string | null>(null);

    useEffect(() => {
        async function syncHighlights() {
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
                // keep default
            }
            try {
                const dynamic = await getDynamicMenuItems();
                if (dynamic && dynamic.length > 0) {
                    setAllItems(dynamic);
                }
            } catch {
                // keep initial
            }
        }
        syncHighlights();
    }, []);

    const starItems = useMemo(() => {
        const picked = highlightedIds
            .map((id) => allItems.find((it) => it.id === id))
            .filter((it): it is MenuItem => Boolean(it));
        return picked.length >= 2 ? picked : allItems.slice(0, 8);
    }, [highlightedIds, allItems]);

    const pairs = useMemo(() => {
        const list: { left: MenuItem; right?: MenuItem; startIdx: number }[] = [];
        for (let i = 0; i < starItems.length; i += 2) {
            list.push({ left: starItems[i], right: starItems[i + 1], startIdx: i });
        }
        return list;
    }, [starItems]);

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

    const renderProductCard = (item: MenuItem, index: number) => {
        const meta = STORY_CONTENT[item.id];
        const img400 = meta?.cutout400 || `/products/${item.id}-400.webp`;
        const img720 = meta?.cutout720 || `/products/${item.id}-600.webp`;
        const priceLabel = formatPriceLabel(item);
        const isAdded = addedId === item.id;
        const floatVariant = index % 2 === 0 ? styles.zeroGFloatA : styles.zeroGFloatB;

        return (
            <div className={styles.productCard}>
                <div className={styles.cutoutStage}>
                    <div
                        className={`${styles.floatWrap} ${floatVariant}`}
                        style={{ animationDelay: `${(index % 4) * -1.1}s` }}
                    >
                        <img
                            src={img720}
                            srcSet={`${img400} 400w, ${img720} 720w`}
                            sizes="(max-width: 767px) 78vw, 26vw"
                            alt={`${item.name} at Burger Bhau Kothariya`}
                            width={400}
                            height={300}
                            loading="lazy"
                            decoding="async"
                            className={styles.cutoutImg}
                            onError={(e) => {
                                const target = e.currentTarget;
                                if (!target.src.endsWith("/logo-120.webp")) {
                                    target.srcset = "";
                                    target.src = "/logo-120.webp";
                                }
                            }}
                        />
                    </div>
                    <div
                        className={styles.zeroGShadow}
                        style={{ animationDelay: `${(index % 4) * -1.1}s` }}
                        aria-hidden="true"
                    />
                    <span className={styles.sideTag}>#{index + 1}</span>
                </div>

                <div className={styles.cardFooter}>
                    <div className={styles.titlePriceRow}>
                        <h3 className={styles.itemName}>{item.name}</h3>
                        <span className={styles.priceBadge}>{priceLabel}</span>
                    </div>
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
        );
    };

    const renderMiddleStory = (item: MenuItem, num: number) => {
        const meta = STORY_CONTENT[item.id] ?? {
            opening: "Garam garam, seedhu counter par thi!",
            inside: item.description,
            taste: "Freshly prepared with house sauces and crisp toppings.",
        };

        return (
            <div className={styles.storyEntry}>
                <div className={styles.storyHeader}>
                    <span className={styles.storyIndex}>{num} / {starItems.length}</span>
                    <span className={styles.storyLabel}>{item.name}</span>
                </div>
                <p className={styles.openingLine}>{meta.opening}</p>
                <p className={styles.insideLine}>{meta.inside}</p>
                <p className={styles.tasteLine}>{meta.taste}</p>
            </div>
        );
    };

    return (
        <section id="bhau-ni-kahani" className={styles.section} aria-labelledby="kahani-heading">
            <div className={styles.container}>
                {/* Section Header in warm cream theme */}
                <div className={styles.headBlock}>
                    <div>
                        <span className={styles.eyebrow}>House Specials</span>
                        <h2 id="kahani-heading" className={styles.sectionTitle}>
                            Bhau ni Kahani
                        </h2>
                        <p className={styles.sectionLead}>
                            Our regulars&apos; top 8 favourites — floating fresh with their own story.
                        </p>
                    </div>
                    <Link
                        href="/menu/"
                        onClick={() => trackEvent("menu_viewed", { source: "bhau_ni_kahani_header" })}
                        className={styles.skipLink}
                    >
                        <span>Full menu</span>
                        <FontAwesomeIcon icon={faArrowRight} className={styles.btnIcon} aria-hidden="true" />
                    </Link>
                </div>

                {/* Paired Rows: 2 zero-gravity floating cutouts + middle description */}
                <div className={styles.pairsList}>
                    {pairs.map((pair) => (
                        <div key={pair.left.id} className={styles.pairRow}>
                            <div className={styles.leftCol}>
                                {renderProductCard(pair.left, pair.startIdx)}
                            </div>

                            <div className={styles.middleCol}>
                                {renderMiddleStory(pair.left, pair.startIdx + 1)}
                                {pair.right && (
                                    <>
                                        <div className={styles.storyDivider} aria-hidden="true" />
                                        {renderMiddleStory(pair.right, pair.startIdx + 2)}
                                    </>
                                )}
                            </div>

                            {pair.right && (
                                <div className={styles.rightCol}>
                                    {renderProductCard(pair.right, pair.startIdx + 1)}
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}
