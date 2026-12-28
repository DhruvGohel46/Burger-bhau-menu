"use client";

import { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowUpRightFromSquare,
    faBookmark,
    faComment,
    faHeart,
    faLocationDot,
} from "@fortawesome/free-solid-svg-icons";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import type { GalleryImage } from "@/lib/types";
import {
    INSTAGRAM_HANDLE,
    INSTAGRAM_URL,
    handleInstagramClick,
} from "@/lib/instagram";
import styles from "./InstagramSection.module.css";

interface InstagramSectionProps {
    galleryImages?: GalleryImage[];
}

interface FeedPost {
    id: string;
    src: string;
    alt: string;
    caption: string;
}

const CURATED_POSTS: FeedPost[] = [
    {
        id: "post-shopfront",
        src: "/instagram/shopfront.webp",
        alt: "Burger Bhau Kothariya bright shopfront on Rolex Road",
        caption: "Bright lights on Rolex Road.",
    },
    {
        id: "post-burger",
        src: "/instagram/burger.webp",
        alt: "Crispy Tandoori Burger served warm on a black plate",
        caption: "Tandoori burger, crisp & fresh.",
    },
    {
        id: "post-pizza",
        src: "/instagram/pizza.webp",
        alt: "Fresh baked Veg Pizza loaded with sweet corn and veggies",
        caption: "Loaded veg pizza, oven fresh.",
    },
    {
        id: "post-crowd",
        src: "/instagram/crowd.webp",
        alt: "Happy families and crowd gathered outside Burger Bhau Kothariya",
        caption: "Evening crowds & happy smiles.",
    },
    {
        id: "post-kitchen",
        src: "/instagram/kitchen.webp",
        alt: "Clean self-service kitchen counter and lit menu board at Burger Bhau",
        caption: "Clean self-serve counter & prep.",
    },
];

type PhonePose = "wave" | "wink";

