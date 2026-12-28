"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowUpRightFromSquare,
    faBookmark,
    faComment,
    faHeart,
    faLocationDot,
    faPause,
    faPlay,
    faThumbsUp,
} from "@fortawesome/free-solid-svg-icons";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import type { GalleryImage } from "@/lib/types";
import { fallbackGalleryImages } from "@/app/data/galleryData";
import {
    INSTAGRAM_HANDLE,
    INSTAGRAM_URL,
    handleInstagramClick,
} from "@/lib/instagram";
import styles from "./InstagramSection.module.css";

interface InstagramSectionProps {
    galleryImages: GalleryImage[];
}

interface FeedMoment {
    id: string;
    src: string;
    alt: string;
    caption: string;
    tag: string;
}

const CURATED_FEED_DEFAULTS: FeedMoment[] = [
    {
        id: "moment-storefront",
        src: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774033553-4kyddaezbtk.webp",
        alt: "Burger Bhau Kothariya outlet storefront on Rolex Road",
        caption: "Fresh lights & counter evening in Kothariya.",
        tag: "Shop Moment",
    },
    {
        id: "moment-burger",
        src: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764166217-rue0h2n1hb.webp",
        alt: "Signature Veg Burger prepared at Burger Bhau",
        caption: "Hot patties right off the grill.",
        tag: "Fresh Kitchen",
    },
    {
        id: "moment-celebration",
        src: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774125952-sn4m6jq0doc.webp",
        alt: "Festival night crowd enjoying food at Burger Bhau Kothariya",
        caption: "Busy evenings & celebration vibes on Rolex Road.",
        tag: "Festival Night",
    },
    {
        id: "moment-fries",
        src: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764909473-gk6tv8a9hj9.webp",
        alt: "Loaded French Fries topped with sauces at Burger Bhau",
        caption: "Crispy loaded fries ready for the gang.",
        tag: "Street Craving",
    },
    {
        id: "moment-crowd",
        src: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785773932224-kwyr2wthj9s.webp",
        alt: "Customers gathering outside Burger Bhau Kothariya",
        caption: "Kothariya crowd & late-night cravings.",
        tag: "Community",
    },
    {
        id: "moment-pizza",
        src: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764071092-o7zja35rh2c.webp",
        alt: "7 Cheese Pizza pulled warm from the oven at Burger Bhau",
        caption: "Fresh 7-inch cheese pulls made on order.",
        tag: "Oven Fresh",
    },
];

function tagForCategory(cat: GalleryImage["category"]): string {
    if (cat === "event") return "Festival Night";
    if (cat === "shop") return "Shop Moment";
    if (cat === "interior") return "Rolex Road";
    return "Fresh Kitchen";
}

