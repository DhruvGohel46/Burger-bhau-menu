"use client";

import { useEffect, useRef, useState } from "react";
import { selectCartTotal, useCartStore } from "@/app/store/cartStore";
import { buildWhatsAppUrl, buildCallUrl } from "@/app/data/shopConfig";
import { STORE } from "@/app/data/storeConfig";
import { supabase } from "@/lib/supabase";
import { ShopSettings } from "@/lib/types";
import { useHasMounted } from "@/lib/useHasMounted";
import { useFocusTrap } from "@/lib/useFocusTrap";
import styles from "./FloatingActions.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faPhone, faTimes } from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

export default function FloatingActions() {
    const hasMounted = useHasMounted();
    const cartItems = useCartStore((s) => s.cartItems);
    const cartTotal = useCartStore(selectCartTotal);
    const customerName = useCartStore((s) => s.customerName);
    const customerAddress = useCartStore((s) => s.customerAddress);
    const customerPhone = useCartStore((s) => s.customerPhone);

    const [settings, setSettings] = useState<ShopSettings | null>(null);
    const [activeModal, setActiveModal] = useState<"phone" | "whatsapp" | null>(null);
    const modalRef = useRef<HTMLDivElement>(null);

    useFocusTrap(Boolean(activeModal), modalRef, () => setActiveModal(null));

    useEffect(() => {
        async function loadShopSettings() {
            try {
                const { data } = await supabase.from("shop_settings").select("*").eq("id", 1).single();
                if (data) {
                    setSettings(data as ShopSettings);
                }
            } catch {
                // fallback defaults
            }
        }
        loadShopSettings();
    }, []);

    const phoneList = [
        settings?.shop_phone || STORE.phone,
        ...(settings?.additional_phones || []).filter((p) => p && p.trim().length > 0),
    ];

    const whatsappList = [
        settings?.whatsapp_number || STORE.whatsappNumber,
        ...(settings?.additional_whatsapps || []).filter((w) => w && w.trim().length > 0),
    ];

    const handleCallClick = (e: React.MouseEvent) => {
        if (phoneList.length > 1) {
            e.preventDefault();
            setActiveModal("phone");
        }
    };

    const handleWhatsAppClick = (e: React.MouseEvent) => {
        if (whatsappList.length > 1) {
            e.preventDefault();
            setActiveModal("whatsapp");
        }
    };

    const hasCartOffset = hasMounted && cartItems.length > 0;
    const activeWaItems = hasMounted ? cartItems : [];
    const activeWaTotal = hasMounted ? cartTotal : 0;

    return (
        <>
            <div className={`${styles.wrap} ${hasCartOffset ? styles.wrapWithCart : ""}`}>
                <a
                    href={buildCallUrl(phoneList[0])}
                    onClick={handleCallClick}
                    className={`${styles.fab} ${styles.call}`}
                    aria-label="Call Burger Bhau counter"
                >
                    <FontAwesomeIcon icon={faPhone} width={17} height={17} className={styles.fabIcon} aria-hidden="true" />
                    <span>Call Us</span>
                </a>
                <a
                    href={buildWhatsAppUrl(
                        activeWaItems,
                        activeWaTotal,
                        hasMounted ? customerName : undefined,
                        hasMounted ? customerAddress : undefined,
                        hasMounted ? customerPhone : undefined,
                        whatsappList[0]
                    )}
                    onClick={handleWhatsAppClick}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`${styles.fab} ${styles.whatsapp}`}
                    aria-label="Order on WhatsApp"
                >
                    <FontAwesomeIcon icon={faWhatsapp} width={20} height={20} className={styles.fabIcon} aria-hidden="true" />
                    <span>WhatsApp</span>
                </a>
            </div>

            {/* Accessible Multi-Line Contact Dialog */}
            {activeModal && (
                <div
                    className={styles.modalBackdrop}
                    onClick={() => setActiveModal(null)}
                >
                    <div
                        ref={modalRef}
                        className={styles.modalCard}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="floating-lines-modal-title"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={styles.modalHeader}>
                            <h2
                                id="floating-lines-modal-title"
                                className={`${styles.modalTitle} ${
                                    activeModal === "phone" ? styles.modalTitlePhone : styles.modalTitleWa
                                }`}
                            >
                                <FontAwesomeIcon
                                    icon={activeModal === "phone" ? faPhone : faWhatsapp}
                                    width={16}
                                    height={16}
                                    aria-hidden="true"
                                />
                                <span>
                                    {activeModal === "phone" ? "Select call line" : "Select WhatsApp line"}
                                </span>
                            </h2>
                            <button
                                type="button"
                                onClick={() => setActiveModal(null)}
                                className={styles.modalCloseBtn}
                                aria-label="Close contact lines dialog"
                            >
                                <FontAwesomeIcon icon={faTimes} width={16} height={16} />
                            </button>
                        </div>

                        <p className={styles.modalLead}>
                            Choose an available line to reach Burger Bhau Kothariya:
                        </p>

                        <div className={styles.lineList}>
                            {activeModal === "phone"
                                ? phoneList.map((num, i) => (
                                      <a
                                          key={`${num}-${i}`}
                                          href={buildCallUrl(num)}
                                          onClick={() => setActiveModal(null)}
                                          className={styles.lineOption}
                                      >
                                          <span className={styles.lineLabel}>
                                              <FontAwesomeIcon icon={faPhone} width={14} height={14} aria-hidden="true" />
                                              <span>{i === 0 ? "Primary Line" : `Counter Line ${i + 1}`}</span>
                                          </span>
                                          <span className={styles.lineNumPhone}>+{num.replace(/[^0-9]/g, "")}</span>
                                      </a>
                                  ))
                                : whatsappList.map((num, i) => (
                                      <a
                                          key={`${num}-${i}`}
                                          href={buildWhatsAppUrl(
                                              activeWaItems,
                                              activeWaTotal,
                                              hasMounted ? customerName : undefined,
                                              hasMounted ? customerAddress : undefined,
                                              hasMounted ? customerPhone : undefined,
                                              num
                                          )}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          onClick={() => setActiveModal(null)}
                                          className={`${styles.lineOption} ${styles.lineOptionWa}`}
                                      >
                                          <span className={styles.lineLabel}>
                                              <FontAwesomeIcon icon={faWhatsapp} width={16} height={16} aria-hidden="true" />
                                              <span>{i === 0 ? "Main WhatsApp" : `WhatsApp Line ${i + 1}`}</span>
                                          </span>
                                          <span className={styles.lineNumWa}>+{num.replace(/[^0-9]/g, "")}</span>
                                      </a>
                                  ))}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}
