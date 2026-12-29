"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowUpRightFromSquare,
    faBatteryFull,
    faChevronLeft,
    faChevronRight,
    faComment,
    faFilm,
    faHeart,
    faHouse,
    faLocationDot,
    faMagnifyingGlass,
    faPause,
    faSignal,
    faWifi,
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
    tag: string;
    src: string;
    alt: string;
    caption: string;
}

const CURATED_POSTS: FeedPost[] = [
    {
        id: "post-shopfront",
        tag: "Shop",
        src: "/instagram/shopfront.webp",
        alt: "Burger Bhau Kothariya bright shopfront on Rolex Road",
        caption: "Bright lights on Rolex Road.",
    },
    {
        id: "post-burger",
        tag: "Burger",
        src: "/instagram/burger.webp",
        alt: "Crispy Tandoori Burger served warm on a black plate",
        caption: "Tandoori burger, crisp & fresh.",
    },
    {
        id: "post-pizza",
        tag: "Pizza",
        src: "/instagram/pizza.webp",
        alt: "Fresh baked Veg Pizza loaded with sweet corn and veggies",
        caption: "Loaded veg pizza, oven fresh.",
    },
    {
        id: "post-crowd",
        tag: "Crowd",
        src: "/instagram/crowd.webp",
        alt: "Happy families and crowd gathered outside Burger Bhau Kothariya",
        caption: "Evening crowds & happy smiles.",
    },
    {
        id: "post-kitchen",
        tag: "Prep",
        src: "/instagram/kitchen.webp",
        alt: "Clean self-service kitchen counter and lit menu board at Burger Bhau",
        caption: "Clean self-serve counter & prep.",
    },
];

type PhonePose = "wave" | "wink";

