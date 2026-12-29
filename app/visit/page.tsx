import type { Metadata } from "next";
import { SITE_URL } from "@/lib/siteConfig";
import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import {
    faDiamondTurnRight,
    faPhone,
    faLocationDot,
    faClock,
    faUtensils,
    faArrowRight,
    faCamera,
    faArrowLeft,
} from "@fortawesome/free-solid-svg-icons";
import { STORE, formatTimeStr } from "@/app/data/storeConfig";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/instagram";
import { getDynamicMenuItems } from "@/app/data/menu";
import { buildCompactLocalBusinessJsonLd } from "@/lib/restaurantSchema";
import StoreStatusBadge from "@/app/components/StoreStatusBadge";
import PureVegStamp from "@/app/components/PureVegStamp";
import OrderWaysSection from "@/app/components/OrderWaysSection";
import StickyActionBar from "@/app/components/StickyActionBar";
import LandingFooter from "@/app/components/landing/LandingFooter";
import styles from "./visit.module.css";

export const metadata: Metadata = {
    title: {
        absolute: "Visit & Store Hours | Burger Bhau Kothariya, Rajkot",
    },
    description:
        "Directions and store details for Burger Bhau Kothariya (Beside Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya, Rajkot). Open daily 11 AM to 11 PM.",
    alternates: {
        canonical: `${SITE_URL}/visit/`,
    },
    openGraph: {
        title: "Visit & Store Hours | Burger Bhau Kothariya, Rajkot",
        description:
            "Find Burger Bhau Kothariya at Beside Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya, Rajkot 360004. Open daily 11 AM to 11 PM.",
        url: `${SITE_URL}/visit/`,
        type: "website",
        locale: "en_IN",
        images: ["/hero.webp"],
    },
    twitter: {
        card: "summary_large_image",
        title: "Visit & Store Hours | Burger Bhau Kothariya, Rajkot",
        description:
            "Find Burger Bhau Kothariya on Rolex Road, Rajkot 360004. Open daily 11 AM to 11 PM.",
        images: ["/hero.webp"],
    },
};

const DAY_ORDER = [
    { key: "monday", label: "Monday" },
    { key: "tuesday", label: "Tuesday" },
    { key: "wednesday", label: "Wednesday" },
    { key: "thursday", label: "Thursday" },
    { key: "friday", label: "Friday" },
    { key: "saturday", label: "Saturday" },
    { key: "sunday", label: "Sunday" },
] as const;