export default function InstagramSection(_props: InstagramSectionProps) {
    const sectionRef = useRef<HTMLElement>(null);
    const jumpTimerRef = useRef<number | null>(null);

    const [isNear, setIsNear] = useState(false);
    const [isInView, setIsInView] = useState(false);
    const [phonePose, setPhonePose] = useState<PhonePose>("wave");
    const [isJumping, setIsJumping] = useState(false);

    useEffect(() => {
        const el = sectionRef.current;
        if (!el || typeof IntersectionObserver === "undefined") {
            setIsNear(true);
            setIsInView(true);
            return;
        }

        const nearIo = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setIsNear(true);
                    nearIo.disconnect();
                }
            },
            { rootMargin: "320px 0px 320px 0px", threshold: 0 }
        );

        const viewIo = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    setIsInView(entry.isIntersecting);
                }
            },
            { rootMargin: "160px 0px 160px 0px", threshold: [0, 0.05] }
        );

        nearIo.observe(el);
        viewIo.observe(el);

        return () => {
            nearIo.disconnect();
            viewIo.disconnect();
            if (jumpTimerRef.current) {
                window.clearTimeout(jumpTimerRef.current);
            }
        };
    }, []);

    // Alternate smoothly between Pose 1 (Big smile & wave) and Pose 2 (Wink & point down)
    useEffect(() => {
        if (!isInView || isJumping) return;
        if (typeof window === "undefined") return;
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

        const id = window.setInterval(() => {
            setPhonePose((prev) => (prev === "wave" ? "wink" : "wave"));
        }, 3200);

        return () => window.clearInterval(id);
    }, [isInView, isJumping]);

    const triggerFollowJump = (e: React.MouseEvent<HTMLAnchorElement>) => {
        setIsJumping(true);
        if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
        jumpTimerRef.current = window.setTimeout(() => {
            setIsJumping(false);
        }, 1150);
        handleInstagramClick(e, "home_instagram_section");
    };

    // Seamless loop slides: 5 curated square posts + clone of first post
    const loopSlides = [...CURATED_POSTS, CURATED_POSTS[0]];

    return (
        <section
            id="instagram-community"
            ref={sectionRef}
            className={`${styles.section} ${isInView ? styles.sectionActive : ""}`}
            aria-labelledby="insta-heading"
        >
            <div className={styles.warmBackdrop} aria-hidden="true" />

            <div className={styles.container}>
                {/* Copy & Follow CTA (renders first on mobile, right side on desktop) */}
                <div className={styles.copyCol}>
                    {/* Clickable @burgerbhau_kothariya ID Tag + Desktop Perched Bhau (Pose 2) */}
                    <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleInstagramClick(e, "home_bhau_tag")}
                        className={styles.tagLink}
                        aria-label={`Open @${INSTAGRAM_HANDLE} on Instagram`}
                    >
                        <span className={styles.tagBhauWrap} aria-hidden="true">
                            {isNear && (
                                <img
                                    src="/bhau/bhau-recline.webp"
                                    alt=""
                                    width={640}
                                    height={222}
                                    loading="lazy"
                                    decoding="async"
                                    draggable={false}
                                    className={`${styles.tagBhauImg} ${
                                        isJumping ? styles.bhauHappyJump : ""
                                    }`}
                                />
                            )}
                        </span>
                        <span className={styles.eyebrow}>
                            <FontAwesomeIcon
                                icon={faInstagram}
                                className={styles.eyebrowIcon}
                                aria-hidden="true"
                            />
                            <span>@{INSTAGRAM_HANDLE}</span>
                        </span>
                    </a>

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
                            onClick={triggerFollowJump}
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
                    </div>
                </div>

                {/* Floating Tappable Phone Mockup + Bhau Peeking Behind Top-Right Edge */}
                <div className={styles.visualCol}>
                    {/* Character behind top-right edge (Pose 1 wave / Pose 2 wink & point / Pose 3 jump) */}
                    <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleInstagramClick(e, "home_bhau_phone")}
                        className={`${styles.phoneBhauLink} ${
                            isJumping ? styles.phoneBhauJump : ""
                        }`}
                        aria-label={`Tap Bhau to open @${INSTAGRAM_HANDLE} on Instagram`}
                    >
                        <div className={styles.phoneBhauFrame}>
                            {isNear && (
                                <>
                                    <img
                                        src="/bhau/bhau-wave.webp"
                                        alt=""
                                        width={615}
                                        height={820}
                                        loading="lazy"
                                        decoding="async"
                                        draggable={false}
                                        className={`${styles.phoneBhauSprite} ${
                                            !isJumping && phonePose === "wave"
                                                ? styles.spriteVisible
                                                : styles.spriteHidden
                                        }`}
                                    />
                                    <img
                                        src="/bhau/bhau-wink-point.webp"
                                        alt=""
                                        width={615}
                                        height={820}
                                        loading="lazy"
                                        decoding="async"
                                        draggable={false}
                                        className={`${styles.phoneBhauSprite} ${
                                            !isJumping && phonePose === "wink"
                                                ? styles.spriteVisible
                                                : styles.spriteHidden
                                        }`}
                                    />
                                    <img
                                        src="/bhau/bhau-jump.webp"
                                        alt=""
                                        width={615}
                                        height={820}
                                        loading="lazy"
                                        decoding="async"
                                        draggable={false}
                                        className={`${styles.phoneBhauSprite} ${
                                            isJumping
                                                ? styles.spriteVisible
                                                : styles.spriteHidden
                                        }`}
                                    />
                                </>
                            )}
                        </div>
                    </a>

                    <div className={styles.floatingIcons} aria-hidden="true">
                        <span className={`${styles.floatBadge} ${styles.badgeHeartTop}`}>
                            <FontAwesomeIcon icon={faHeart} className={styles.badgeGlyph} />
                        </span>
                        <span className={`${styles.floatBadge} ${styles.badgeCommentTop}`}>
                            <FontAwesomeIcon icon={faComment} className={styles.badgeGlyph} />
                        </span>
                        <span className={`${styles.floatBadge} ${styles.badgeHeartBottom}`}>
                            <FontAwesomeIcon icon={faHeart} className={styles.badgeGlyph} />
                        </span>
                        <span className={`${styles.floatBadge} ${styles.badgeCommentBottom}`}>
                            <FontAwesomeIcon icon={faComment} className={styles.badgeGlyph} />
                        </span>
                    </div>

                    <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleInstagramClick(e, "home_phone_mockup")}
                        className={styles.phoneLink}
                        aria-label={`Open @${INSTAGRAM_HANDLE} on Instagram`}
                    >
                        <div className={styles.phoneFloat}>
                            <div className={styles.phoneBezel}>
                                <div className={styles.phoneNotch} aria-hidden="true">
                                    <span className={styles.speakerPill} />
                                </div>

                                <div className={styles.phoneScreen}>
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

                                    {/* Auto-Sliding 1-Post-at-a-Time Square Carousel */}
                                    <div className={styles.feedViewport}>
                                        <div className={styles.slideTrack}>
                                            {loopSlides.map((post, idx) => {
                                                const isClone = idx === loopSlides.length - 1;
                                                const activeDot = idx % CURATED_POSTS.length;
                                                return (
                                                    <div
                                                        key={isClone ? `${post.id}-clone` : post.id}
                                                        className={styles.slideItem}
                                                        aria-hidden={isClone ? "true" : undefined}
                                                    >
                                                        <div className={styles.postImgWrap}>
                                                            <img
                                                                src={post.src}
                                                                alt={isClone ? "" : post.alt}
                                                                width={600}
                                                                height={600}
                                                                loading="eager"
                                                                decoding="async"
                                                                className={styles.postImg}
                                                            />
                                                        </div>

                                                        <div className={styles.postFooter}>
                                                            <div
                                                                className={styles.postActionsRow}
                                                                aria-hidden="true"
                                                            >
                                                                <span className={styles.postActionLeft}>
                                                                    <FontAwesomeIcon
                                                                        icon={faHeart}
                                                                        className={styles.feedHeart}
                                                                    />
                                                                    <FontAwesomeIcon
                                                                        icon={faComment}
                                                                        className={styles.feedIconMuted}
                                                                    />
                                                                </span>

                                                                <span className={styles.slideDots}>
                                                                    {CURATED_POSTS.map((p, dotIdx) => (
                                                                        <span
                                                                            key={p.id}
                                                                            className={`${styles.slideDot} ${
                                                                                dotIdx === activeDot
                                                                                    ? styles.slideDotActive
                                                                                    : ""
                                                                            }`}
                                                                        />
                                                                    ))}
                                                                </span>

                                                                <FontAwesomeIcon
                                                                    icon={faBookmark}
                                                                    className={styles.feedIconMuted}
                                                                />
                                                            </div>

                                                            <p className={styles.postCaption}>
                                                                {post.caption}
                                                            </p>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </a>
                </div>
            </div>
        </section>
    );
}
