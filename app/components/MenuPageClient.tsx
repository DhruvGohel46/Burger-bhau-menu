"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { STORE } from "@/app/data/storeConfig";
import { getDynamicCategories, getDynamicMenuItems, MenuItem, MenuCategory } from "@/app/data/menu";
import Header from "@/app/components/Header";
import CategoryNav from "@/app/components/CategoryNav";
import MenuSection from "@/app/components/MenuSection";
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
import { faSearch, faCamera, faTimes } from "@fortawesome/free-solid-svg-icons";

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

    // Initialized from build-time SSR server props
    const [allCategories, setAllCategories] = useState<MenuCategory[]>(initialCategories);
    const [allItems, setAllItems] = useState<MenuItem[]>(initialItems);
    const [searchQuery, setSearchQuery] = useState("");

    // Refs to track previous overlay states
    const lastOverlayRef = useRef(false);

    // Silent background refresh for real-time Supabase updates without blocking initial static render
    useEffect(() => {
        async function refreshMenu() {
            try {
                const cats = await getDynamicCategories();
                const items = await getDynamicMenuItems();
                if (cats && cats.length > 0) setAllCategories(cats);
                if (items && items.length > 0) setAllItems(items);
            } catch {
                // Ignore refresh errors, initial static items are already rendered
            }
        }
        refreshMenu();
    }, []);

    // Handle Mobile Hardware Back Button safely without triggering programmatic router conflicts
    useEffect(() => {
        const isAnyOpen = isCartOpen || !!previewItem;
        if (isAnyOpen && !lastOverlayRef.current) {
            try {
                window.history.pushState({ overlay: true }, "");
            } catch {
                // Ignore history error in restricted environments
            }
            lastOverlayRef.current = true;
        } else if (!isAnyOpen) {
            lastOverlayRef.current = false;
        }
    }, [isCartOpen, previewItem]);

    // Listener for hardware back button popstate
    useEffect(() => {
        const handlePopState = () => {
            setIsCartOpen(false);
            setPreviewItem(null);
            lastOverlayRef.current = false;
        };

        window.addEventListener("popstate", handlePopState);
        return () => window.removeEventListener("popstate", handlePopState);
    }, [setIsCartOpen, setPreviewItem]);

    // Filter items based on Search Query
    const filteredItems = allItems.filter((item) => {
        return (
            item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.description.toLowerCase().includes(searchQuery.toLowerCase())
        );
    });

    // Group items by category (case-insensitive & trimmed)
    const categoriesMap = new Map<string, MenuCategory>();
    allCategories.forEach((c) => categoriesMap.set(c.name.trim().toLowerCase(), c));

    // Ensure any category attached to items is recognized
    allItems.forEach((item) => {
        const catKey = item.category?.trim().toLowerCase();
        if (catKey && !categoriesMap.has(catKey)) {
            categoriesMap.set(catKey, {
                id: item.category.trim().toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
                name: item.category.trim(),
                icon: item.category.trim().toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, ""),
            });
        }
    });

    const activeCategories = Array.from(categoriesMap.values());

    const groupedItems = activeCategories
        .map((cat) => ({
            ...cat,
            items: filteredItems.filter(
                (item) => item.category?.trim().toLowerCase() === cat.name?.trim().toLowerCase()
            ),
        }))
        .filter((group) => group.items.length > 0);

    return (
        <main className={styles.main}>
            {/* Fixed Top Stack (Header + Categories only) */}
            <div className={styles.topFixedStack}>
                <Header />
                <CategoryNav categories={activeCategories} />
            </div>

            {/* Main Content */}
            <div className={styles.content}>
                {/* Search & Gallery Controls */}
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

                {/* Store Context & Signboard Banner */}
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
                                100% Pure Vegetarian street-style burgers, 7-inch pizzas, loaded fries, grilled sandwiches, and garlic bread prepared fresh on order at Besides Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya, Rajkot 360004. Open daily 11:00 AM to 11:00 PM IST.
                            </p>
                            <div className={styles.menuHeroBadges}>
                                <span className={styles.menuHeroBadge}>Made Fresh on Order</span>
                                <span className={styles.menuHeroBadge}>Last updated: {STORE.menuLastUpdated}</span>
                                <span className={styles.menuHeroBadge}>Call +91 95589 41555</span>
                            </div>
                        </div>
                    </div>
                </div>

                {groupedItems.length === 0 ? (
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
                )}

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
            </div>

            {/* Connected Store Footer */}
            <LandingFooter />

            {/* Floating Action Buttons (Call + WhatsApp) */}
            <FloatingActions />

            {/* Floating Cart Bar */}
            <FloatingCartBar />

            {/* Full-screen Cart Drawer */}
            <CartDrawer />

            {/* Global Item Preview Modal */}
            <GlobalItemPreview />
        </main>
    );
}
