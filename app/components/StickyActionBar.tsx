"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faDiamondTurnRight, faPhone } from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { STORE } from "@/app/data/storeConfig";
import { buildWhatsAppUrl } from "@/app/data/shopConfig";
import { trackEvent } from "@/lib/analytics";
import { useHasMounted } from "@/lib/useHasMounted";
import { useCartStore } from "@/app/store/cartStore";
import styles from "./StickyActionBar.module.css";

export default function StickyActionBar() {
    const hasMounted = useHasMounted();
    const cartCount = useCartStore((s) => s.cartItems.length);

    if (hasMounted && cartCount > 0) {
        return null;
    }

    const handleDirectionsClick = () => {
        trackEvent("directions_click", { source: "sticky_bar" });
    };

    const handleCallClick = () => {
        trackEvent("call_click", { source: "sticky_bar" });
    };

    const handleWhatsappClick = () => {
        trackEvent("whatsapp_order_click", { source: "sticky_bar" });
    };

    const whatsappHref = buildWhatsAppUrl([], 0, undefined, undefined, undefined, STORE.whatsappNumber);

    return (
        <aside className={styles.bar} aria-label="Quick store actions">
            <div className={styles.inner}>
                <a
                    href={`tel:+${STORE.phone}`}
                    onClick={handleCallClick}
                    className={styles.secondaryBtn}
                >
                    <FontAwesomeIcon icon={faPhone} className={styles.icon} aria-hidden="true" />
                    <span>Call</span>
                </a>
                <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleWhatsappClick}
                    className={styles.whatsappBtn}
                >
                    <FontAwesomeIcon icon={faWhatsapp} className={styles.icon} aria-hidden="true" />
                    <span>WhatsApp</span>
                </a>
                <a
                    href={STORE.mapsDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={handleDirectionsClick}
                    className={styles.primaryBtn}
                >
                    <FontAwesomeIcon icon={faDiamondTurnRight} className={styles.icon} aria-hidden="true" />
                    <span>Directions</span>
                </a>
            </div>
        </aside>
    );
}