export default function InstagramSection(_props: InstagramSectionProps) {
    const sectionRef = useRef<HTMLElement>(null);
    const feedViewportRef = useRef<HTMLDivElement>(null);

    const jumpTimerRef = useRef<number | null>(null);
    const activeIndexRef = useRef(0);
    const manualPauseUntilRef = useRef(0);
    const isAutoScrollingRef = useRef(false);
    const autoScrollClearRef = useRef<number | null>(null);
    const scrollRafRef = useRef<number | null>(null);
    const scrollSettleTimerRef = useRef<number | null>(null);
    const heartBurstTimerRef = useRef<number | null>(null);
    const lastTapRef = useRef<{ time: number; postId: string }>({
        time: 0,
        postId: "",
    });
    const dragRef = useRef({
        active: false,
        moved: false,
        startX: 0,
        startScrollLeft: 0,
    });

    const [isNear, setIsNear] = useState(false);
    const [isInView, setIsInView] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
    const [phonePose, setPhonePose] = useState<PhonePose>("wave");
    const [isJumping, setIsJumping] = useState(false);

    const [activeIndex, setActiveIndex] = useState(0);
    const [isHoverPaused, setIsHoverPaused] = useState(false);
    const [isHeldPaused, setIsHeldPaused] = useState(false);
    const [isFocusPaused, setIsFocusPaused] = useState(false);
    const [isDragging, setIsDragging] = useState(false);
    const [likedPosts, setLikedPosts] = useState<Record<string, boolean>>({});
    const [savedPosts, setSavedPosts] = useState<Record<string, boolean>>({});
    const [showHeartBurst, setShowHeartBurst] = useState(false);
    const [announcement, setAnnouncement] = useState("");

    const isPhoneInteracting = isHoverPaused || isHeldPaused || isFocusPaused;
    const isAutoplayPaused =
        !isInView || isPhoneInteracting || prefersReducedMotion;

    useEffect(() => {
        if (typeof window === "undefined") return;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        setPrefersReducedMotion(mq.matches);
        const onChange = (e: MediaQueryListEvent) => {
            setPrefersReducedMotion(e.matches);
        };
        mq.addEventListener("change", onChange);
        return () => mq.removeEventListener("change", onChange);
    }, []);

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
            if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
            if (autoScrollClearRef.current) window.clearTimeout(autoScrollClearRef.current);
            if (scrollRafRef.current) window.cancelAnimationFrame(scrollRafRef.current);
            if (scrollSettleTimerRef.current) window.clearTimeout(scrollSettleTimerRef.current);
            if (heartBurstTimerRef.current) window.clearTimeout(heartBurstTimerRef.current);
        };
    }, []);

    // Release hold state reliably if user releases touch/pointer outside the phone bezel
    useEffect(() => {
        if (!isHeldPaused) return;
        const releaseHold = () => setIsHeldPaused(false);
        window.addEventListener("touchend", releaseHold, { passive: true });
        window.addEventListener("touchcancel", releaseHold, { passive: true });
        window.addEventListener("pointerup", releaseHold, { passive: true });
        window.addEventListener("pointercancel", releaseHold, { passive: true });
        return () => {
            window.removeEventListener("touchend", releaseHold);
            window.removeEventListener("touchcancel", releaseHold);
            window.removeEventListener("pointerup", releaseHold);
            window.removeEventListener("pointercancel", releaseHold);
        };
    }, [isHeldPaused]);

    // Keep active slide crisp if container width changes across breakpoints
    useEffect(() => {
        const vp = feedViewportRef.current;
        if (!vp || typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver(() => {
            if (dragRef.current.active) return;
            const w = vp.clientWidth;
            if (w > 0) {
                vp.scrollTo({
                    left: activeIndexRef.current * w,
                    behavior: "auto",
                });
            }
        });
        ro.observe(vp);
        return () => ro.disconnect();
    }, []);

    // Alternate smoothly between Pose 1 (Big smile & wave) and Pose 2 (Wink & point down)
    useEffect(() => {
        if (!isInView || isJumping || prefersReducedMotion) return;
        const id = window.setInterval(() => {
            setPhonePose((prev) => (prev === "wave" ? "wink" : "wave"));
        }, 3200);
        return () => window.clearInterval(id);
    }, [isInView, isJumping, prefersReducedMotion]);

    const goToSlide = useCallback(
        (targetIndex: number, manual: boolean) => {
            const total = CURATED_POSTS.length;
            const nextIndex = ((targetIndex % total) + total) % total;
            const vp = feedViewportRef.current;

            if (manual) {
                manualPauseUntilRef.current = Date.now() + 3200;
                const post = CURATED_POSTS[nextIndex];
                setAnnouncement(
                    `Post ${nextIndex + 1} of ${total}: ${post.caption}`
                );
            }

            activeIndexRef.current = nextIndex;
            setActiveIndex(nextIndex);

            if (!vp) return;
            const width = vp.clientWidth;
            if (width <= 0) return;

            isAutoScrollingRef.current = !manual;
            if (autoScrollClearRef.current) {
                window.clearTimeout(autoScrollClearRef.current);
            }
            autoScrollClearRef.current = window.setTimeout(() => {
                isAutoScrollingRef.current = false;
            }, 680);

            vp.scrollTo({
                left: nextIndex * width,
                behavior: prefersReducedMotion ? "auto" : "smooth",
            });
        },
        [prefersReducedMotion]
    );

    // Pause automatically while hovering, holding finger on screen, or focused
    useEffect(() => {
        if (isAutoplayPaused) return;
        const id = window.setInterval(() => {
            if (
                typeof document !== "undefined" &&
                document.visibilityState === "hidden"
            ) {
                return;
            }
            if (Date.now() < manualPauseUntilRef.current) return;
            goToSlide(activeIndexRef.current + 1, false);
        }, 3400);

        return () => window.clearInterval(id);
    }, [isAutoplayPaused, goToSlide]);

    const triggerFollowJump = (e: React.MouseEvent<HTMLAnchorElement>) => {
        setIsJumping(true);
        if (jumpTimerRef.current) window.clearTimeout(jumpTimerRef.current);
        jumpTimerRef.current = window.setTimeout(() => {
            setIsJumping(false);
        }, 1150);
        handleInstagramClick(e, "home_instagram_section");
    };

    const triggerHeartBurst = (postId: string, forceLike: boolean) => {
        setLikedPosts((prev) => ({
            ...prev,
            [postId]: forceLike ? true : !prev[postId],
        }));
        setShowHeartBurst(true);
        if (heartBurstTimerRef.current) {
            window.clearTimeout(heartBurstTimerRef.current);
        }
        heartBurstTimerRef.current = window.setTimeout(() => {
            setShowHeartBurst(false);
        }, 680);
    };

    const handleFeedScroll = () => {
        const vp = feedViewportRef.current;
        if (!vp) return;

        if (scrollRafRef.current) {
            window.cancelAnimationFrame(scrollRafRef.current);
        }

        scrollRafRef.current = window.requestAnimationFrame(() => {
            const width = vp.clientWidth;
            if (width <= 0) return;

            const nearest = Math.max(
                0,
                Math.min(
                    CURATED_POSTS.length - 1,
                    Math.round(vp.scrollLeft / width)
                )
            );

            if (nearest !== activeIndexRef.current) {
                activeIndexRef.current = nearest;
                setActiveIndex(nearest);
            }

            if (!isAutoScrollingRef.current && !dragRef.current.active) {
                manualPauseUntilRef.current = Date.now() + 3000;
                if (scrollSettleTimerRef.current) {
                    window.clearTimeout(scrollSettleTimerRef.current);
                }
                scrollSettleTimerRef.current = window.setTimeout(() => {
                    const post = CURATED_POSTS[activeIndexRef.current];
                    setAnnouncement(
                        `Post ${activeIndexRef.current + 1} of ${CURATED_POSTS.length}: ${post.caption}`
                    );
                }, 140);
            }
        });
    };

    const handleFeedPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if (e.pointerType !== "mouse" || e.button !== 0) return;
        const vp = feedViewportRef.current;
        if (!vp) return;

        dragRef.current = {
            active: true,
            moved: false,
            startX: e.clientX,
            startScrollLeft: vp.scrollLeft,
        };
    };

    const handleFeedPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!dragRef.current.active) return;
        const vp = feedViewportRef.current;
        if (!vp) return;

        const dx = e.clientX - dragRef.current.startX;
        if (!dragRef.current.moved && Math.abs(dx) > 5) {
            dragRef.current.moved = true;
            setIsDragging(true);
            vp.style.scrollSnapType = "none";
            vp.style.scrollBehavior = "auto";
            try {
                e.currentTarget.setPointerCapture(e.pointerId);
            } catch {
                // Ignore if pointer capture is unavailable
            }
        }

        if (dragRef.current.moved) {
            vp.scrollLeft = dragRef.current.startScrollLeft - dx;
        }
    };

    const finishFeedDrag = (postId: string, pointerType: string) => {
        const vp = feedViewportRef.current;
        const wasDragged = dragRef.current.moved;
        const wasActive = dragRef.current.active;
        dragRef.current.active = false;
        dragRef.current.moved = false;
        setIsDragging(false);

        if (vp && wasDragged) {
            vp.style.scrollSnapType = "";
            vp.style.scrollBehavior = "";
            const width = vp.clientWidth;
            if (width > 0) {
                const target = Math.max(
                    0,
                    Math.min(
                        CURATED_POSTS.length - 1,
                        Math.round(vp.scrollLeft / width)
                    )
                );
                goToSlide(target, true);
            }
            return;
        }

        // Quick double-tap / double-click on a slide photo likes the post cleanly
        if (wasActive || pointerType === "touch") {
            const now = Date.now();
            if (
                lastTapRef.current.postId === postId &&
                now - lastTapRef.current.time < 320
            ) {
                triggerHeartBurst(postId, true);
                lastTapRef.current = { time: 0, postId: "" };
            } else {
                lastTapRef.current = { time: now, postId };
            }
        }
    };

    const handleCarouselKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
        if (e.key === "ArrowLeft") {
            e.preventDefault();
            goToSlide(activeIndexRef.current - 1, true);
        } else if (e.key === "ArrowRight") {
            e.preventDefault();
            goToSlide(activeIndexRef.current + 1, true);
        }
    };

    const activePost = CURATED_POSTS[activeIndex] ?? CURATED_POSTS[0];
    const isCurrentLiked = Boolean(likedPosts[activePost.id]);
    const isCurrentSaved = Boolean(savedPosts[activePost.id]);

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
                    <h2 id="insta-heading" className={styles.heading}>
                        Bhau, Insta par malo!
                    </h2>

                    <p className={styles.lead}>
                        See what&apos;s fresh, festival nights and shop moments.
                    </p>

                    <div className={styles.actionsRow}>
                        <div className={styles.followAnchor}>
                            {isNear && (
                                <span className={styles.reclineWrap} aria-hidden="true">
                                    <img
                                        src="/bhau/bhau-recline.webp"
                                        alt=""
                                        width={640}
                                        height={222}
                                        loading="lazy"
                                        decoding="async"
                                        draggable={false}
                                        className={`${styles.reclineImg} ${
                                            isJumping ? styles.bhauHappyJump : ""
                                        }`}
                                    />
                                </span>
                            )}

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
                </div>

                {/* Realistic Floating Smartphone + Interactive Mobile Screen + 3D Bhau */}
                <div className={styles.visualCol}>
                    {/* Ultra-realistic 3D Bhau peeking behind top-right edge of phone */}
                    <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={triggerFollowJump}
                        className={`${styles.phoneBhauLink} ${
                            isJumping ? styles.phoneBhauJump : ""
                        }`}
                        aria-label={`Meet Bhau on @${INSTAGRAM_HANDLE} Instagram`}
                    >
                        <div className={styles.phoneBhauFrame} aria-hidden="true">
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

                    {/* Interactive Smartphone Mockup (Pauses on Hover & Mobile Finger Hold) */}
                    <div
                        className={styles.phoneFrameWrap}
                        onPointerEnter={(e) => {
                            if (e.pointerType !== "touch") setIsHoverPaused(true);
                        }}
                        onPointerLeave={(e) => {
                            if (e.pointerType !== "touch") setIsHoverPaused(false);
                        }}
                        onTouchStart={() => setIsHeldPaused(true)}
                        onTouchEnd={() => setIsHeldPaused(false)}
                        onTouchCancel={() => setIsHeldPaused(false)}
                        onPointerDown={(e) => {
                            if (e.pointerType === "touch" || e.button === 0) {
                                setIsHeldPaused(true);
                            }
                        }}
                        onPointerUp={() => setIsHeldPaused(false)}
                        onPointerCancel={() => setIsHeldPaused(false)}
                        onFocusCapture={() => setIsFocusPaused(true)}
                        onBlurCapture={(e) => {
                            if (
                                !e.currentTarget.contains(
                                    e.relatedTarget as Node | null
                                )
                            ) {
                                setIsFocusPaused(false);
                            }
                        }}
                    >
                        <div
                            className={`${styles.phoneFloat} ${
                                isPhoneInteracting ? styles.phonePaused : ""
                            }`}
                        >
                            <div
                                className={styles.phoneBezel}
                                data-autoplay-paused={isAutoplayPaused ? "true" : "false"}
                                data-active-slide={activeIndex}
                            >
                                {/* Hardware Side Buttons */}
                                <span
                                    className={`${styles.sideBtn} ${styles.sideBtnMute}`}
                                    aria-hidden="true"
                                />
                                <span
                                    className={`${styles.sideBtn} ${styles.sideBtnVolUp}`}
                                    aria-hidden="true"
                                />
                                <span
                                    className={`${styles.sideBtn} ${styles.sideBtnVolDown}`}
                                    aria-hidden="true"
                                />
                                <span
                                    className={`${styles.sideBtn} ${styles.sideBtnPower}`}
                                    aria-hidden="true"
                                />

                                <div className={styles.phoneScreen}>
                                    {/* Smartphone Top Status Bar + Dynamic Island */}
                                    <div className={styles.statusBar} aria-hidden="true">
                                        <span className={styles.statusTime}>9:41</span>
                                        <span className={styles.dynamicIsland}>
                                            <span className={styles.islandSpeaker} />
                                            <span className={styles.islandCamera} />
                                        </span>
                                        <span className={styles.statusIcons}>
                                            <FontAwesomeIcon
                                                icon={faSignal}
                                                className={styles.statusIconSvg}
                                            />
                                            <FontAwesomeIcon
                                                icon={faWifi}
                                                className={styles.statusIconSvg}
                                            />
                                            <FontAwesomeIcon
                                                icon={faBatteryFull}
                                                className={styles.statusBatterySvg}
                                            />
                                        </span>
                                    </div>

                                    {/* Clickable Instagram App Profile Bar */}
                                    <a
                                        href={INSTAGRAM_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) =>
                                            handleInstagramClick(e, "home_phone_mockup")
                                        }
                                        className={styles.instaHeader}
                                        aria-label={`Open @${INSTAGRAM_HANDLE} on Instagram`}
                                    >
                                        <div className={styles.instaAccount}>
                                            <span className={styles.instaAvatarRing}>
                                                <img
                                                    src="/logo-36.webp"
                                                    alt=""
                                                    width={28}
                                                    height={28}
                                                    loading="lazy"
                                                    decoding="async"
                                                    aria-hidden="true"
                                                    className={styles.instaAvatarImg}
                                                />
                                            </span>
                                            <div className={styles.instaMeta} aria-hidden="true">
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
                                        <span className={styles.instaOpenBadge}>
                                            <FontAwesomeIcon
                                                icon={faInstagram}
                                                className={styles.instaChromeGlyph}
                                                aria-hidden="true"
                                            />
                                        </span>
                                    </a>

                                    {/* Interactive Highlights Story Strip */}
                                    <div
                                        className={styles.storiesBar}
                                        role="group"
                                        aria-label="Story highlights"
                                    >
                                        {CURATED_POSTS.map((post, idx) => {
                                            const isActive = idx === activeIndex;
                                            return (
                                                <button
                                                    key={`story-${post.id}`}
                                                    type="button"
                                                    onClick={() => goToSlide(idx, true)}
                                                    aria-label={`View ${post.tag} highlight`}
                                                    aria-pressed={isActive}
                                                    className={`${styles.storyItem} ${
                                                        isActive ? styles.storyItemActive : ""
                                                    }`}
                                                >
                                                    <span className={styles.storyRing}>
                                                        <img
                                                            src={post.src}
                                                            alt=""
                                                            width={40}
                                                            height={40}
                                                            loading="lazy"
                                                            decoding="async"
                                                            draggable={false}
                                                            className={styles.storyThumb}
                                                        />
                                                    </span>
                                                    <span className={styles.storyLabel} aria-hidden="true">
                                                        {post.tag}
                                                    </span>
                                                </button>
                                            );
                                        })}
                                    </div>

                                    {/* Interactive Swipeable & Drag-Scrollable Post Viewport */}
                                    <div
                                        className={styles.feedStage}
                                        role="region"
                                        aria-roledescription="carousel"
                                        aria-label="Burger Bhau Instagram posts"
                                        onKeyDown={handleCarouselKeyDown}
                                        onContextMenu={(e) => e.preventDefault()}
                                    >
                                        <div
                                            ref={feedViewportRef}
                                            tabIndex={0}
                                            aria-label="Swipe or use left and right arrows to switch posts"
                                            className={`${styles.feedViewport} ${
                                                isDragging ? styles.feedViewportDragging : ""
                                            }`}
                                            onScroll={handleFeedScroll}
                                            onPointerDown={handleFeedPointerDown}
                                            onPointerMove={handleFeedPointerMove}
                                            onPointerUp={(e) =>
                                                finishFeedDrag(activePost.id, e.pointerType)
                                            }
                                            onPointerCancel={(e) =>
                                                finishFeedDrag(activePost.id, e.pointerType)
                                            }
                                        >
                                            {CURATED_POSTS.map((post, idx) => (
                                                <div
                                                    key={post.id}
                                                    role="group"
                                                    aria-roledescription="slide"
                                                    aria-label={`${idx + 1} of ${CURATED_POSTS.length}: ${post.tag}`}
                                                    className={styles.slideItem}
                                                >
                                                    <img
                                                        src={post.src}
                                                        alt={post.alt}
                                                        width={600}
                                                        height={600}
                                                        loading="lazy"
                                                        decoding="async"
                                                        draggable={false}
                                                        className={styles.postImg}
                                                    />
                                                </div>
                                            ))}
                                        </div>

                                        {/* Paused feedback pill during hover or finger hold */}
                                        <span
                                            className={`${styles.pausedPill} ${
                                                isHoverPaused || isHeldPaused
                                                    ? styles.pausedPillVisible
                                                    : ""
                                            }`}
                                            aria-hidden="true"
                                        >
                                            <FontAwesomeIcon
                                                icon={faPause}
                                                className={styles.pausedPillIcon}
                                            />
                                            <span>Paused</span>
                                        </span>

                                        {/* Current photo index indicator */}
                                        <span className={styles.slideCounterPill} aria-hidden="true">
                                            {activeIndex + 1}/{CURATED_POSTS.length}
                                        </span>

                                        {/* Overlay Prev / Next chevrons */}
                                        <button
                                            type="button"
                                            onClick={() => goToSlide(activeIndex - 1, true)}
                                            className={`${styles.navChevron} ${styles.navPrev}`}
                                            aria-label="Previous post"
                                        >
                                            <FontAwesomeIcon
                                                icon={faChevronLeft}
                                                className={styles.navChevronIcon}
                                                aria-hidden="true"
                                            />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => goToSlide(activeIndex + 1, true)}
                                            className={`${styles.navChevron} ${styles.navNext}`}
                                            aria-label="Next post"
                                        >
                                            <FontAwesomeIcon
                                                icon={faChevronRight}
                                                className={styles.navChevronIcon}
                                                aria-hidden="true"
                                            />
                                        </button>

                                        {/* Double-tap heart burst */}
                                        {showHeartBurst && (
                                            <span className={styles.heartBurst} aria-hidden="true">
                                                <FontAwesomeIcon
                                                    icon={faHeart}
                                                    className={styles.heartBurstIcon}
                                                />
                                            </span>
                                        )}
                                    </div>

                                    {/* Post Footer: Like, Comment, Slide Dots, Save + Active Caption */}
                                    <div className={styles.postFooter}>
                                        <div className={styles.postActionsRow}>
                                            <div className={styles.postActionLeft}>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        triggerHeartBurst(activePost.id, false)
                                                    }
                                                    aria-pressed={isCurrentLiked}
                                                    aria-label={
                                                        isCurrentLiked ? "Unlike post" : "Like post"
                                                    }
                                                    className={`${styles.iconActionBtn} ${
                                                        isCurrentLiked ? styles.heartLiked : ""
                                                    }`}
                                                >
                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        className={styles.actionSvg}
                                                        aria-hidden="true"
                                                    >
                                                        <path
                                                            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
                                                            fill={isCurrentLiked ? "currentColor" : "none"}
                                                            stroke="currentColor"
                                                            strokeWidth={1.9}
                                                            strokeLinejoin="round"
                                                        />
                                                    </svg>
                                                </button>

                                                <a
                                                    href={INSTAGRAM_URL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) =>
                                                        handleInstagramClick(e, "home_phone_comment")
                                                    }
                                                    aria-label="Comment on Instagram"
                                                    className={styles.iconActionLink}
                                                >
                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        className={styles.actionSvg}
                                                        aria-hidden="true"
                                                    >
                                                        <path
                                                            d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth={1.9}
                                                            strokeLinecap="round"
                                                            strokeLinejoin="round"
                                                        />
                                                    </svg>
                                                </a>

                                                <a
                                                    href={INSTAGRAM_URL}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    onClick={(e) =>
                                                        handleInstagramClick(e, "home_phone_share")
                                                    }
                                                    aria-label="Share on Instagram"
                                                    className={styles.iconActionLink}
                                                >
                                                    <svg
                                                        viewBox="0 0 24 24"
                                                        className={styles.actionSvg}
                                                        aria-hidden="true"
                                                    >
                                                        <path
                                                            d="M22 3L2 10.5l7.5 3L19 6l-6.5 9.5 3.5 6.5L22 3z"
                                                            fill="none"
                                                            stroke="currentColor"
                                                            strokeWidth={1.85}
                                                            strokeLinejoin="round"
                                                        />
                                                    </svg>
                                                </a>
                                            </div>

                                            <div
                                                className={styles.slideDots}
                                                role="group"
                                                aria-label="Select post"
                                            >
                                                {CURATED_POSTS.map((p, dotIdx) => {
                                                    const isDotActive = dotIdx === activeIndex;
                                                    return (
                                                        <button
                                                            key={p.id}
                                                            type="button"
                                                            onClick={() => goToSlide(dotIdx, true)}
                                                            aria-label={`Show post ${dotIdx + 1}: ${p.tag}`}
                                                            aria-current={
                                                                isDotActive ? "true" : undefined
                                                            }
                                                            className={`${styles.slideDotBtn} ${
                                                                isDotActive
                                                                    ? styles.slideDotActive
                                                                    : ""
                                                            }`}
                                                        >
                                                            <span
                                                                className={styles.slideDotPill}
                                                                aria-hidden="true"
                                                            />
                                                        </button>
                                                    );
                                                })}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() =>
                                                    setSavedPosts((prev) => ({
                                                        ...prev,
                                                        [activePost.id]: !prev[activePost.id],
                                                    }))
                                                }
                                                aria-pressed={isCurrentSaved}
                                                aria-label={
                                                    isCurrentSaved ? "Remove bookmark" : "Save post"
                                                }
                                                className={`${styles.iconActionBtn} ${
                                                    isCurrentSaved ? styles.bookmarkSaved : ""
                                                }`}
                                            >
                                                <svg
                                                    viewBox="0 0 24 24"
                                                    className={styles.actionSvg}
                                                    aria-hidden="true"
                                                >
                                                    <path
                                                        d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"
                                                        fill={isCurrentSaved ? "currentColor" : "none"}
                                                        stroke="currentColor"
                                                        strokeWidth={1.9}
                                                        strokeLinejoin="round"
                                                    />
                                                </svg>
                                            </button>
                                        </div>

                                        <p className={styles.postCaption} aria-hidden="true">
                                            {activePost.caption}
                                        </p>
                                    </div>

                                    {/* Mobile Instagram Bottom Tab Bar */}
                                    <div
                                        className={styles.phoneBottomNav}
                                        aria-label="Instagram app bar"
                                    >
                                        <button
                                            type="button"
                                            onClick={() => goToSlide(0, true)}
                                            aria-label="Go to first post"
                                            className={`${styles.bottomNavItem} ${styles.bottomNavActive}`}
                                        >
                                            <FontAwesomeIcon
                                                icon={faHouse}
                                                className={styles.bottomNavIcon}
                                                aria-hidden="true"
                                            />
                                        </button>

                                        <a
                                            href={INSTAGRAM_URL}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) =>
                                                handleInstagramClick(e, "home_phone_explore")
                                            }
                                            aria-label="Explore on Instagram"
                                            className={styles.bottomNavItem}
                                        >
                                            <FontAwesomeIcon
                                                icon={faMagnifyingGlass}
                                                className={styles.bottomNavIcon}
                                                aria-hidden="true"
                                            />
                                        </a>

                                        <a
                                            href={INSTAGRAM_URL}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) =>
                                                handleInstagramClick(e, "home_phone_reels")
                                            }
                                            aria-label="Watch reels on Instagram"
                                            className={styles.bottomNavItem}
                                        >
                                            <FontAwesomeIcon
                                                icon={faFilm}
                                                className={styles.bottomNavIcon}
                                                aria-hidden="true"
                                            />
                                        </a>

                                        <a
                                            href={INSTAGRAM_URL}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            onClick={(e) =>
                                                handleInstagramClick(e, "home_phone_profile")
                                            }
                                            aria-label={`Open @${INSTAGRAM_HANDLE} profile`}
                                            className={styles.bottomNavItem}
                                        >
                                            <img
                                                src="/logo-36.webp"
                                                alt=""
                                                width={18}
                                                height={18}
                                                loading="lazy"
                                                decoding="async"
                                                aria-hidden="true"
                                                className={styles.bottomNavAvatar}
                                            />
                                        </a>
                                    </div>

                                    {/* Bottom Mobile Home Indicator Pill */}
                                    <div className={styles.homeIndicatorBar} aria-hidden="true">
                                        <span className={styles.homeIndicatorPill} />
                                    </div>
                                </div>
                            </div>
                        </div>

                        <p className={styles.srOnly} role="status" aria-live="polite">
                            {announcement}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
}
