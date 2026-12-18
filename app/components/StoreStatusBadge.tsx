"use client";

import { useEffect, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMoon } from "@fortawesome/free-solid-svg-icons";
import { getStoreStatus, StoreStatusResult } from "@/app/data/storeConfig";
import { supabase } from "@/lib/supabase";
import styles from "./StoreStatusBadge.module.css";

const SSR_DEFAULT_STATUS: StoreStatusResult = {
    isOpen: true,
    statusText: "Daily 11:00 AM to 11:00 PM IST",
};

export default function StoreStatusBadge() {
    const [status, setStatus] = useState<StoreStatusResult>(SSR_DEFAULT_STATUS);
    const [hasLiveStatus, setHasLiveStatus] = useState(false);

    useEffect(() => {
        setStatus(getStoreStatus());
        setHasLiveStatus(true);

        async function syncSpecialHours() {
            try {
                const { data } = await supabase
                    .from("shop_settings")
                    .select("special_hours")
                    .eq("id", 1)
                    .single();
                if (data && data.special_hours !== undefined) {
                    try {
                        localStorage.setItem("bb_admin_special_hours", JSON.stringify(data.special_hours));
                    } catch {
                        // ignore
                    }
                    setStatus(getStoreStatus(data.special_hours));
                }
            } catch {
                // Keep current status
            }
        }
        syncSpecialHours();

        const handleAdminUpdate = (e?: Event) => {
            const detail = (e as CustomEvent)?.detail;
            setStatus(getStoreStatus(detail !== undefined ? detail : undefined));
        };

        window.addEventListener("bb_special_hours_updated", handleAdminUpdate);
        window.addEventListener("storage", handleAdminUpdate);

        const timer = setInterval(() => {
            setStatus(getStoreStatus());
        }, 30000);

        return () => {
            clearInterval(timer);
            window.removeEventListener("bb_special_hours_updated", handleAdminUpdate);
            window.removeEventListener("storage", handleAdminUpdate);
        };
    }, []);

    if (!status.statusText) return null;

    const isSpecial = hasLiveStatus && Boolean(status.isSpecialHours);
    const badgeStyle = `${styles.badge} ${
        !hasLiveStatus
            ? styles.neutral
            : status.isOpen
              ? isSpecial
                  ? styles.openSpecial
                  : styles.open
              : styles.closed
    }`;

    return (
        <div className={badgeStyle} role="status" aria-live="polite">
            {isSpecial ? (
                <FontAwesomeIcon icon={faMoon} className={styles.moonIcon} aria-hidden="true" />
            ) : (
                <span className={styles.dot} aria-hidden="true" />
            )}
            <span className={styles.text}>{status.statusText}</span>
        </div>
    );
}
