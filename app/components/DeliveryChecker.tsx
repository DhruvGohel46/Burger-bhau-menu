// Checks user geolocation against store delivery radii (100m / ₹299 near policy and 400m / ₹500 standard radius).
"use client";

import { useState, useCallback, useEffect } from "react";
import { selectCartTotal, useCartStore } from "@/app/store/cartStore";
import {
    SHOP_LAT,
    SHOP_LNG,
    DELIVERY_RADIUS_METERS,
    MIN_ORDER_FOR_DELIVERY,
    DELIVERY_RADIUS_NEAR,
    MIN_ORDER_NEAR,
    getHaversineDistance,
} from "@/app/data/shopConfig";
import { supabase } from "@/lib/supabase";
import { ShopSettings } from "@/lib/types";
import styles from "./DeliveryChecker.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faLocationDot, faExclamationTriangle, faCheckCircle } from "@fortawesome/free-solid-svg-icons";

export type DeliveryStatus = "idle" | "loading" | "available" | "too_far" | "low_cart" | "error";

export type DeliveryCheckState = {
    status: DeliveryStatus;
    distance: number | null;
    eligible: boolean;
};

export default function DeliveryChecker({
    settings: initialSettings,
    onResult,
    onStatusChange,
}: {
    settings?: ShopSettings | null;
    onResult?: (ok: boolean) => void;
    onStatusChange?: (state: DeliveryCheckState) => void;
}) {
    const cartTotal = useCartStore(selectCartTotal);
    const [status, setStatus] = useState<DeliveryStatus>("idle");
    const [distance, setDistance] = useState<number | null>(null);
    const [settings, setSettings] = useState<ShopSettings | null>(initialSettings || null);

    useEffect(() => {
        if (initialSettings) {
            setSettings(initialSettings);
            return;
        }

        async function loadShopSettings() {
            try {
                const { data } = await supabase.from("shop_settings").select("*").eq("id", 1).single();
                if (data) setSettings(data as ShopSettings);
            } catch {
                // Keep defaults
            }
        }
        loadShopSettings();
    }, [initialSettings]);

    const maxRadiusMeters = settings?.delivery_radius_meters ?? DELIVERY_RADIUS_METERS;
    const minOrderAmount = settings?.min_order_for_delivery ?? MIN_ORDER_FOR_DELIVERY;

    const formatDist = (meters: number) => {
        if (meters >= 1000) {
            return `${(meters / 1000).toFixed(1)} km`;
        }
        return `${meters} m`;
    };

    const emitState = useCallback(
        (nextStatus: DeliveryStatus, nextDistance: number | null, eligible: boolean) => {
            onResult?.(eligible);
            onStatusChange?.({ status: nextStatus, distance: nextDistance, eligible });
        },
        [onResult, onStatusChange]
    );

    const checkDelivery = useCallback(() => {
        if (cartTotal < MIN_ORDER_NEAR) {
            setStatus("low_cart");
            emitState("low_cart", distance, false);
            return;
        }

        if (!navigator.geolocation) {
            setStatus("error");
            emitState("error", null, false);
            return;
        }

        setStatus("loading");
        emitState("loading", distance, false);

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                const dist = getHaversineDistance(
                    pos.coords.latitude,
                    pos.coords.longitude,
                    SHOP_LAT,
                    SHOP_LNG
                );
                const roundedDist = Math.round(dist);
                setDistance(roundedDist);

                const eligibleNear = roundedDist <= DELIVERY_RADIUS_NEAR && cartTotal >= MIN_ORDER_NEAR;
                const eligibleStandard = roundedDist <= maxRadiusMeters && cartTotal >= minOrderAmount;
                const ok = eligibleNear || eligibleStandard;

                const nextStatus: DeliveryStatus = ok
                    ? "available"
                    : roundedDist > maxRadiusMeters
                        ? "too_far"
                        : "low_cart";

                setStatus(nextStatus);
                emitState(nextStatus, roundedDist, ok);
            },
            () => {
                setStatus("error");
                emitState("error", null, false);
            },
            { enableHighAccuracy: false, timeout: 15000 }
        );
    }, [cartTotal, distance, emitState, maxRadiusMeters, minOrderAmount]);

    // Re-evaluate status cleanly when cartTotal or shop settings change after a distance check
    useEffect(() => {
        if (cartTotal < MIN_ORDER_NEAR) {
            if (status !== "idle") {
                setStatus("low_cart");
            }
            emitState(status === "idle" ? "low_cart" : "low_cart", distance, false);
            return;
        }

        if (distance !== null) {
            const eligibleNear = distance <= DELIVERY_RADIUS_NEAR && cartTotal >= MIN_ORDER_NEAR;
            const eligibleStandard = distance <= maxRadiusMeters && cartTotal >= minOrderAmount;
            const ok = eligibleNear || eligibleStandard;
            const nextStatus: DeliveryStatus = ok
                ? "available"
                : distance > maxRadiusMeters
                    ? "too_far"
                    : "low_cart";
            setStatus(nextStatus);
            emitState(nextStatus, distance, ok);
        } else {
            emitState(status, null, cartTotal >= minOrderAmount);
        }
    }, [cartTotal, distance, maxRadiusMeters, minOrderAmount, status, emitState]);

    if (cartTotal < MIN_ORDER_NEAR) {
        return (
            <div className={`${styles.badge} ${styles.warning}`}>
                <span className={`${styles.icon} ${styles.iconWarn}`} aria-hidden="true">
                    <FontAwesomeIcon icon={faExclamationTriangle} width={16} height={16} />
                </span>
                <div>
                    <strong className={styles.badgeTitle}>
                        Store delivery minimum: ₹{MIN_ORDER_NEAR} (within {DELIVERY_RADIUS_NEAR}m) or ₹{minOrderAmount} (within {maxRadiusMeters}m)
                    </strong>
                    <span className={styles.sub}>
                        Current cart is ₹{cartTotal}. Self Pickup at counter or Rapido Parcel are available for any order amount.
                    </span>
                </div>
            </div>
        );
    }

    if (status === "idle") {
        return (
            <div className={styles.idleBox}>
                <p className={styles.policyNote}>
                    Store delivery rules: within {DELIVERY_RADIUS_NEAR}m (₹{MIN_ORDER_NEAR} min) or within {formatDist(maxRadiusMeters)} (₹{minOrderAmount} min). Payment via UPI required.
                </p>
                <button type="button" onClick={checkDelivery} className={styles.checkBtn}>
                    <FontAwesomeIcon icon={faLocationDot} width={14} height={14} aria-hidden="true" />
                    <span>Check Delivery Distance &amp; Eligibility</span>
                </button>
            </div>
        );
    }

    if (status === "loading") {
        return (
            <div className={`${styles.badge} ${styles.neutral}`} role="status">
                <span className={`${styles.icon} ${styles.iconWarn}`} aria-hidden="true">
                    <FontAwesomeIcon icon={faLocationDot} width={16} height={16} />
                </span>
                <div>
                    <strong className={styles.badgeTitle}>Checking your distance from Kothariya store...</strong>
                    <span className={styles.sub}>Please allow location access if prompted.</span>
                </div>
            </div>
        );
    }

    if (status === "available" && distance !== null) {
        const appliedRule =
            distance <= DELIVERY_RADIUS_NEAR
                ? `within ${DELIVERY_RADIUS_NEAR}m near radius (₹${MIN_ORDER_NEAR} min)`
                : `within ${formatDist(maxRadiusMeters)} standard radius (₹${minOrderAmount} min)`;
        return (
            <div className={`${styles.badge} ${styles.available}`} role="status">
                <span className={`${styles.icon} ${styles.iconSuccess}`} aria-hidden="true">
                    <FontAwesomeIcon icon={faCheckCircle} width={16} height={16} />
                </span>
                <div>
                    <strong className={styles.badgeTitle}>Store Local Delivery Eligible</strong>
                    <span className={styles.sub}>
                        You are {formatDist(distance)} away, {appliedRule}. Proceed to UPI checkout below.
                    </span>
                </div>
            </div>
        );
    }

    if (status === "error") {
        return (
            <div className={`${styles.badge} ${styles.unavailable}`} role="status">
                <span className={`${styles.icon} ${styles.iconError}`} aria-hidden="true">
                    <FontAwesomeIcon icon={faLocationDot} width={16} height={16} />
                </span>
                <div>
                    <strong className={styles.badgeTitle}>Location unavailable</strong>
                    <span className={styles.sub}>
                        Enable location access to verify {formatDist(maxRadiusMeters)} distance eligibility, or choose Rapido Parcel / Self Pickup.
                    </span>
                    <button type="button" onClick={checkDelivery} className={styles.retryBtn}>
                        Try Again
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className={`${styles.badge} ${styles.unavailable}`} role="status">
            <span className={`${styles.icon} ${styles.iconError}`} aria-hidden="true">
                <FontAwesomeIcon icon={faExclamationTriangle} width={16} height={16} />
            </span>
            <div>
                <strong className={styles.badgeTitle}>Outside Store Delivery Criteria</strong>
                <span className={styles.sub}>
                    {status === "too_far" && distance !== null && `Distance is ${formatDist(distance)} (Burger Bhau delivers up to ${formatDist(maxRadiusMeters)}).`}
                    {status === "low_cart" && distance !== null && `At ${formatDist(distance)}, minimum store delivery order is ₹${minOrderAmount} (₹${MIN_ORDER_NEAR} within ${DELIVERY_RADIUS_NEAR}m). Current cart: ₹${cartTotal}.`}
                    {" "}Self Pickup at counter or Rapido Parcel (book your own rider) are available.
                </span>
            </div>
        </div>
    );
}
