import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faDiamondTurnRight,
    faLocationDot,
    faMotorcycle,
    faPhone,
    faStore,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { STORE } from "@/app/data/storeConfig";
import styles from "./OrderWaysSection.module.css";

interface OrderWaysSectionProps {
    heading?: string;
    id?: string;
    compact?: boolean;
}

export default function OrderWaysSection({
    heading = "Ways to order",
    id = "ways-to-order",
    compact = false,
}: OrderWaysSectionProps) {
    const waHref = `https://wa.me/${STORE.whatsappNumber}?text=${encodeURIComponent(
        "Hi Burger Bhau Kothariya, I would like to place an order."
    )}`;

    return (
        <section
            id={id}
            className={`${styles.section} ${compact ? styles.compact : ""}`}
            aria-labelledby={`${id}-heading`}
        >
            <div className={styles.inner}>
                <div className={styles.head}>
                    <h2 id={`${id}-heading`} className={styles.heading}>
                        {heading}
                    </h2>
                    <p className={styles.sub}>
                        Pickup and visit are open to everyone across Rajkot. Store delivery (own riders) is within 3 km of our Kothariya store (min ₹299, ₹30 delivery charge). You can also order on Swiggy or book your own Rapido Parcel rider across Rajkot.
                    </p>
                </div>

                <div className={styles.grid}>
                    <article className={styles.card}>
                        <div className={styles.iconWrap} aria-hidden="true">
                            <FontAwesomeIcon icon={faStore} width={18} height={18} />
                        </div>
                        <h3 className={styles.cardTitle}>Pickup &amp; Visit (All of Rajkot)</h3>
                        <p className={styles.cardCopy}>
                            Visit {STORE.name} at {STORE.address.street}, {STORE.address.city}, {STORE.address.state} {STORE.address.postalCode}. Open daily 11:00 AM to 11:00 PM IST with plenty of customer parking space outside on Rolex Road.
                        </p>
                        <footer className={styles.cardFooter}>
                            <a
                                href={STORE.mapsDirectionsUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.btnPrimary}
                            >
                                <FontAwesomeIcon icon={faDiamondTurnRight} width={14} height={14} aria-hidden="true" />
                                <span>Get Directions</span>
                            </a>
                            <Link href="/visit/" className={styles.btnGhost}>
                                <FontAwesomeIcon icon={faLocationDot} width={14} height={14} aria-hidden="true" />
                                <span>Store details</span>
                            </Link>
                        </footer>
                    </article>

                    <article className={styles.card}>
                        <div className={styles.iconWrap} aria-hidden="true">
                            <FontAwesomeIcon icon={faMotorcycle} width={18} height={18} />
                        </div>
                        <h3 className={styles.cardTitle}>Delivery within 3 km (Own Riders)</h3>
                        <p className={styles.cardCopy}>
                            Our own riders deliver within 3 km of our Kothariya store on Rolex Road (minimum order ₹299, delivery charge ₹30). You can also check Swiggy availability nearby. Store delivery is not available across all of Rajkot.
                        </p>
                        <footer className={styles.cardFooter}>
                            <a
                                href={STORE.socialLinks.swiggy}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.btnPrimary}
                            >
                                <span>Order on Swiggy</span>
                            </a>
                            <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.btnWhatsApp}
                            >
                                <FontAwesomeIcon icon={faWhatsapp} width={15} height={15} aria-hidden="true" />
                                <span>WhatsApp</span>
                            </a>
                        </footer>
                    </article>

                    <article className={styles.card}>
                        <div className={styles.iconWrap} aria-hidden="true">
                            <FontAwesomeIcon icon={faPhone} width={18} height={18} />
                        </div>
                        <h3 className={styles.cardTitle}>Rapido Parcel, Call or WhatsApp</h3>
                        <p className={styles.cardCopy}>
                            Outside 3 km in Rajkot, you can book your own Rapido Parcel rider once your order is ready, or call ahead for pickup timing. Website checkout accepts UPI QR with transaction ID (UTR) verification.
                        </p>
                        <footer className={styles.cardFooter}>
                            <a href={`tel:+${STORE.phone}`} className={styles.btnPrimary}>
                                <FontAwesomeIcon icon={faPhone} width={14} height={14} aria-hidden="true" />
                                <span>Call {STORE.phoneDisplay}</span>
                            </a>
                            <a
                                href={waHref}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.btnWhatsApp}
                            >
                                <FontAwesomeIcon icon={faWhatsapp} width={15} height={15} aria-hidden="true" />
                                <span>Chat on WhatsApp</span>
                            </a>
                        </footer>
                    </article>
                </div>
            </div>
        </section>
    );
}