export default function InstagramSection({ galleryImages }: InstagramSectionProps) {
    const sectionRef = useRef<HTMLElement>(null);
    const [isInView, setIsInView] = useState(false);
    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        const el = sectionRef.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            setIsInView(true);
            return;
        }

        const io = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    setIsInView(entry.isIntersecting);
                }
            },
            { rootMargin: "160px 0px 160px 0px", threshold: [0, 0.05] }
        );

        io.observe(el);
        return () => io.disconnect();
    }, []);

    // Interleave authentic shop/event & food photos from live gallery or fallback defaults
    const feedMoments = useMemo<FeedMoment[]>(() => {
        const source =
            galleryImages && galleryImages.length > 0 ? galleryImages : fallbackGalleryImages;
        const shopAndEvents = source.filter(
            (g) => g.category === "shop" || g.category === "event" || g.category === "interior"
        );
        const foodItems = source.filter((g) => g.category === "food");

        const interleaved: GalleryImage[] = [];
        const maxLen = Math.max(shopAndEvents.length, foodItems.length);
        for (let i = 0; i < maxLen && interleaved.length < 6; i++) {
            if (shopAndEvents[i]) interleaved.push(shopAndEvents[i]);
            if (interleaved.length < 6 && foodItems[i]) interleaved.push(foodItems[i]);
        }

        const built = interleaved
            .filter((g) => Boolean(g.public_url && g.public_url.trim() !== ""))
            .map((g) => ({
                id: g.id,
                src: g.public_url,
                alt: g.alt_text || g.title || "Burger Bhau Kothariya moment",
                caption: g.caption || g.title || "Freshly made at Burger Bhau",
                tag: tagForCategory(g.category),
            }));

        return built.length >= 4 ? built : CURATED_FEED_DEFAULTS;
    }, [galleryImages]);

    const isAnimating = isInView && !isPaused;

    return (
        <section
            id="instagram-community"
            ref={sectionRef}
            className={`${styles.section} ${isAnimating ? styles.sectionActive : ""} ${
                isPaused ? styles.sectionPaused : ""
            }`}
            aria-labelledby="insta-heading"
        >
            <div className={styles.container}>
                {/* Visual Column: Floating & Tilting Phone Mockup + Orbiting Hearts/Likes */}
                <div className={styles.visualCol}>
                    {/* Floating Heart & Like Icons Around the Phone */}
                    <div className={styles.floatingIcons} aria-hidden="true">
                        <span className={`${styles.floatBadge} ${styles.badgeHeartTop}`}>
                            <FontAwesomeIcon icon={faHeart} className={styles.heartIcon} />
                        </span>
                        <span className={`${styles.floatBadge} ${styles.badgeLikeTop}`}>
                            <FontAwesomeIcon icon={faThumbsUp} className={styles.likeIcon} />
                        </span>
                        <span className={`${styles.floatBadge} ${styles.badgeHeartBottom}`}>
                            <FontAwesomeIcon icon={faHeart} className={styles.heartIcon} />
                        </span>
                        <span className={`${styles.floatBadge} ${styles.badgeLikeBottom}`}>
                            <FontAwesomeIcon icon={faThumbsUp} className={styles.likeIcon} />
                        </span>
                    </div>

                    <div className={styles.phoneFloat}>
                        <div className={styles.phoneBezel}>
                            {/* Speaker Notch */}
                            <div className={styles.phoneNotch} aria-hidden="true">
                                <span className={styles.speakerPill} />
                            </div>

                            {/* Phone Screen */}
                            <div className={styles.phoneScreen}>
                                {/* Top Instagram Account Chrome inside Phone (no fake counts) */}
                                <div className={styles.instaHeader}>
                                    <div className={styles.instaAccount}>
                                        <span className={styles.instaAvatarRing}>
                                            <img
                                                src="/logo-36.webp"
                                                alt=""
                                                width={28}
                                                height={28}
                                                className={styles.instaAvatarImg}
                                            />
                                        </span>
                                        <div className={styles.instaMeta}>
                                            <span className={styles.instaHandle}>
                                                @{INSTAGRAM_HANDLE}
                                            </span>
                                            <span className={styles.instaLocation}>
                                                <FontAwesomeIcon
                                                    icon={faLocationDot}
                                                    className={styles.locPin}
                                                    aria-hidden="true"
                                                />
                                                <span>Kothariya, Rajkot</span>
                                            </span>
                                        </div>
                                    </div>
                                    <FontAwesomeIcon
                                        icon={faInstagram}
                                        className={styles.instaChromeGlyph}
                                        aria-hidden="true"
                                    />
                                </div>

                                {/* Smooth Scrolling Real Shop & Food Feed */}
                                <div className={styles.feedViewport}>
                                    <div className={styles.feedTrack}>
                                        {feedMoments.map((moment) => (
                                            <div key={moment.id} className={styles.feedCard}>
                                                <div className={styles.feedImgWrap}>
                                                    <img
                                                        src={moment.src}
                                                        alt={moment.alt}
                                                        loading="eager"
                                                        decoding="async"
                                                        className={styles.feedImg}
                                                    />
                                                    <span className={styles.feedTag}>
                                                        {moment.tag}
                                                    </span>
                                                </div>
                                                <div className={styles.feedCardBody}>
                                                    <div
                                                        className={styles.feedActionsRow}
                                                        aria-hidden="true"
                                                    >
                                                        <span className={styles.feedActionIcons}>
                                                            <FontAwesomeIcon
                                                                icon={faHeart}
                                                                className={styles.feedHeart}
                                                            />
                                                            <FontAwesomeIcon
                                                                icon={faComment}
                                                                className={styles.feedIconMuted}
                                                            />
                                                        </span>
                                                        <FontAwesomeIcon
                                                            icon={faBookmark}
                                                            className={styles.feedIconMuted}
                                                        />
                                                    </div>
                                                    <p className={styles.feedCaption}>
                                                        <strong>@{INSTAGRAM_HANDLE}</strong>{" "}
                                                        {moment.caption}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}

                                        {/* Seamless Loop Clone */}
                                        <div aria-hidden="true" className={styles.feedCloneGroup}>
                                            {feedMoments.map((moment) => (
                                                <div
                                                    key={`clone-${moment.id}`}
                                                    className={styles.feedCard}
                                                >
                                                    <div className={styles.feedImgWrap}>
                                                        <img
                                                            src={moment.src}
                                                            alt=""
                                                            loading="eager"
                                                            decoding="async"
                                                            className={styles.feedImg}
                                                        />
                                                        <span className={styles.feedTag}>
                                                            {moment.tag}
                                                        </span>
                                                    </div>
                                                    <div className={styles.feedCardBody}>
                                                        <div className={styles.feedActionsRow}>
                                                            <span className={styles.feedActionIcons}>
                                                                <FontAwesomeIcon
                                                                    icon={faHeart}
                                                                    className={styles.feedHeart}
                                                                />
                                                                <FontAwesomeIcon
                                                                    icon={faComment}
                                                                    className={styles.feedIconMuted}
                                                                />
                                                            </span>
                                                            <FontAwesomeIcon
                                                                icon={faBookmark}
                                                                className={styles.feedIconMuted}
                                                            />
                                                        </div>
                                                        <p className={styles.feedCaption}>
                                                            <strong>@{INSTAGRAM_HANDLE}</strong>{" "}
                                                            {moment.caption}
                                                        </p>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Story & CTA Column */}
                <div className={styles.copyCol}>
                    <span className={styles.eyebrow}>
                        <FontAwesomeIcon
                            icon={faInstagram}
                            className={styles.eyebrowIcon}
                            aria-hidden="true"
                        />
                        <span>@{INSTAGRAM_HANDLE}</span>
                    </span>

                    <h2 id="insta-heading" className={styles.heading}>
                        Bhau, Insta par malo!
                    </h2>

                    <p className={styles.lead}>
                        See what&apos;s fresh, festival nights and shop moments.
                    </p>

                    <div className={styles.actionsRow}>
                        <a
                            href={INSTAGRAM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => handleInstagramClick(e, "home_instagram_section")}
                            className={styles.followBtn}
                        >
                            <FontAwesomeIcon
                                icon={faInstagram}
                                className={styles.followIcon}
                                aria-hidden="true"
                            />
                            <span>Follow @{INSTAGRAM_HANDLE}</span>
                            <FontAwesomeIcon
                                icon={faArrowUpRightFromSquare}
                                className={styles.followArrow}
                                aria-hidden="true"
                            />
                        </a>

                        <button
                            type="button"
                            onClick={() => setIsPaused((prev) => !prev)}
                            className={styles.pauseBtn}
                            aria-label={
                                isPaused
                                    ? "Resume Instagram phone preview"
                                    : "Pause Instagram phone preview"
                            }
                        >
                            <FontAwesomeIcon
                                icon={isPaused ? faPlay : faPause}
                                className={styles.pauseIcon}
                                aria-hidden="true"
                            />
                            <span>{isPaused ? "Play" : "Pause"}</span>
                        </button>
                    </div>
                </div>
            </div>
        </section>
    );
}
