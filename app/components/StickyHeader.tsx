"use client";

import Link from "next/link";
import { useState } from "react";
import { useAuthStore } from "@/store/authStore";
import { STORE } from "@/app/data/storeConfig";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, handleInstagramClick } from "@/lib/instagram";
import { trackEvent } from "@/lib/analytics";
import styles from "./StickyHeader.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowLeft,
    faDiamondTurnRight,
    faShareNodes,
    faUser,
    faBoxOpen,
} from "@fortawesome/free-solid-svg-icons";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";

export default function StickyHeader() {
    const { user } = useAuthStore();
    const [copied, setCopied] = useState(false);

    const handleShare = async () => {
        const shareData = {
            title: `${STORE.shortName || STORE.name} Menu`,
            text: `Check out ${STORE.name} Menu: freshly made pure veg burgers, pizzas, and snacks in Kothariya, Rajkot.`,
            url: STORE.websiteUrl,
        };

        if (navigator.share) {
            try {
                await navigator.share(shareData);
            } catch {
                // User cancelled share
            }
        } else {
            try {
                await navigator.clipboard.writeText(`${shareData.text}\n${shareData.url}`);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            } catch {
                // Clipboard failed
            }
        }
    };

    return (
        <header className={`${styles.header} safe-top`}>
            <div className={styles.inner}>
                {/* Left Side: Back Button & Brand */}
                <div className={styles.leftGroup}>
                    <Link href="/" className={styles.backBtn} aria-label="Back to home page">
                        <FontAwesomeIcon icon={faArrowLeft} className={styles.backIcon} />
                        <span className={styles.backText}>Home</span>
                    </Link>

                    <Link href="/" className={styles.brandLink} aria-label="Burger Bhau Kothariya Home">
                        <div className={styles.brandWrap}>
                            <img
                                src="/BURGER-BHAU-logo.webp"
                                alt="Burger Bhau Logo"
                                width={36}
                                height={36}
                                className={styles.logoImage}
                            />
                            <div className={styles.brandText}>
                                <span className={styles.brandName}>
                                    Burger <span className={styles.brandAccent}>Bhau</span>
                                </span>
                                <span className={styles.brandBranch}>{STORE.branch}, Rajkot</span>
                            </div>
                        </div>
                    </Link>
                </div>

                {/* Right Side Actions */}
                <div className={styles.actions}>
                    <a
                        href={STORE.mapsDirectionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => trackEvent("directions_click", { source: "menu_header" })}
                        className={styles.directionsBtn}
                        aria-label="Get directions to store"
                    >
                        <FontAwesomeIcon icon={faDiamondTurnRight} className={styles.btnIcon} />
                        <span className={styles.directionsText}>Directions</span>
                    </a>

                    <Link
                        href={user ? "/profile/" : "/login/"}
                        className={styles.actionBtn}
                        aria-label={user ? "My profile" : "Customer login"}
                        rel="nofollow"
                    >
                        <FontAwesomeIcon icon={faUser} className={styles.actionSvg} />
                        <span className={styles.actionLabel}>{user ? "Profile" : "Login"}</span>
                    </Link>

                    {user && (
                        <Link
                            href="/orders/"
                            className={styles.actionBtn}
                            aria-label="My orders"
                            rel="nofollow"
                        >
                            <FontAwesomeIcon icon={faBoxOpen} className={styles.actionSvg} />
                            <span className={styles.actionLabel}>Orders</span>
                        </Link>
                    )}

                    <a
                        href={INSTAGRAM_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => handleInstagramClick(e, "sticky_header")}
                        className={styles.instaBtn}
                        aria-label={`Follow @${INSTAGRAM_HANDLE} on Instagram`}
                        title={`@${INSTAGRAM_HANDLE}`}
                    >
                        <FontAwesomeIcon icon={faInstagram} className={styles.instaIcon} aria-hidden="true" />
                    </a>

                    <button
                        type="button"
                        onClick={handleShare}
                        className={`${styles.actionBtn} ${styles.shareBtn}`}
                        aria-label="Share menu"
                    >
                        <FontAwesomeIcon icon={faShareNodes} className={styles.actionSvg} />
                        <span className={styles.actionLabel}>Share</span>
                        {copied && <span className={styles.copiedToast}>Copied</span>}
                    </button>
                </div>
            </div>
        </header>
    );
}
