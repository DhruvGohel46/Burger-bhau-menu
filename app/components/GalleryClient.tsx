"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { GalleryImage, GalleryCategory } from "@/lib/types";
import { getDynamicGalleryImages } from "@/app/data/galleryData";
import { useFocusTrap } from "@/lib/useFocusTrap";
import Header from "@/app/components/Header";
import PureVegStamp from "@/app/components/PureVegStamp";
import LandingFooter from "@/app/components/landing/LandingFooter";
import FloatingActions from "@/app/components/FloatingActions";
import FloatingCartBar from "@/app/components/FloatingCartBar";
import CartDrawer from "@/app/components/CartDrawer";
import styles from "./GalleryClient.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowLeft,
    faXmark,
    faChevronLeft,
    faChevronRight,
    faCamera,
    faUtensils,
    faStore,
    faBuilding,
    faGlassCheers,
} from "@fortawesome/free-solid-svg-icons";

export default function GalleryClient({ initialImages }: { initialImages: GalleryImage[] }) {
    const [images, setImages] = useState<GalleryImage[]>(initialImages);
    const [loading, setLoading] = useState<boolean>(initialImages.length === 0);
    const [selectedCategory, setSelectedCategory] = useState<"all" | GalleryCategory>("all");
    const [activeLightboxIndex, setActiveLightboxIndex] = useState<number | null>(null);

    const lightboxRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        async function fetchLatestImages() {
            try {
                const latest = await getDynamicGalleryImages();
                if (latest && latest.length > 0) {
                    setImages(latest);
                }
            } catch (err) {
                console.error("Error fetching dynamic gallery images:", err);
            } finally {
                setLoading(false);
            }
        }
        fetchLatestImages();
    }, []);

    const touchStartX = useRef<number | null>(null);
    const touchEndX = useRef<number | null>(null);

    const filteredImages =
        selectedCategory === "all"
            ? images
            : images.filter((img) => img.category === selectedCategory);

    const closeLightbox = useCallback(() => {
        setActiveLightboxIndex(null);
    }, []);

    const activeImage =
        activeLightboxIndex !== null && filteredImages[activeLightboxIndex]
            ? filteredImages[activeLightboxIndex]
            : null;

    useFocusTrap(Boolean(activeImage), lightboxRef, closeLightbox);

    const handlePrev = useCallback(() => {
        setActiveLightboxIndex((prev) => {
            if (prev === null || filteredImages.length === 0) return null;
            return prev === 0 ? filteredImages.length - 1 : prev - 1;
        });
    }, [filteredImages.length]);

    const handleNext = useCallback(() => {
        setActiveLightboxIndex((prev) => {
            if (prev === null || filteredImages.length === 0) return null;
            return prev === filteredImages.length - 1 ? 0 : prev + 1;
        });
    }, [filteredImages.length]);

    useEffect(() => {
        if (!activeImage) return;

        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "ArrowLeft") {
                e.preventDefault();
                handlePrev();
            } else if (e.key === "ArrowRight") {
                e.preventDefault();
                handleNext();
            }
        };

        document.addEventListener("keydown", onKeyDown);
        return () => document.removeEventListener("keydown", onKeyDown);
    }, [activeImage, handlePrev, handleNext]);

    const handleTouchStart = (e: React.TouchEvent) => {
        touchStartX.current = e.targetTouches[0].clientX;
    };

    const handleTouchMove = (e: React.TouchEvent) => {
        touchEndX.current = e.targetTouches[0].clientX;
    };

    const handleTouchEnd = () => {
        if (touchStartX.current === null || touchEndX.current === null) return;
        const distance = touchStartX.current - touchEndX.current;
        if (distance > 50) {
            handleNext();
        } else if (distance < -50) {
            handlePrev();
        }
        touchStartX.current = null;
        touchEndX.current = null;
    };

    const hasEventImages = images.some((img) => img.category === "event");
    const categories: Array<"all" | GalleryCategory> = hasEventImages
        ? ["all", "food", "shop", "interior", "event"]
        : ["all", "food", "shop", "interior"];

    const categoryIcons = {
        all: faCamera,
        food: faUtensils,
        shop: faStore,
        interior: faBuilding,
        event: faGlassCheers,
    };

    const categoryLabels: Record<"all" | GalleryCategory, string> = {
        all: "All Photos",
        food: "Food & Dishes",
        shop: "Shop & Counter",
        interior: "Interior",
        event: "Events",
    };

    return (
        <div className={styles.main}>
            <Header />

            <main className={styles.container}>
                {/* Framed Bottle-Green Photo Gallery Signboard */}
                <section className={styles.heroSignboard} aria-labelledby="gallery-page-title">
                    <div className={styles.signboardTop}>
                        <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                        <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                        <span className={styles.signboardLabel}>Kothariya Kitchen &amp; Counter Archive</span>
                        <PureVegStamp variant="compact" onBoard />
                    </div>
                    <div className={styles.titleHeader}>
                        <Link href="/menu/" className={styles.backBtn} aria-label="Back to Menu">
                            <FontAwesomeIcon icon={faArrowLeft} width={16} height={16} />
                        </Link>
                        <div className={styles.titleBlock}>
                            <div className={styles.titleTopRow}>
                                <h1 id="gallery-page-title" className={styles.pageTitle}>Photo Gallery</h1>
                                <span className={styles.photoCountBadge}>
                                    {images.length} photos
                                </span>
                            </div>
                            <p className={styles.pageSub}>
                                Real photographs of our handcrafted vegetarian dishes, counter opening, and storefront on Rolex Road in Kothariya, Rajkot.
                            </p>
                        </div>
                    </div>
                </section>

                <div className={styles.pillsRow} role="group" aria-label="Filter photos by category">
                    {categories.map((cat) => {
                        const isActive = selectedCategory === cat;
                        return (
                            <button
                                key={cat}
                                type="button"
                                onClick={() => {
                                    setSelectedCategory(cat);
                                    setActiveLightboxIndex(null);
                                }}
                                aria-pressed={isActive}
                                className={`${styles.pill} ${isActive ? styles.pillActive : ""}`}
                            >
                                <FontAwesomeIcon icon={categoryIcons[cat]} className={styles.pillIcon} width={14} height={14} />
                                <span>{categoryLabels[cat]}</span>
                            </button>
                        );
                    })}
                </div>

                {loading && filteredImages.length === 0 ? (
                    <div className={styles.empty}>
                        <h2 className={styles.emptyTitle}>Loading photo gallery</h2>
                        <p className={styles.emptySub}>Fetching authentic food and store photos from Burger Bhau.</p>
                    </div>
                ) : filteredImages.length === 0 ? (
                    <div className={styles.empty}>
                        <h2 className={styles.emptyTitle}>No photos found in this category</h2>
                        <p className={styles.emptySub}>
                            Check back soon for fresh counter photos or select All Photos above.
                        </p>
                    </div>
                ) : (
                    <div className={styles.grid}>
                        {filteredImages.map((img, idx) => (
                            <button
                                key={img.id}
                                type="button"
                                className={styles.card}
                                onClick={() => setActiveLightboxIndex(idx)}
                                aria-label={`Open photo: ${img.title}`}
                            >
                                <div className={styles.imageWrap}>
                                    <img
                                        src={img.public_url}
                                        alt={img.alt_text}
                                        loading={idx < 4 ? "eager" : "lazy"}
                                        className={styles.img}
                                    />
                                </div>
                                <div className={styles.cardBody}>
                                    <span className={styles.categoryBadge}>{categoryLabels[img.category] || img.category}</span>
                                    <h2 className={styles.cardTitle}>{img.title}</h2>
                                    {img.caption && <p className={styles.cardCaption}>{img.caption}</p>}
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </main>

            {activeImage && (
                <div
                    className={styles.lightboxBackdrop}
                    onClick={closeLightbox}
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                >
                    <div
                        ref={lightboxRef}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="gallery-lightbox-title"
                        className={styles.lightboxContent}
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={styles.lightboxTopBar}>
                            <span className={styles.counter}>
                                {(activeLightboxIndex ?? 0) + 1} of {filteredImages.length}
                            </span>
                            <button
                                type="button"
                                className={styles.lightboxClose}
                                onClick={closeLightbox}
                                aria-label="Close photo preview"
                            >
                                <FontAwesomeIcon icon={faXmark} width={18} height={18} />
                            </button>
                        </div>

                        <div className={styles.lightboxStage}>
                            <button
                                type="button"
                                className={styles.lightboxNavLeft}
                                onClick={handlePrev}
                                aria-label="Previous image"
                            >
                                <FontAwesomeIcon icon={faChevronLeft} width={16} height={16} />
                            </button>

                            <div className={styles.lightboxImageFrame}>
                                <img
                                    src={activeImage.public_url}
                                    alt={activeImage.alt_text}
                                    className={styles.lightboxImg}
                                />
                            </div>

                            <button
                                type="button"
                                className={styles.lightboxNavRight}
                                onClick={handleNext}
                                aria-label="Next image"
                            >
                                <FontAwesomeIcon icon={faChevronRight} width={16} height={16} />
                            </button>
                        </div>

                        <div className={styles.lightboxMeta}>
                            <div className={styles.lightboxHeader}>
                                <span className={styles.categoryBadge}>
                                    {categoryLabels[activeImage.category] || activeImage.category}
                                </span>
                            </div>
                            <h2 id="gallery-lightbox-title" className={styles.lightboxTitle}>
                                {activeImage.title}
                            </h2>
                            {activeImage.caption && (
                                <p className={styles.lightboxCaption}>{activeImage.caption}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            <LandingFooter />
            <FloatingActions />
            <FloatingCartBar />
            <CartDrawer />
        </div>
    );
}
