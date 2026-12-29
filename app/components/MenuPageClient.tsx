"use client";

import { useEffect, useState, useRef, useMemo } from "react";
import Link from "next/link";
import { STORE } from "@/app/data/storeConfig";
import { getDynamicCategories, getDynamicMenuItems, MenuItem, MenuCategory } from "@/app/data/menu";
import Header from "@/app/components/Header";
import CategoryNav from "@/app/components/CategoryNav";
import MenuSection from "@/app/components/MenuSection";
import VerticalMenuWheel from "@/app/components/menu/VerticalMenuWheel";
import FloatingCartBar from "@/app/components/FloatingCartBar";
import FloatingActions from "@/app/components/FloatingActions";
import CartDrawer from "@/app/components/CartDrawer";
import GlobalItemPreview from "@/app/components/GlobalItemPreview";
import PureVegStamp from "@/app/components/PureVegStamp";
import styles from "@/app/page.module.css";
import { useCartStore } from "@/app/store/cartStore";
import StoreStatusBadge from "@/app/components/StoreStatusBadge";
import LandingFooter from "@/app/components/landing/LandingFooter";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faSearch, faCamera, faTimes, faList, faCompass } from "@fortawesome/free-solid-svg-icons";

export default function MenuPageClient({
    initialCategories,
    initialItems,
}: {
    initialCategories: MenuCategory[];
    initialItems: MenuItem[];
}) {
    const isCartOpen = useCartStore((s) => s.isCartOpen);
    const setIsCartOpen = useCartStore((s) => s.setIsCartOpen);
    const previewItem = useCartStore((s) => s.previewItem);
    const setPreviewItem = useCartStore((s) => s.setPreviewItem);

    const [allCategories, setAllCategories] = useState<MenuCategory[]>(initialCategories);
    const [allItems, setAllItems] = useState<MenuItem[]>(initialItems);
    const [searchQuery, setSearchQuery] = useState("");
    const [showAllList, setShowAllList] = useState(false);
    const [activeCatIndex, setActiveCatIndex] = useState(0);

    const lastOverlayRef = useRef(false);

    // Silent background refresh for real-time Supabase updates
    useEffect(() => {
        async function refreshMenu() {
            try {
                const cats = await getDynamicCategories();
                const items = await getDynamicMenuItems();
                if (cats && cats.length > 0) setAllCategories(cats);
                if (items && items.length > 0) setAllItems(items);
            } catch {
                // Keep initial static items
            }
        }
        refreshMenu();
    }, []);

    // Handle Mobile Hardware Back Button safely
    useEffect(() => {
        const isAnyOpen = isCartOpen || !!previewItem;
        if (isAnyOpen && !lastOverlayRef.current) {
            try {
                window.history.pushState({ overlay: true }, "");
            } catch {
                // Ignore history error
            }
            lastOverlayRef.current = true;
        } else if (!isAnyOpen) {
            lastOverlayRef.current = false;
        }
    }, [isCartOpen, previewItem]);

    useEffect(() => {
        const handlePopState = () => {
            setIsCartOpen(false);
            setPreviewItem(null);
            lastOverlayRef.current = false;
        };
        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [setIsCartOpen, setPreviewItem]);

    // Group items by category
    const activeCategories = useMemo(() => {
        const categoriesMap = new Map<string, MenuCategory>();
        allCategories.forEach((c) => categoriesMap.set(c.name.trim().toLowerCase(), c));
        allItems.forEach((item) => {
            const catKey = item.category?.trim().toLowerCase();
            if (catKey && !categoriesMap.has(catKey)) {
                const slug = item.category.trim().toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
                categoriesMap.set(catKey, {
                    id: slug,
                    name: item.category.trim(),
                    icon: slug,
                });
            }
        });
        return Array.from(categoriesMap.values());
    }, [allCategories, allItems]);

    const categoriesWithCounts = useMemo(() => {
        return activeCategories
            .map((cat) => ({
                ...cat,
                count: allItems.filter(
                    (it) => it.category?.trim().toLowerCase() === cat.name?.trim().toLowerCase()
                ).length,
            }))
            .filter((cat) => cat.count > 0);
    }, [activeCategories, allItems]);

    // Deep-link support for /menu/#section-pizza etc.
    useEffect(() => {
        if (typeof window === "undefined") return;
        const hash = window.location.hash;
        if (hash && hash.startsWith("#section-")) {
            const targetId = hash.replace("#section-", "");
            const idx = categoriesWithCounts.findIndex((c) => c.id === targetId);
            if (idx >= 0) {
                setActiveCatIndex(idx);
            }
        }
    }, [categoriesWithCounts]);

    const isSearching = searchQuery.trim().length > 0;
    const isListMode = showAllList || isSearching;

    const filteredItems = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return allItems;
        return allItems.filter(
            (item) =>
                item.name.toLowerCase().includes(q) ||
                item.description.toLowerCase().includes(q)
        );
    }, [allItems, searchQuery]);

    const groupedItems = useMemo(() => {
        return activeCategories
            .map((cat) => ({
                ...cat,
                items: filteredItems.filter(
                    (item) => item.category?.trim().toLowerCase() === cat.name?.trim().toLowerCase()
                ),
            }))
            .filter((group) => group.items.length > 0);
    }, [activeCategories, filteredItems]);

    const safeCatIdx = Math.min(activeCatIndex, Math.max(0, categoriesWithCounts.length - 1));
    const currentCategory = categoriesWithCounts[safeCatIdx] || categoriesWithCounts[0];
    const currentCategoryItems = useMemo(() => {
        if (!currentCategory) return [];
        return allItems.filter(
            (it) => it.category?.trim().toLowerCase() === currentCategory.name?.trim().toLowerCase()
        );
    }, [allItems, currentCategory]);

    return (
        <main className={styles.main}>
            {/* Fixed Top Stack */}
            <div className={styles.topFixedStack}>
                <Header />
                {isListMode && <CategoryNav categories={activeCategories} />}
            </div>

            {/* Main Content */}
            <div className={`${styles.content} ${!isListMode ? styles.contentWheelMode : ""}`}>
                {/* Search, See All & Gallery Controls */}
                <div className={styles.searchFixedWrap}>
                    <div className={styles.searchRow}>
                        <div className={styles.searchBox}>
                            <FontAwesomeIcon
                                icon={faSearch}
                                width={16}
                                height={16}
                                className={styles.searchIcon}
                            />
                            <input
                                type="text"
                                placeholder="Search menu"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={styles.searchInput}
                                aria-label="Search menu"
                            />
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className={styles.searchClear}
                                    aria-label="Clear search"
                                >
                                    <FontAwesomeIcon icon={faTimes} />
                                </button>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setShowAllList((prev) => !prev)}
                            className={styles.galleryBtn}
                            aria-pressed={showAllList}
                        >
                            <span className={styles.galleryIconWrap} aria-hidden="true">
                                <FontAwesomeIcon icon={showAllList ? faCompass : faList} />
                            </span>
                            <span className={styles.galleryText}>
                                {showAllList ? "Wheel view" : "See all"}
                            </span>
                        </button>

                        <Link
                            href="/gallery/"
                            className={styles.galleryBtn}
                            aria-label="Explore Photo Gallery"
                        >
                            <span className={styles.galleryIconWrap} aria-hidden="true">
                                <FontAwesomeIcon icon={faCamera} />
                            </span>
                            <span className={styles.galleryText}>Gallery</span>
                        </Link>
                    </div>
                </div>

                {/* Crawlable category anchor links for SEO */}
                <nav className="sr-only" aria-label="Category links">
                    {activeCategories.map((c) => (
                        <a key={`seo-${c.id}`} href={`#section-${c.id}`}>
                            {c.name}
                        </a>
                    ))}
                </nav>

                {/* Primary View: Wheel + Product Slider OR Simple List */}
                {isListMode ? (
                    groupedItems.length === 0 ? (
                        <div className={styles.emptySearch}>
                            <h2 className={styles.emptySearchTitle}>No items found</h2>
                            <p className={styles.emptySearchText}>
                                Try searching for another dish on the menu.
                            </p>
                            {searchQuery && (
                                <button
                                    type="button"
                                    onClick={() => setSearchQuery("")}
                                    className={styles.emptySearchBtn}
                                >
                                    Reset search
                                </button>
                            )}
                        </div>
                    ) : (
                        groupedItems.map((group, index) => (
                            <MenuSection key={group.id} category={group} items={group.items} index={index} />
                        ))
                    )
                ) : (
                    currentCategory && (
                        <VerticalMenuWheel
                            categories={categoriesWithCounts}
                            activeCatIndex={safeCatIdx}
                            onSelectCategory={setActiveCatIndex}
                            items={currentCategoryItems}
                        />
                    )
                )}

                {/* Browse by type internal linking */}
                <section className={styles.browseTypeBand} aria-labelledby="browse-type-heading">
                    <div className={styles.browseTypeInner}>
                        <h2 id="browse-type-heading" className={styles.browseTypeHeading}>
                            Browse by type
                        </h2>
                        <div className={styles.browseTypeLinks}>
                            <Link href="/burgers-in-rajkot/" className={styles.browseTypePill}>
                                Pure Veg Burgers in Rajkot
                            </Link>
                            <Link href="/pizza-in-rajkot/" className={styles.browseTypePill}>
                                7-inch &amp; Cheese Burst Pizza
                            </Link>
                            <Link href="/pure-veg-fast-food-rajkot/" className={styles.browseTypePill}>
                                Pure Veg Fast Food on Rolex Road
                            </Link>
                            <Link href="/visit/" className={styles.browseTypePill}>
                                Visit &amp; 3 km Delivery Info
                            </Link>
                        </div>
                    </div>
                </section>

                {/* Featured Photo Gallery Teaser */}
                <section className={styles.galleryTeaser} aria-labelledby="menu-gallery-teaser-heading">
                    <div className={styles.galleryTeaserInner}>
                        <div>
                            <h2 id="menu-gallery-teaser-heading" className={styles.galleryTeaserTitle}>
                                <FontAwesomeIcon icon={faCamera} className={styles.galleryTeaserIcon} aria-hidden="true" />
                                <span>Photo Gallery</span>
                            </h2>
                            <p className={styles.galleryTeaserLead}>
                                Real photos of our burgers, kitchen and store in Kothariya
                            </p>
                        </div>
                        <Link href="/gallery/" className={styles.galleryTeaserBtn}>
                            Explore Gallery
                        </Link>
                    </div>
                </section>

                {/* Kitchen Ledger Info Box moved to the very bottom */}
                <div className={styles.menuHeroBanner}>
                    <div className={styles.menuSignboardTop}>
                        <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                        <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                        <div className={styles.signboardTopInner}>
                            <span className={styles.signboardLabel}>Kothariya Parlour Kitchen Ledger</span>
                            <PureVegStamp variant="compact" onBoard />
                        </div>
                    </div>
                    <div className={styles.menuHeroBody}>
                        <div className={styles.menuBreadcrumbRow}>
                            <nav aria-label="Breadcrumb" className={styles.breadcrumbNav}>
                                <Link href="/" className={styles.breadcrumbHome}>
                                    Home
                                </Link>
                                <span className={styles.breadcrumbSep} aria-hidden="true">/</span>
                                <span className={styles.breadcrumbCurrent}>Full Menu</span>
                            </nav>
                            <StoreStatusBadge />
                        </div>
                        <div className={styles.menuHeroText}>
                            <div className={styles.menuHeroTitleRow}>
                                <h1 className={styles.menuHeroTitle}>Our Kitchen Menu</h1>
                                <span className={styles.menuHeroCount}>{allItems.length} pure veg items</span>
                            </div>
                            <p className={styles.menuHeroLead}>
                                100% Pure Vegetarian street-style burgers, 7-inch pizzas, loaded fries, grilled sandwiches, and garlic bread prepared fresh on order at Beside Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya, Rajkot 360004. Open daily 11:00 AM to 11:00 PM IST.
                            </p>
                            <div className={styles.menuHeroBadges}>
                                <span className={styles.menuHeroBadge}>Made Fresh on Order</span>
                                <span className={styles.menuHeroBadge}>Last updated: {STORE.menuLastUpdated}</span>
                                <span className={styles.menuHeroBadge}>Call +91 95589 41555</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <LandingFooter />
            <FloatingActions />
            <FloatingCartBar />
            <CartDrawer />
            <GlobalItemPreview />
        </main>
    );
}