export default async function VisitPage() {
    const items = await getDynamicMenuItems();
    const localBusinessJsonLd = buildCompactLocalBusinessJsonLd();
    const topItems = items
        .filter((item) =>
            ["burger-bhau-special", "burger-tandoori-tadka", "fries-loaded", "pizza-cheesy-7"].includes(item.id)
        )
        .slice(0, 4);

    return (
        <div className={styles.page}>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
            />
            <header className={styles.header}>
                <div className={styles.headerInner}>
                    <Link href="/" className={styles.brandLink}>
                        <Image
                            src="/BURGER-BHAU-logo.webp"
                            alt="Burger Bhau Kothariya"
                            width={34}
                            height={34}
                            className={styles.brandImg}
                        />
                        <span className={styles.brandName}>
                            Burger <span className={styles.brandAccent}>Bhau</span>
                            <span className={styles.branchName}>, {STORE.branch}</span>
                        </span>
                    </Link>

                    <nav className={styles.navActions} aria-label="Visit navigation">
                        <Link href="/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faArrowLeft} width={14} height={14} />
                            <span>Home</span>
                        </Link>
                        <Link href="/menu/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faUtensils} width={14} height={14} />
                            <span>Menu</span>
                        </Link>
                        <Link href="/gallery/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faCamera} width={14} height={14} />
                            <span>Gallery</span>
                        </Link>
                        <a
                            href={INSTAGRAM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.navIconLink}
                            aria-label={`Follow @${INSTAGRAM_HANDLE} on Instagram`}
                        >
                            <FontAwesomeIcon icon={faInstagram} width={18} height={18} aria-hidden="true" />
                        </a>
                    </nav>
                </div>
            </header>

            <main className={styles.container}>
                {/* Signboard Hero Plaque */}
                <section className={styles.heroCard} aria-labelledby="visit-hero-title">
                    <div className={styles.signboardHead}>
                        <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                        <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                        <span className={styles.signboardLabel}>Kothariya Parlour &amp; Takeaway Counter</span>
                        <PureVegStamp variant="compact" onBoard />
                    </div>

                    <div className={styles.heroBody}>
                        <div className={styles.statusWrap}>
                            <StoreStatusBadge />
                        </div>

                        <h1 id="visit-hero-title" className={styles.heroTitle}>
                            Visit Our Kothariya Store
                        </h1>
                        <p className={styles.heroSub}>
                            Freshly prepared 100% pure vegetarian burgers, 7-inch pizzas and grilled sandwiches made on order. Beside Axis Bank, Surbhi Possible 3, Rolex Road, Rajkot.
                        </p>

                        <div className={styles.actionRow}>
                            <a
                                href={STORE.mapsDirectionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.primaryBtn}
                            >
                                <FontAwesomeIcon icon={faDiamondTurnRight} width={16} height={16} />
                                <span>Turn-by-Turn Directions</span>
                            </a>
                            <a href={`tel:+${STORE.phone}`} className={styles.secondaryBtn}>
                                <FontAwesomeIcon icon={faPhone} width={16} height={16} />
                                <span>Call +91 95589 41555</span>
                            </a>
                        </div>
                    </div>
                </section>

                {/* Map & Counter Schedule Grid */}
                <section className={styles.mapGrid} aria-label="Store map and address details">
                    <div className={styles.mapWrap}>
                        <iframe
                            src={STORE.mapsEmbedUrl}
                            width="100%"
                            height="100%"
                            style={{ border: 0 }}
                            allowFullScreen
                            loading="lazy"
                            referrerPolicy="no-referrer-when-downgrade"
                            title="Burger Bhau Kothariya, Rajkot Location Map"
                            className={styles.iframe}
                        />
                    </div>

                    <div className={styles.detailsCard}>
                        <span className={`${styles.cornerTickDark} ${styles.cornerTL}`} aria-hidden="true" />
                        <span className={`${styles.cornerTickDark} ${styles.cornerTR}`} aria-hidden="true" />
                        <span className={`${styles.cornerTickDark} ${styles.cornerBL}`} aria-hidden="true" />
                        <span className={`${styles.cornerTickDark} ${styles.cornerBR}`} aria-hidden="true" />

                        <div className={styles.cardSection}>
                            <div className={styles.sectionHeader}>
                                <FontAwesomeIcon icon={faLocationDot} className={styles.sectionIcon} width={15} height={15} />
                                <h2>Location</h2>
                            </div>
                            <address className={styles.address}>
                                <strong>{STORE.name}</strong>
                                <br />
                                {STORE.address.street}
                                <br />
                                {STORE.address.city}, {STORE.address.state} {STORE.address.postalCode}
                            </address>
                            {STORE.address.landmark && (
                                <p className={styles.landmark}>
                                    <strong>Landmark:</strong> {STORE.address.landmark}
                                </p>
                            )}
                            {STORE.visitNote && (
                                <p className={styles.landmark}>
                                    <strong>Parking:</strong> {STORE.visitNote}
                                </p>
                            )}
                        </div>

                        <div className={styles.cardSection}>
                            <div className={styles.sectionHeader}>
                                <FontAwesomeIcon icon={faClock} className={styles.sectionIcon} width={15} height={15} />
                                <h2>Daily Kitchen Hours</h2>
                            </div>
                            <table className={styles.hoursTable}>
                                <tbody>
                                    {DAY_ORDER.map(({ key, label }) => {
                                        const dayHours = STORE.hours[key];
                                        const timeDisplay =
                                            dayHours && dayHours.open && dayHours.close
                                                ? `${formatTimeStr(dayHours.open)} – ${formatTimeStr(dayHours.close)}`
                                                : "Closed";
                                        return (
                                            <tr key={key} className={styles.hourRow}>
                                                <td className={styles.dayCell}>{label}</td>
                                                <td className={styles.timeCell}>{timeDisplay}</td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                            <p className={styles.landmark}>
                                <strong>Festival &amp; Late-Night Hours:</strong> Open all 7 days a week; Navratri open till 2:00 AM, Diwali open till 1:00 AM, and later depending on customer presence.
                            </p>
                        </div>

                        <Link href="/menu/" className={styles.viewMenuCta}>
                            <span>Explore full menu ({items.length} items)</span>
                            <FontAwesomeIcon icon={faArrowRight} width={14} height={14} />
                        </Link>
                    </div>
                </section>

                {/* How to reach us */}
                <section className={styles.popularSection} aria-labelledby="how-to-reach-title">
                    <div className={styles.popularHeadRow}>
                        <h2 id="how-to-reach-title" className={styles.popularTitle}>
                            How to reach us
                        </h2>
                    </div>
                    <div className={styles.detailsCard}>
                        <p className={styles.landmark}>
                            <strong>Landmark:</strong> Look for <strong>Beside Axis Bank, Surbhi Possible 3</strong> on Rolex Road in Kothariya, Rajkot 360004.
                        </p>
                        <p className={styles.landmark}>
                            <strong>Parking:</strong> Plenty of customer parking space outside the store on Rolex Road.
                        </p>
                        {STORE.directionsFromMainRoads.enabled && STORE.directionsFromMainRoads.items.length > 0 && (
                            <div className={styles.landmark}>
                                <strong>From nearby landmarks &amp; main roads:</strong>
                                <ul style={{ margin: "6px 0 0", paddingLeft: "20px", lineHeight: 1.6 }}>
                                    {STORE.directionsFromMainRoads.items.map((line) => (
                                        <li key={line}>{line}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        <div className={styles.actionRow}>
                            <a
                                href={STORE.mapsDirectionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.primaryBtn}
                            >
                                <FontAwesomeIcon icon={faDiamondTurnRight} width={16} height={16} />
                                <span>Open Google Maps Pin</span>
                            </a>
                            <a href={`tel:+${STORE.phone}`} className={styles.secondaryBtn}>
                                <FontAwesomeIcon icon={faPhone} width={16} height={16} />
                                <span>Call +91 95589 41555</span>
                            </a>
                        </div>
                    </div>
                </section>

                <OrderWaysSection compact />

                {topItems.length > 0 && (
                    <section className={styles.popularSection} aria-labelledby="visit-popular-title">
                        <div className={styles.popularHeadRow}>
                            <h2 id="visit-popular-title" className={styles.popularTitle}>
                                Popular items at the counter
                            </h2>
                            <Link href="/menu/" className={styles.popularAllLink}>
                                View full menu
                            </Link>
                        </div>
                        <div className={styles.popularGrid}>
                            {topItems.map((item) => (
                                <Link key={item.id} href={`/menu/#${item.id}`} className={styles.popCard}>
                                    <div className={styles.popImgWrap}>
                                        <Image
                                            src={item.image || "/logo-120.webp"}
                                            alt={`${item.name} at Burger Bhau Kothariya`}
                                            fill
                                            sizes="(max-width: 600px) 50vw, 220px"
                                            className={styles.popImg}
                                        />
                                    </div>
                                    <div className={styles.popInfo}>
                                        <h3 className={styles.popName}>{item.name}</h3>
                                        <span className={styles.popPrice}>
                                            ₹{item.price || (item.variants && item.variants[0]?.price) || 0}
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}
            </main>

            <LandingFooter />
            <StickyActionBar />
        </div>
    );
}
