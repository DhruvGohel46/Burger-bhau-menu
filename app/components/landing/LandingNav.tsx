"use client";

import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBagShopping, faDiamondTurnRight, faImages, faUtensils } from "@fortawesome/free-solid-svg-icons";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import { STORE } from "@/app/data/storeConfig";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, handleInstagramClick } from "@/lib/instagram";
import { trackEvent } from "@/lib/analytics";
import { useHasMounted } from "@/lib/useHasMounted";
import { selectCartCount, useCartStore } from "@/app/store/cartStore";
import styles from "./LandingNav.module.css";

export default function LandingNav() {
    const hasMounted = useHasMounted();
    const cartCount = useCartStore(selectCartCount);
    const setIsCartOpen = useCartStore((s) => s.setIsCartOpen);

    const handleDirectionsClick = () => {
        trackEvent("directions_click", { source: "nav" });
    };

    return (
        <header className={styles.header}>
            <div className={styles.inner}>
                <Link href="/" className={styles.brandLink} aria-label="Burger Bhau Kothariya">
                    <div className={styles.brandWrap}>
                        <picture>
                            <source type="image/avif" srcSet="/logo-36.avif 1x, /logo-48.avif 2x" />
                            <source type="image/webp" srcSet="/logo-36.webp 1x, /logo-48.webp 2x" />
                            <img
                                src="/logo-36.webp"
                                alt="Burger Bhau Logo"
                                width={36}
                                height={36}
                                loading="eager"
                                decoding="async"
                                className={styles.logoImage}
                            />
                        </picture>
                        <div className={styles.brandText}>
                            <span className={styles.brandName}>
                                Burger <span className={styles.brandAccent}>Bhau</span>
                            </span>
                            <span className={styles.brandBranch}>{STORE.branch}, Rajkot</span>
                        </div>
                    </div>
                </Link>

                <nav className={styles.navActions} aria-label="Main navigation">
                    <Link href="/menu/" className={styles.menuLink}>
                        <FontAwesomeIcon icon={faUtensils} className={styles.btnIcon} aria-hidden="true" />
                        <span>Menu</span>
                    </Link>

                    <Link href="/gallery/" className={styles.menuLink}>
                        <FontAwesomeIcon icon={faImages} className={styles.btnIcon} aria-hidden="true" />
                        <span>Gallery</span>
                    </Link>

                    {hasMounted && cartCount > 0 && (
                        <button
                            type="button"
                            onClick={() => setIsCartOpen(true)}
                            className={styles.cartBtn}
                            aria-label={`Open order cart with ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
                        >
                            <FontAwesomeIcon icon={faBagShopping} className={styles.btnIcon} aria-hidden="true" />
                            <span className={styles.cartCount}>{cartCount}</span>
                        </button>
                    )}

                    <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleInstagramClick(e, "landing_nav")}
                        className={styles.instaBtn}
                        aria-label={`Follow @${INSTAGRAM_HANDLE} on Instagram`}
                        title={`@${INSTAGRAM_HANDLE} on Instagram`}
                    >
                        <FontAwesomeIcon icon={faInstagram} className={styles.instaIcon} aria-hidden="true" />
                    </a>

                    <a
                        href={STORE.mapsDirectionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={handleDirectionsClick}
                        className={styles.directionsBtn}
                        aria-label="Get directions to Burger Bhau Kothariya"
                    >
                        <FontAwesomeIcon icon={faDiamondTurnRight} className={styles.btnIcon} aria-hidden="true" />
                        <span>Directions</span>
                    </a>
                </nav>
            </div>
        </header>
    );
}
