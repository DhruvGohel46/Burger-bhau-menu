"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBagShopping, faImages, faUtensils } from "@fortawesome/free-solid-svg-icons";
import { STORE } from "@/app/data/storeConfig";
import { trackEvent } from "@/lib/analytics";
import StoreStatusBadge from "@/app/components/StoreStatusBadge";
import PureVegStamp from "@/app/components/PureVegStamp";
import DistanceCard from "./DistanceCard";
import styles from "./HeroSection.module.css";

export default function HeroSection() {
    return (
        <section className={styles.hero} aria-labelledby="hero-heading">
            <div className={styles.container}>
                <div className={styles.grid}>
                    <div className={styles.contentCol}>
                        <div className={styles.statusWrap}>
                            <StoreStatusBadge />
                            <PureVegStamp variant="compact" />
                        </div>

                        <h1 id="hero-heading" className={styles.headline}>
                            <span className="sr-only">Burger Bhau Kothariya — </span>
                            {STORE.heroHeadline}
                        </h1>

                        <p className={styles.subline}>
                            {STORE.heroSubline}
                        </p>

                        <DistanceCard />

                        <div className={styles.actions}>
                            <a
                                href="#house-specials"
                                onClick={() => trackEvent("hero_order_click", { source: "hero" })}
                                className={styles.primaryBtn}
                            >
                                <FontAwesomeIcon icon={faBagShopping} className={styles.btnIcon} aria-hidden="true" />
                                <span>Order Fresh Now</span>
                            </a>
                            <Link
                                href="/menu/"
                                onClick={() => trackEvent("menu_viewed", { source: "hero" })}
                                className={styles.secondaryBtn}
                            >
                                <FontAwesomeIcon icon={faUtensils} className={styles.btnIcon} aria-hidden="true" />
                                <span>Explore Menu</span>
                            </Link>
                            <Link
                                href="/gallery/"
                                onClick={() => trackEvent("gallery_viewed", { source: "hero_cta" })}
                                className={styles.secondaryBtn}
                            >
                                <FontAwesomeIcon icon={faImages} className={styles.btnIcon} aria-hidden="true" />
                                <span>Store Gallery</span>
                            </Link>
                        </div>
                    </div>

                    <div className={styles.visualCol}>
                        <div className={styles.imageFrame}>
                            <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                            <Link
                                href="/gallery/"
                                onClick={() => trackEvent("gallery_viewed", { source: "hero_storefront" })}
                                className={styles.imageCardLink}
                                aria-label="Open Burger Bhau store and food gallery"
                            >
                                <div className={styles.imageCard}>
                                    <picture>
                                        <source
                                            type="image/avif"
                                            srcSet="/hero-400.avif 400w, /hero-600.avif 600w, /hero-800.avif 800w, /hero-1200.avif 1200w"
                                            sizes="(max-width: 768px) 100vw, 460px"
                                        />
                                        <source
                                            type="image/webp"
                                            srcSet="/hero-400.webp 400w, /hero-600.webp 600w, /hero-800.webp 800w, /hero-1200.webp 1200w"
                                            sizes="(max-width: 768px) 100vw, 460px"
                                        />
                                        <img
                                            src="/hero.webp"
                                            alt="Burger Bhau outlet storefront beside Axis Bank on Rolex Road, Kothariya, Rajkot"
                                            width={450}
                                            height={520}
                                            fetchPriority="high"
                                            loading="eager"
                                            decoding="async"
                                            className={styles.heroImg}
                                        />
                                    </picture>
                                    <div className={styles.imageOverlay}>
                                        <span className={styles.branchTag}>Besides Axis Bank, Rolex Road — View Gallery</span>
                                    </div>
                                </div>
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}
