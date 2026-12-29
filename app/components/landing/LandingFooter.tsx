"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone, faDiamondTurnRight, faStar } from "@fortawesome/free-solid-svg-icons";
import { faInstagram, faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { STORE } from "@/app/data/storeConfig";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, handleInstagramClick } from "@/lib/instagram";
import { buildWhatsAppUrl } from "@/app/data/shopConfig";
import { trackEvent } from "@/lib/analytics";
import PureVegStamp from "@/app/components/PureVegStamp";
import styles from "./LandingFooter.module.css";

export default function LandingFooter() {
    const [year, setYear] = useState(2026);

    useEffect(() => {
        setYear(new Date().getFullYear());
    }, []);

    const whatsappOrderHref = buildWhatsAppUrl(
        [],
        0,
        undefined,
        undefined,
        undefined,
        STORE.whatsappNumber
    );

    const socialEntries = [
        { label: "Swiggy", href: STORE.socialLinks?.swiggy },
    ].filter((s): s is { label: string; href: string } => Boolean(s.href && s.href.startsWith("http")));

    return (
        <footer className={styles.footer} role="contentinfo">
            <div className={styles.container}>
                <div className={styles.topRow}>
                    <div className={styles.brandCol}>
                        <div className={styles.logoRow}>
                            <picture>
                                <source type="image/avif" srcSet="/logo-48.avif 1x, /logo-120.avif 2x" />
                                <source type="image/webp" srcSet="/logo-48.webp 1x, /logo-120.webp 2x" />
                                <img
                                    src="/logo-48.webp"
                                    alt="Burger Bhau Kothariya Logo"
                                    width={44}
                                    height={44}
                                    loading="lazy"
                                    decoding="async"
                                    className={styles.logoImg}
                                />
                            </picture>
                            <div>
                                <span className={styles.brandTitle}>
                                    Burger <span className={styles.brandAccent}>Bhau</span>
                                </span>
                                <span className={styles.branchSub}>{STORE.branch}, Rajkot</span>
                            </div>
                        </div>
                        <p className={styles.brandBio}>
                            100% pure vegetarian burgers, 7-inch pizzas, grilled sandwiches, garlic bread, and loaded fries prepared fresh on order at Rolex Road, Kothariya.
                        </p>
                        <div className={styles.brandBadgesRow}>
                            <PureVegStamp variant="seal" className={styles.pureVegPill} />
                            <a
                                href={INSTAGRAM_URL}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => handleInstagramClick(e, "footer_badge")}
                                className={styles.instaChip}
                                aria-label={`Follow @${INSTAGRAM_HANDLE} on Instagram`}
                            >
                                <FontAwesomeIcon icon={faInstagram} className={styles.instaPulseIcon} aria-hidden="true" />
                                <span>@{INSTAGRAM_HANDLE}</span>
                            </a>
                        </div>
                    </div>

                    <div className={styles.linksCol}>
                        <h2 className={styles.colTitle}>Browse by type</h2>
                        <ul className={styles.linkList}>
                            <li>
                                <Link href="/burgers-in-rajkot/" className={styles.navLink}>Pure Veg Burgers</Link>
                            </li>
                            <li>
                                <Link href="/pizza-in-rajkot/" className={styles.navLink}>7-inch Pizza</Link>
                            </li>
                            <li>
                                <Link href="/pure-veg-fast-food-rajkot/" className={styles.navLink}>Pure Veg Fast Food</Link>
                            </li>
                            <li>
                                <Link href="/menu/" className={styles.navLink}>Full Menu &amp; Prices</Link>
                            </li>
                        </ul>
                    </div>

                    <div className={styles.linksCol}>
                        <h2 className={styles.colTitle}>Navigation</h2>
                        <ul className={styles.linkList}>
                            <li>
                                <Link href="/" className={styles.navLink}>Home</Link>
                            </li>
                            <li>
                                <Link href="/menu/" className={styles.navLink}>Menu &amp; Prices</Link>
                            </li>
                            <li>
                                <Link href="/gallery/" className={styles.navLink}>Photo Gallery</Link>
                            </li>
                            <li>
                                <Link href="/visit/" className={styles.navLink}>Visit &amp; Hours</Link>
                            </li>
                            {STORE.googleReviews?.writeReviewUrl && (
                                <li>
                                    <a
                                        href={STORE.googleReviews.writeReviewUrl}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={() => trackEvent("google_review_click", { source: "footer" })}
                                        className={styles.navLink}
                                    >
                                        <FontAwesomeIcon icon={faStar} aria-hidden="true" width={13} height={13} />
                                        <span>Leave a Google review</span>
                                    </a>
                                </li>
                            )}
                            <li>
                                <a
                                    href={INSTAGRAM_URL}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => handleInstagramClick(e, "footer_nav")}
                                    className={styles.navLink}
                                >
                                    <FontAwesomeIcon icon={faInstagram} className={styles.instaPulseIcon} aria-hidden="true" width={15} height={15} />
                                    <span>Instagram (@{INSTAGRAM_HANDLE})</span>
                                </a>
                            </li>
                            {socialEntries.map((social) => (
                                <li key={social.label}>
                                    <a
                                        href={social.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.navLink}
                                    >
                                        {social.label}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </div>

                    <div className={styles.contactCol}>
                        <h2 className={styles.colTitle}>Visit &amp; Contact</h2>
                        <address className={styles.addressLine}>
                            <strong>{STORE.name}</strong>
                            <br />
                            {STORE.address.street}, {STORE.address.city}, {STORE.address.state} {STORE.address.postalCode}
                        </address>
                        <p className={styles.hoursLine}>
                            Open all 7 days: 11:00 AM to 11:00 PM IST (Festivals: Navratri till 2:00 AM, Diwali till 1:00 AM)
                        </p>
                        <p className={styles.phoneLine}>
                            Phone:{" "}
                            <a href={`tel:+${STORE.phone}`} className={styles.phoneLink}>
                                {STORE.phoneDisplay || "+91 95589 41555"}
                            </a>
                        </p>
                        <div className={styles.contactActions}>
                            <a
                                href={STORE.mapsDirectionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => trackEvent("directions_click", { source: "footer" })}
                                className={styles.actionBtn}
                            >
                                <FontAwesomeIcon icon={faDiamondTurnRight} aria-hidden="true" />
                                <span>Directions</span>
                            </a>
                            <a
                                href={`tel:+${STORE.phone}`}
                                onClick={() => trackEvent("call_click", { source: "footer" })}
                                className={styles.actionBtn}
                            >
                                <FontAwesomeIcon icon={faPhone} aria-hidden="true" />
                                <span>Call</span>
                            </a>
                            <a
                                href={whatsappOrderHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={() => trackEvent("whatsapp_order_click", { source: "footer" })}
                                className={`${styles.actionBtn} ${styles.waBtn}`}
                                aria-label="Order via WhatsApp"
                            >
                                <FontAwesomeIcon icon={faWhatsapp} aria-hidden="true" />
                                <span>WhatsApp</span>
                            </a>
                        </div>
                    </div>
                </div>

                <div className={styles.bottomBar}>
                    <p className={styles.copyright}>
                        © {year} {STORE.name}. All rights reserved.
                    </p>
                    <p className={styles.colophon}>
                        {STORE.address.street}, {STORE.address.city} {STORE.address.postalCode}
                    </p>
                </div>
            </div>
        </footer>
    );
}
