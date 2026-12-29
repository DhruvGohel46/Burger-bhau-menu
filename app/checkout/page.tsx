"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useCartStore, selectCartTotal, type CartItem } from "@/app/store/cartStore";
import { useAuthStore } from "@/store/authStore";
import { supabase } from "@/lib/supabase";
import {
    buildCallUrl,
    buildWhatsAppUrl,
    DELIVERY_CHARGE_LOCAL,
    DELIVERY_RADIUS_NEAR,
    MIN_ORDER_FOR_DELIVERY,
    MIN_ORDER_NEAR,
} from "@/app/data/shopConfig";
import { getStoreStatus, STORE } from "@/app/data/storeConfig";
import { DeliveryMethod, ShopSettings } from "@/lib/types";
import { useHasMounted } from "@/lib/useHasMounted";
import PureVegStamp from "@/app/components/PureVegStamp";
import DeliveryChecker, { type DeliveryCheckState } from "@/app/components/DeliveryChecker";
import LandingFooter from "@/app/components/landing/LandingFooter";
import styles from "./checkout.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowLeft,
    faStore,
    faMotorcycle,
    faTruckFast,
    faHeadset,
    faPhone,
    faQrcode,
    faCheckCircle,
    faExclamationTriangle,
    faClock,
    faCopy,
    faLock,
} from "@fortawesome/free-solid-svg-icons";
import { faInstagram, faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, handleInstagramClick } from "@/lib/instagram";

type FieldErrors = {
    name?: string;
    phone?: string;
    houseFlat?: string;
    area?: string;
    pincode?: string;
    utr?: string;
};

type GuestOrderConfirmation = {
    id: string;
    orderNumber?: number | null;
    savedToKdd: boolean;
    customerName: string;
    customerPhone: string;
    customerAddress: string;
    deliveryMethod: DeliveryMethod;
    utr: string;
    notes: string;
    items: CartItem[];
    total: number;
    createdAt: string;
};

function normalizeIndianPhone(raw: string): string | null {
    const cleaned = raw.replace(/[\s\-()]/g, "");
    let digits = cleaned.replace(/^\+/, "");
    if (digits.startsWith("91") && digits.length === 12) {
        digits = digits.slice(2);
    } else if (digits.startsWith("0") && digits.length === 11) {
        digits = digits.slice(1);
    }
    if (/^[6-9]\d{9}$/.test(digits)) {
        return digits;
    }
    return null;
}

function formatFulfillmentTitle(method: DeliveryMethod): string {
    switch (method) {
        case "pickup":
            return "Self Pickup at Counter";
        case "local_delivery":
            return "Local Delivery (Delivered by Us)";
        case "rapido":
            return "Rapido Parcel (Book Own Rider)";
        case "contact":
            return "Contact Store Directly";
    }
}

export default function CheckoutPage() {
    const router = useRouter();
    const hasMounted = useHasMounted();

    const {
        cartItems,
        clearCart,
        customerName: storedName,
        customerPhone: storedPhone,
        customerAddress: storedAddress,
        setCustomerName,
        setCustomerPhone,
        setCustomerAddress,
    } = useCartStore();
    const cartTotal = useCartStore(selectCartTotal);
    const { user, profile, fetchProfile } = useAuthStore();

    // Single Unified UPI Checkout Gateway: Step 1 = Details & Delivery, Step 2 = Scan & Pay via UPI + UTR
    const [step, setStep] = useState<1 | 2>(1);
    const [copiedUpi, setCopiedUpi] = useState(false);
    const [isOrderPlaced, setIsOrderPlaced] = useState(false);
    const [guestConfirmation, setGuestConfirmation] = useState<GuestOrderConfirmation | null>(null);
    const [errors, setErrors] = useState<FieldErrors>({});
    const didPrefillRef = useRef(false);

    // Customer & Address Fields
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [houseFlat, setHouseFlat] = useState("");
    const [area, setArea] = useState("");
    const [landmark, setLandmark] = useState("");
    const [city, setCity] = useState("Rajkot");
    const [pincode, setPincode] = useState("360004");
    const [notes, setNotes] = useState("");

    // Fulfillment & UPI Payment
    const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>("pickup");
    const [deliveryCheck, setDeliveryCheck] = useState<DeliveryCheckState>({
        status: "idle",
        distance: null,
        eligible: false,
    });
    const [utr, setUtr] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState("");

    // Dynamic Shop Settings
    const [settings, setSettings] = useState<ShopSettings>({
        id: 1,
        shop_name: STORE.name,
        restaurant_name: STORE.name,
        shop_phone: STORE.phone,
        whatsapp_number: STORE.whatsappNumber,
        address: `${STORE.address.street}, ${STORE.address.city}`,
        google_maps_url: STORE.mapsDirectionsUrl,
        upi_id: "",
        upi_name: "",
        qr_code_url: "",
        opening_hours: "11:00 AM - 11:00 PM",
        delivery_radius_meters: 3000,
        min_order_for_delivery: MIN_ORDER_FOR_DELIVERY,
    });

    useEffect(() => {
        async function loadSettings() {
            try {
                const { data } = await supabase.from("shop_settings").select("*").eq("id", 1).single();
                if (data) {
                    setSettings(data as ShopSettings);
                }
            } catch {
                // Keep defaults
            }
        }
        loadSettings();
    }, []);

    // One-time prefill from persisted cart customer fields on mount
    useEffect(() => {
        if (!hasMounted || didPrefillRef.current) return;
        didPrefillRef.current = true;
        if (storedName) setName((prev) => prev || storedName);
        if (storedPhone) setPhone((prev) => prev || storedPhone);
        if (storedAddress) {
            const firstComma = storedAddress.indexOf(",");
            if (firstComma !== -1) {
                const parsedHouse = storedAddress.slice(0, firstComma).trim();
                const parsedArea = storedAddress.slice(firstComma + 1).trim();
                setHouseFlat((prev) => prev || parsedHouse);
                if (parsedArea) setArea((prev) => prev || parsedArea);
            } else {
                setHouseFlat((prev) => prev || storedAddress.trim());
            }
        }
    }, [hasMounted, storedName, storedPhone, storedAddress]);

    // Prefill from authenticated Supabase profile when available
    useEffect(() => {
        if (!profile) return;
        if (profile.name) setName((prev) => prev || profile.name);
        if (profile.phone) setPhone((prev) => prev || profile.phone);

        let hFlat = profile.house_flat || "";
        let aArea = profile.area || "";

        if (profile.address) {
            const firstCommaIndex = profile.address.indexOf(",");
            if (firstCommaIndex !== -1) {
                if (!hFlat) hFlat = profile.address.slice(0, firstCommaIndex).trim();
                if (!aArea) aArea = profile.address.slice(firstCommaIndex + 1).trim();
            } else if (!hFlat) {
                hFlat = profile.address.trim();
            }
        }

        if (hFlat) setHouseFlat((prev) => prev || hFlat);
        if (aArea) setArea((prev) => prev || aArea);
        if (profile.landmark) setLandmark((prev) => prev || profile.landmark || "");
        if (profile.city) setCity(profile.city);
        if (profile.pincode) setPincode(profile.pincode);
    }, [profile]);

    const handleCopyUpi = () => {
        if (settings.upi_id && typeof navigator !== "undefined" && navigator.clipboard) {
            navigator.clipboard.writeText(settings.upi_id);
            setCopiedUpi(true);
            setTimeout(() => setCopiedUpi(false), 2000);
        }
    };

    const storeStatus = hasMounted ? getStoreStatus() : null;
    const isStoreClosed = Boolean(storeStatus && storeStatus.statusText && !storeStatus.isOpen);

    const configuredUpiId = (settings.upi_id || "").trim();
    const isDeprecatedPlaceholderUpi =
        configuredUpiId.toLowerCase().split("@").join(":") === "burgerbhau:upi";
    const hasConfiguredUpi = Boolean(configuredUpiId && !isDeprecatedPlaceholderUpi);
    const configuredQrUrl = (settings.qr_code_url || "").trim();
    const hasConfiguredQr = Boolean(
        configuredQrUrl && !configuredQrUrl.includes("BURGER-BHAU-logo.webp")
    );

    const maxRadiusMeters = 3000;
    const minOrderStandard = MIN_ORDER_FOR_DELIVERY;
    const deliveryCharge = deliveryMethod === "local_delivery" ? DELIVERY_CHARGE_LOCAL : 0;
    const payableTotal = cartTotal + deliveryCharge;
    const requiresAddress = deliveryMethod === "local_delivery" || deliveryMethod === "rapido";

    const fullAddress = requiresAddress
        ? `${houseFlat.trim()}, ${area.trim()}, ${landmark.trim() ? `${landmark.trim()}, ` : ""}${city.trim()} - ${pincode.trim()}`
        : houseFlat.trim() || area.trim()
            ? `${houseFlat.trim()}${houseFlat.trim() && area.trim() ? ", " : ""}${area.trim()}, ${city.trim()} - ${pincode.trim()}`
            : deliveryMethod === "contact"
                ? "Contact Store Fulfillment, Burger Bhau Kothariya"
                : "Self Pickup at Counter, Burger Bhau Kothariya";

    const handleNextStep = (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");

        if (deliveryMethod === "local_delivery" && !user) {
            setErrorMsg(
                "Sign in is required for Burger Bhau Local Delivery. Sign in or create an account above, or switch to Self Pickup or Rapido Parcel to check out without an account."
            );
            return;
        }

        const nextErrors: FieldErrors = {};
        const trimmedName = name.trim();
        const normalizedPhone = normalizeIndianPhone(phone);

        if (!trimmedName) {
            nextErrors.name = "Please enter your full name.";
        }
        if (!normalizedPhone) {
            nextErrors.phone = "Enter a valid 10-digit Indian mobile number (e.g. 9876543210).";
        }

        if (requiresAddress) {
            if (!houseFlat.trim()) {
                nextErrors.houseFlat = "House, flat, or shop number is required for delivery.";
            }
            if (!area.trim()) {
                nextErrors.area = "Area, society, or road name is required for delivery.";
            }
            if (!/^\d{6}$/.test(pincode.trim())) {
                nextErrors.pincode = "Enter a valid 6-digit pincode.";
            }
        }

        setErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0 || !normalizedPhone) {
            setErrorMsg("Please complete the highlighted details before proceeding.");
            return;
        }

        // Price & Distance Rule applies strictly to Local Delivery (Delivered by Burger Bhau)
        if (deliveryMethod === "local_delivery") {
            if (cartTotal < minOrderStandard) {
                setErrorMsg(
                    `Store own-rider delivery requires a minimum order of ₹${minOrderStandard} (+₹${DELIVERY_CHARGE_LOCAL} delivery charge) within ${maxRadiusMeters / 1000} km. Your cart is ₹${cartTotal}. Choose Self Pickup or Rapido Parcel to proceed.`
                );
                return;
            }
            if (deliveryCheck.status === "too_far") {
                setErrorMsg(
                    `Your location is ${deliveryCheck.distance ?? ""}m away, which is outside our 3 km store delivery radius. Choose Rapido Parcel to book your own rider across Rajkot, or Self Pickup.`
                );
                return;
            }
            if (deliveryCheck.status === "low_cart") {
                setErrorMsg(
                    `Minimum order for store own-rider delivery is ₹${minOrderStandard} (+₹${DELIVERY_CHARGE_LOCAL} delivery charge). Current cart: ₹${cartTotal}.`
                );
                return;
            }
        }

        // Persist locally and sync profile when signed in
        setCustomerName(trimmedName);
        setCustomerPhone(normalizedPhone);
        if (requiresAddress) {
            setCustomerAddress(fullAddress);
        }

        if (user) {
            supabase.from("profiles").upsert({
                id: user.id,
                email: user.email,
                name: trimmedName,
                phone: normalizedPhone,
                address: fullAddress,
                house_flat: houseFlat.trim(),
                area: area.trim(),
                landmark: landmark.trim(),
                city: city.trim(),
                pincode: pincode.trim(),
                updated_at: new Date().toISOString(),
            });
            fetchProfile(user.id, user.email);
        }

        setStep(2);
        if (typeof window !== "undefined") {
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const handlePlaceOrder = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");

        if (deliveryMethod === "local_delivery" && !user) {
            setErrorMsg(
                "Sign in is required for Burger Bhau Local Delivery. Please sign in or switch to Self Pickup / Rapido Parcel."
            );
            return;
        }

        if (!hasConfiguredUpi) {
            setErrorMsg(
                "Online UPI payment is currently unavailable. Please confirm your order directly via WhatsApp or Call."
            );
            return;
        }

        const trimmedUtr = utr.trim();
        if (!trimmedUtr || trimmedUtr.length < 4) {
            setErrors({ utr: "Please enter a valid UPI Transaction ID / UTR reference number." });
            setErrorMsg("Transaction ID (UTR / Reference No.) is required after UPI payment.");
            return;
        }

        setErrors({});
        setSubmitting(true);

        const normalizedPhone = normalizeIndianPhone(phone) || phone.trim();
        const trimmedNotes = notes.trim();
        const trimmedName = name.trim();
        const itemsSnapshot = cartItems.map((item) => ({ ...item }));
        const subtotalSnapshot = cartTotal;
        const deliveryChargeSnapshot = deliveryCharge;
        const totalSnapshot = payableTotal;

        if (!user) {
            const rpcItems = itemsSnapshot.map((item) => ({
                product_id: item.itemId,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                variant_label: item.variantLabel || "",
                extras: item.extras || [],
            }));

            let savedToKdd = false;
            let confirmedId = `GUEST-${Date.now().toString(36).toUpperCase()}`;
            let orderNumber: number | null = null;
            let createdAt = new Date().toISOString();

            try {
                const { data: rpcData, error: rpcError } = await supabase.rpc(
                    "create_guest_checkout_order",
                    {
                        p_customer_name: trimmedName,
                        p_customer_phone: normalizedPhone,
                        p_customer_address: fullAddress,
                        p_house_flat: houseFlat.trim(),
                        p_area: area.trim(),
                        p_landmark: landmark.trim(),
                        p_city: city.trim(),
                        p_pincode: pincode.trim(),
                        p_delivery_method: deliveryMethod,
                        p_utr: trimmedUtr,
                        p_notes: trimmedNotes,
                        p_subtotal: subtotalSnapshot,
                        p_delivery_charge: deliveryChargeSnapshot,
                        p_total: totalSnapshot,
                        p_items: rpcItems,
                    }
                );

                const createdRow = Array.isArray(rpcData) ? rpcData[0] : rpcData;
                if (!rpcError && createdRow && typeof createdRow === "object") {
                    savedToKdd = true;
                    if (createdRow.id) confirmedId = String(createdRow.id);
                    if (typeof createdRow.order_number === "number") {
                        orderNumber = createdRow.order_number;
                    }
                    if (typeof createdRow.created_at === "string") {
                        createdAt = createdRow.created_at;
                    }
                }
            } catch {
                // Fall back gracefully to in-page Confirmed Guest Order Docket
            }

            setGuestConfirmation({
                id: confirmedId,
                orderNumber,
                savedToKdd,
                customerName: trimmedName,
                customerPhone: normalizedPhone,
                customerAddress: fullAddress,
                deliveryMethod,
                utr: trimmedUtr,
                notes: trimmedNotes,
                items: itemsSnapshot,
                total: totalSnapshot,
                createdAt,
            });
            setIsOrderPlaced(true);
            setSubmitting(false);
            clearCart();
            if (typeof window !== "undefined") {
                window.scrollTo({ top: 0, behavior: "smooth" });
            }
            return;
        }

        const orderPayload = {
            customer_id: user.id,
            customer_name: trimmedName,
            customer_phone: normalizedPhone,
            customer_address: fullAddress,
            house_flat: houseFlat.trim(),
            area: area.trim(),
            landmark: landmark.trim(),
            city: city.trim(),
            pincode: pincode.trim(),
            delivery_method: deliveryMethod,
            payment_status: "Pending",
            status: "Pending Payment Verification",
            utr: trimmedUtr,
            notes: trimmedNotes,
            subtotal: subtotalSnapshot,
            delivery_charge: deliveryChargeSnapshot,
            total: totalSnapshot,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
        };

        try {
            let { data: orderData, error: orderError } = await supabase
                .from("orders")
                .insert(orderPayload)
                .select("*")
                .single();

            // Graceful fallback if live Supabase DB has not run migration_local_delivery.sql yet
            if (
                orderError &&
                deliveryMethod === "local_delivery" &&
                /delivery_method|enum|check/i.test(orderError.message || "")
            ) {
                const taggedNotes = trimmedNotes
                    ? `[LOCAL STORE DELIVERY] ${trimmedNotes}`
                    : "[LOCAL STORE DELIVERY]";
                const fallbackAttempt = await supabase
                    .from("orders")
                    .insert({
                        ...orderPayload,
                        delivery_method: "contact",
                        notes: taggedNotes,
                    })
                    .select("*")
                    .single();
                orderData = fallbackAttempt.data;
                orderError = fallbackAttempt.error;
            }

            if (orderError || !orderData) {
                setErrorMsg(orderError?.message || "Failed to submit order. Please try again.");
                setSubmitting(false);
                return;
            }

            const itemsToInsert = itemsSnapshot.map((item) => ({
                order_id: orderData.id,
                product_id: item.itemId,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
                variant_label: item.variantLabel || "",
                extras: item.extras || [],
            }));

            await supabase.from("order_items").insert(itemsToInsert);

            setIsOrderPlaced(true);
            clearCart();
            if (typeof window !== "undefined") {
                window.location.assign(`/orders/${orderData.id}/`);
            } else {
                router.push(`/orders/${orderData.id}/`);
            }
        } catch (err: unknown) {
            const message = err instanceof Error ? err.message : "An unexpected error occurred during checkout.";
            setErrorMsg(message);
            setSubmitting(false);
        }
    };

    return (
        <div className={styles.pageShell}>
            <header className={styles.siteHeader}>
                <div className={styles.siteHeaderInner}>
                    <div className={styles.topBarLeft}>
                        <button
                            type="button"
                            onClick={() => {
                                if (step === 2) {
                                    setStep(1);
                                    setErrorMsg("");
                                } else {
                                    router.push("/menu/");
                                }
                            }}
                            className={styles.backBtn}
                            aria-label={step === 2 ? "Back to order details" : "Back to menu"}
                        >
                            <FontAwesomeIcon icon={faArrowLeft} width={15} height={15} />
                            <span>{step === 2 ? "Details" : "Menu"}</span>
                        </button>

                        <Link href="/" className={styles.brandLink}>
                            <img
                                src="/BURGER-BHAU-logo.webp"
                                alt="Burger Bhau Kothariya"
                                width={34}
                                height={34}
                                className={styles.brandImg}
                            />
                            <span className={styles.brandName}>
                                Burger <span className={styles.brandAccent}>Bhau</span>
                            </span>
                        </Link>
                    </div>

                    <PureVegStamp variant="compact" className={styles.topStamp} />
                </div>
            </header>

            <main className={styles.main}>
                <div className={styles.container}>
                    <div className={styles.titleBlock}>
                        <h1 className={styles.pageTitle}>Order Checkout</h1>
                        <p className={styles.pageSub}>
                            Single UPI checkout gateway for pickup, local store delivery, and Rapido Parcel orders
                        </p>
                    </div>

                    {/* Non-blocking Closed-Hours Notice */}
                    {isStoreClosed && storeStatus && (
                        <div className={styles.closedBanner} role="status">
                            <FontAwesomeIcon
                                icon={faClock}
                                width={16}
                                height={16}
                                className={styles.closedIcon}
                                aria-hidden="true"
                            />
                            <div>
                                <p className={styles.closedTitle}>Kitchen Currently Closed</p>
                                <p className={styles.closedText}>
                                    {storeStatus.statusText}. Before sending any UPI payment, please call{" "}
                                    <a href={buildCallUrl(settings.shop_phone)} className={styles.closedInlineLink}>
                                        +91 95589 41555
                                    </a>{" "}
                                    or message us on{" "}
                                    <a
                                        href={buildWhatsAppUrl(
                                            cartItems,
                                            cartTotal,
                                            name || undefined,
                                            requiresAddress ? fullAddress : undefined,
                                            phone || undefined,
                                            settings.whatsapp_number,
                                            deliveryMethod,
                                            notes || undefined
                                        )}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.closedInlineLink}
                                    >
                                        WhatsApp
                                    </a>{" "}
                                    to confirm next-opening pickup availability.
                                </p>
                            </div>
                        </div>
                    )}

                    {!hasMounted ? (
                        <section className={styles.framedCard} aria-label="Preparing checkout">
                            <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />
                            <h2 className={styles.cardTitle}>Preparing your order docket</h2>
                            <p className={styles.closedText} style={{ marginTop: "8px" }}>
                                Loading your selected dishes from this device...
                            </p>
                        </section>
                    ) : isOrderPlaced ? (
                        guestConfirmation ? (
                            <section
                                id="guest-order-docket"
                                className={styles.docketCard}
                                role="status"
                                aria-labelledby="guest-docket-title"
                            >
                                <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                <div className={styles.confirmTop}>
                                    <div className={styles.confirmIcon} aria-hidden="true">
                                        <FontAwesomeIcon icon={faCheckCircle} width={22} height={22} />
                                    </div>
                                    <div>
                                        <h2 id="guest-docket-title" className={styles.cardTitle}>
                                            Confirmed Guest Order Docket
                                        </h2>
                                        <p className={styles.closedText}>
                                            {guestConfirmation.savedToKdd
                                                ? "Your order and UTR reference have been logged at the Burger Bhau kitchen counter."
                                                : "Your order docket is confirmed on this screen. Send it on WhatsApp below so our counter team verifies your UTR immediately."}
                                        </p>
                                    </div>
                                </div>

                                <div className={styles.guestMetaGrid}>
                                    <div className={styles.guestMetaItem}>
                                        <span className={styles.guestMetaLabel}>Docket Reference</span>
                                        <span className={styles.guestMetaVal}>
                                            {guestConfirmation.orderNumber
                                                ? `#${guestConfirmation.orderNumber}`
                                                : `#${guestConfirmation.id.slice(0, 12).toUpperCase()}`}
                                        </span>
                                    </div>
                                    <div className={styles.guestMetaItem}>
                                        <span className={styles.guestMetaLabel}>UPI UTR Reference</span>
                                        <span className={styles.guestMetaVal}>{guestConfirmation.utr}</span>
                                    </div>
                                    <div className={styles.guestMetaItem}>
                                        <span className={styles.guestMetaLabel}>Fulfillment</span>
                                        <span className={styles.guestMetaVal}>
                                            {formatFulfillmentTitle(guestConfirmation.deliveryMethod)}
                                        </span>
                                    </div>
                                    <div className={styles.guestMetaItem}>
                                        <span className={styles.guestMetaLabel}>Customer</span>
                                        <span className={styles.guestMetaVal}>
                                            {guestConfirmation.customerName} ({guestConfirmation.customerPhone})
                                        </span>
                                    </div>
                                </div>

                                {(guestConfirmation.deliveryMethod === "rapido" ||
                                    guestConfirmation.deliveryMethod === "local_delivery") && (
                                    <p className={styles.guestAddressLine}>
                                        <strong>Delivery Address:</strong> {guestConfirmation.customerAddress}
                                    </p>
                                )}

                                {guestConfirmation.notes && (
                                    <p className={styles.guestAddressLine}>
                                        <strong>Kitchen Notes:</strong> {guestConfirmation.notes}
                                    </p>
                                )}

                                <div className={styles.ledgerList} style={{ marginTop: "12px" }}>
                                    {guestConfirmation.items.map((item) => (
                                        <div key={item.id} className={styles.ledgerRow}>
                                            <span className={styles.ledgerName}>
                                                {item.quantity}x {item.name}
                                                {item.variantLabel ? (
                                                    <span className={styles.ledgerVariant}> ({item.variantLabel})</span>
                                                ) : null}
                                            </span>
                                            <span className={styles.ledgerDots} aria-hidden="true" />
                                            <span className={styles.ledgerAmount}>₹{item.price * item.quantity}</span>
                                        </div>
                                    ))}
                                </div>

                                <div className={styles.totalRow}>
                                    <span>Total Submitted via UPI</span>
                                    <span className={styles.totalValue}>₹{guestConfirmation.total}</span>
                                </div>

                                <div className={styles.guestActions}>
                                    <a
                                        href={buildWhatsAppUrl(
                                            guestConfirmation.items,
                                            guestConfirmation.total,
                                            guestConfirmation.customerName,
                                            guestConfirmation.customerAddress,
                                            guestConfirmation.customerPhone,
                                            settings.whatsapp_number,
                                            guestConfirmation.deliveryMethod,
                                            `UPI UTR: ${guestConfirmation.utr}${guestConfirmation.notes ? ` | ${guestConfirmation.notes}` : ""}`
                                        )}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className={styles.whatsappConfirmBtn}
                                    >
                                        <FontAwesomeIcon icon={faWhatsapp} width={16} height={16} aria-hidden="true" />
                                        <span>Confirm on WhatsApp with UTR</span>
                                    </a>
                                    <Link href="/register/" className={styles.secondaryBtn}>
                                        Save Order History / Create Account
                                    </Link>
                                    <Link href="/menu/" className={styles.textReturnLink}>
                                        Back to Kitchen Menu
                                    </Link>
                                </div>

                                <div className={styles.instaStoryBox}>
                                    <div className={styles.instaStoryCopy}>
                                        <span className={styles.instaStoryHeading}>
                                            Tag @{INSTAGRAM_HANDLE} in your story
                                        </span>
                                        <p className={styles.instaStorySub}>
                                            Share your freshly prepared order moment with us on Instagram.
                                        </p>
                                    </div>
                                    <a
                                        href={INSTAGRAM_URL}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        onClick={(e) => handleInstagramClick(e, "post_order_checkout")}
                                        className={styles.instaOpenBtn}
                                    >
                                        <FontAwesomeIcon icon={faInstagram} width={17} height={17} aria-hidden="true" />
                                        <span>Open Instagram</span>
                                    </a>
                                </div>
                            </section>
                        ) : (
                            <section className={styles.docketCard} role="status">
                                <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />
                                <div className={styles.confirmTop}>
                                    <div className={styles.confirmIcon} aria-hidden="true">
                                        <FontAwesomeIcon icon={faCheckCircle} width={22} height={22} />
                                    </div>
                                    <div>
                                        <h2 className={styles.cardTitle}>Order Submitted for UPI Verification</h2>
                                        <p className={styles.closedText}>
                                            Opening your live kitchen docket tracker now.
                                        </p>
                                    </div>
                                </div>
                            </section>
                        )
                    ) : cartItems.length === 0 ? (
                        <section className={styles.framedCard} aria-labelledby="empty-cart-title">
                            <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                            <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />
                            <div className={styles.emptyBox}>
                                <h2 id="empty-cart-title" className={styles.emptyTitle}>
                                    Your Order Docket is Empty
                                </h2>
                                <p className={styles.emptyText}>
                                    Add freshly prepared burgers, 7-inch pizzas, sandwiches, or loaded fries before checking out.
                                </p>
                                <Link href="/menu/" className={styles.primaryBtn}>
                                    Browse Kitchen Menu
                                </Link>
                            </div>
                        </section>
                    ) : (
                        <>
                            {/* Shared Order Bill Docket (Always visible above checkout steps) */}
                            <section className={styles.docketCard} aria-labelledby="checkout-summary-heading">
                                <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                <div className={styles.cardHeader}>
                                    <h2 id="checkout-summary-heading" className={styles.cardTitle}>
                                        Order Bill Docket
                                    </h2>
                                    <span className={styles.cardMeta}>
                                        {cartItems.length} {cartItems.length === 1 ? "line" : "lines"}
                                    </span>
                                </div>

                                <div className={styles.ledgerList}>
                                    {cartItems.map((item) => (
                                        <div key={item.id} className={styles.ledgerRow}>
                                            <span className={styles.ledgerName}>
                                                {item.quantity}x {item.name}
                                                {item.variantLabel ? (
                                                    <span className={styles.ledgerVariant}> ({item.variantLabel})</span>
                                                ) : null}
                                            </span>
                                            <span className={styles.ledgerDots} aria-hidden="true" />
                                            <span className={styles.ledgerAmount}>₹{item.price * item.quantity}</span>
                                        </div>
                                    ))}
                                </div>

                                {deliveryCharge > 0 && (
                                    <div className={styles.ledgerRow} style={{ paddingTop: "8px" }}>
                                        <span className={styles.ledgerName}>Delivery Charge (within 3 km)</span>
                                        <span className={styles.ledgerDots} aria-hidden="true" />
                                        <span className={styles.ledgerAmount}>₹{deliveryCharge}</span>
                                    </div>
                                )}

                                <div className={styles.totalRow}>
                                    <span>Total Payable</span>
                                    <span className={styles.totalValue}>₹{payableTotal}</span>
                                </div>
                            </section>

                            {/* Two-Step Progress Rail */}
                            <nav aria-label="Checkout steps" className={styles.stepRail}>
                                <div className={`${styles.stepPill} ${step === 1 ? styles.stepPillActive : styles.stepPillDone}`}>
                                    <span className={styles.stepNum}>1</span>
                                    <span>Details &amp; Delivery</span>
                                </div>
                                <div className={styles.stepRule} aria-hidden="true" />
                                <div className={`${styles.stepPill} ${step === 2 ? styles.stepPillActive : ""}`}>
                                    <span className={styles.stepNum}>2</span>
                                    <span>{hasConfiguredUpi ? "Scan & Pay UPI" : "Payment & Contact"}</span>
                                </div>
                            </nav>

                            {/* Calm Burger Bhau KDD Account Reminder Banner for Guests */}
                            {!user && step === 1 && (
                                <aside className={styles.kddReminderBanner} aria-label="Account benefits reminder">
                                    <div className={styles.kddReminderBody}>
                                        <p className={styles.kddReminderTitle}>
                                            Quick Guest Checkout or Member Account
                                        </p>
                                        <p className={styles.kddReminderText}>
                                            Signing in saves your order history, speeds up repeat checkouts, and unlocks upcoming member rewards. Account sign-in is optional for Self Pickup and Rapido Parcel, and required only for Burger Bhau Local Delivery.
                                        </p>
                                    </div>
                                    <div className={styles.kddReminderActions}>
                                        <Link href="/login/?redirect=/checkout/" className={styles.kddLinkPrimary}>
                                            Sign In
                                        </Link>
                                        <Link href="/register/?redirect=/checkout/" className={styles.kddLinkSecondary}>
                                            Create Account
                                        </Link>
                                    </div>
                                </aside>
                            )}

                            {errorMsg && (
                                <div className={styles.errorBanner} role="alert">
                                    {errorMsg}
                                </div>
                            )}

                            {/* STEP 1: Customer Details & 4 Separate Fulfillment Options */}
                            {step === 1 && (
                                        <form onSubmit={handleNextStep} className={styles.formStack} noValidate>
                                            {/* Fulfillment Selection */}
                                            <section className={styles.framedCard}>
                                                <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                                <fieldset className={styles.fieldset}>
                                                    <legend className={styles.legend}>
                                                        How would you like to receive your order?
                                                    </legend>

                                                    {/* Option 1: Self Pickup */}
                                                    <div
                                                        className={`${styles.radioOption} ${deliveryMethod === "pickup" ? styles.radioOptionActive : ""}`}
                                                    >
                                                        <label htmlFor="method-pickup" className={styles.radioRow}>
                                                            <input
                                                                id="method-pickup"
                                                                type="radio"
                                                                name="deliveryMethod"
                                                                value="pickup"
                                                                checked={deliveryMethod === "pickup"}
                                                                onChange={() => {
                                                                    setDeliveryMethod("pickup");
                                                                    setErrorMsg("");
                                                                    setErrors((p) => ({
                                                                        ...p,
                                                                        houseFlat: undefined,
                                                                        area: undefined,
                                                                        pincode: undefined,
                                                                    }));
                                                                }}
                                                                className={styles.radioInput}
                                                            />
                                                            <FontAwesomeIcon icon={faStore} width={18} height={18} className={styles.radioIcon} aria-hidden="true" />
                                                            <span className={styles.radioContent}>
                                                                <span className={styles.radioTitle}>Self Pickup at Counter</span>
                                                                <span className={styles.radioDesc}>
                                                                    Collect directly from Burger Bhau, Beside Axis Bank, Rolex Road. No minimum order.
                                                                </span>
                                                            </span>
                                                        </label>
                                                    </div>

                                                    {/* Option 2: Local Delivery (By Burger Bhau — Price & Distance Rules Apply) */}
                                                    <div
                                                        className={`${styles.radioOption} ${deliveryMethod === "local_delivery" ? styles.radioOptionActive : ""}`}
                                                    >
                                                        <label htmlFor="method-local" className={styles.radioRow}>
                                                            <input
                                                                id="method-local"
                                                                type="radio"
                                                                name="deliveryMethod"
                                                                value="local_delivery"
                                                                checked={deliveryMethod === "local_delivery"}
                                                                onChange={() => {
                                                                    setDeliveryMethod("local_delivery");
                                                                    setErrorMsg("");
                                                                }}
                                                                className={styles.radioInput}
                                                            />
                                                            <FontAwesomeIcon icon={faTruckFast} width={18} height={18} className={styles.radioIcon} aria-hidden="true" />
                                                            <span className={styles.radioContent}>
                                                                <span className={styles.radioTitle}>
                                                                    Local Delivery (Delivered by Us)
                                                                </span>
                                                                <span className={styles.radioDesc}>
                                                                    Delivered directly by our own riders within 3 km of our Kothariya store. Minimum order ₹{minOrderStandard}, delivery charge ₹30. UPI QR payment verified with transaction ID (UTR).
                                                                </span>
                                                            </span>
                                                        </label>

                                                        {deliveryMethod === "local_delivery" && (
                                                            <div className={styles.radioSubPanel}>
                                                                {!user && (
                                                                    <div
                                                                        className={styles.localAuthPanel}
                                                                        role="region"
                                                                        aria-label="Sign in required for Burger Bhau Local Delivery"
                                                                    >
                                                                        <div className={styles.localAuthHead}>
                                                                            <FontAwesomeIcon
                                                                                icon={faLock}
                                                                                width={14}
                                                                                height={14}
                                                                                className={styles.localAuthIcon}
                                                                                aria-hidden="true"
                                                                            />
                                                                            <span className={styles.localAuthTitle}>
                                                                                Sign In Required for Burger Bhau Local Delivery
                                                                            </span>
                                                                        </div>
                                                                        <p className={styles.localAuthText}>
                                                                            Local Delivery by our store team requires an account for address verification and live delivery updates. Self Pickup and Rapido Parcel remain open without an account.
                                                                        </p>
                                                                        <div className={styles.localAuthActions}>
                                                                            <Link
                                                                                href="/login/?redirect=/checkout/"
                                                                                className={styles.localAuthBtnPrimary}
                                                                            >
                                                                                Sign In for Local Delivery
                                                                            </Link>
                                                                            <Link
                                                                                href="/register/?redirect=/checkout/"
                                                                                className={styles.localAuthBtnSecondary}
                                                                            >
                                                                                Create Account
                                                                            </Link>
                                                                        </div>
                                                                    </div>
                                                                )}
                                                                <DeliveryChecker
                                                                    settings={settings}
                                                                    onStatusChange={setDeliveryCheck}
                                                                />
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Option 3: Rapido Parcel (Platform Delivery — Book Your Own Rider) */}
                                                    <div
                                                        className={`${styles.radioOption} ${deliveryMethod === "rapido" ? styles.radioOptionActive : ""}`}
                                                    >
                                                        <label htmlFor="method-rapido" className={styles.radioRow}>
                                                            <input
                                                                id="method-rapido"
                                                                type="radio"
                                                                name="deliveryMethod"
                                                                value="rapido"
                                                                checked={deliveryMethod === "rapido"}
                                                                onChange={() => {
                                                                    setDeliveryMethod("rapido");
                                                                    setErrorMsg("");
                                                                }}
                                                                className={styles.radioInput}
                                                            />
                                                            <FontAwesomeIcon icon={faMotorcycle} width={18} height={18} className={styles.radioIcon} aria-hidden="true" />
                                                            <span className={styles.radioContent}>
                                                                <span className={styles.radioTitle}>
                                                                    Rapido Parcel (Book Your Own Rider)
                                                                </span>
                                                                <span className={styles.radioDesc}>
                                                                    Platform courier arranged by you after kitchen updates status to Ready For Pickup. Store distance limits do not apply.
                                                                </span>
                                                            </span>
                                                        </label>
                                                    </div>

                                                    {/* Option 4: Contact Store Directly */}
                                                    <div
                                                        className={`${styles.radioOption} ${deliveryMethod === "contact" ? styles.radioOptionActive : ""}`}
                                                    >
                                                        <label htmlFor="method-contact" className={styles.radioRow}>
                                                            <input
                                                                id="method-contact"
                                                                type="radio"
                                                                name="deliveryMethod"
                                                                value="contact"
                                                                checked={deliveryMethod === "contact"}
                                                                onChange={() => {
                                                                    setDeliveryMethod("contact");
                                                                    setErrorMsg("");
                                                                    setErrors((p) => ({
                                                                        ...p,
                                                                        houseFlat: undefined,
                                                                        area: undefined,
                                                                        pincode: undefined,
                                                                    }));
                                                                }}
                                                                className={styles.radioInput}
                                                            />
                                                            <FontAwesomeIcon icon={faHeadset} width={18} height={18} className={styles.radioIcon} aria-hidden="true" />
                                                            <span className={styles.radioContent}>
                                                                <span className={styles.radioTitle}>Contact Store Directly</span>
                                                                <span className={styles.radioDesc}>
                                                                    Coordinate custom bulk orders or special parcel requests with our counter team.
                                                                </span>
                                                            </span>
                                                        </label>

                                                        {deliveryMethod === "contact" && (
                                                            <div className={styles.radioSubPanel}>
                                                                <div className={styles.contactChips}>
                                                                    {[settings.shop_phone, ...(settings.additional_phones || [])]
                                                                        .filter(Boolean)
                                                                        .map((num, idx) => (
                                                                            <a key={`${num}-${idx}`} href={buildCallUrl(num)} className={styles.contactChip}>
                                                                                <FontAwesomeIcon icon={faPhone} width={13} height={13} aria-hidden="true" />
                                                                                <span>+{num.replace(/[^0-9]/g, "")}</span>
                                                                            </a>
                                                                        ))}
                                                                    {[settings.whatsapp_number, ...(settings.additional_whatsapps || [])]
                                                                        .filter(Boolean)
                                                                        .map((num, idx) => (
                                                                            <a
                                                                                key={`wa-${num}-${idx}`}
                                                                                href={`https://wa.me/${num.replace(/[^0-9]/g, "")}`}
                                                                                target="_blank"
                                                                                rel="noopener noreferrer"
                                                                                className={`${styles.contactChip} ${styles.contactChipWa}`}
                                                                            >
                                                                                <FontAwesomeIcon icon={faWhatsapp} width={14} height={14} aria-hidden="true" />
                                                                                <span>+{num.replace(/[^0-9]/g, "")}</span>
                                                                            </a>
                                                                        ))}
                                                                </div>
                                                            </div>
                                                        )}
                                                    </div>
                                                </fieldset>
                                            </section>

                                            {/* Customer & Address Details */}
                                            <section className={styles.framedCard} aria-labelledby="checkout-details-heading">
                                                <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                                <div className={styles.cardHeader}>
                                                    <h2 id="checkout-details-heading" className={styles.cardTitle}>
                                                        Customer &amp; {requiresAddress ? "Delivery Address" : "Contact Details"}
                                                    </h2>
                                                    <span className={styles.cardMeta}>Step 1 of 2</span>
                                                </div>

                                                <div className={styles.fieldGrid}>
                                                    <div className={styles.fieldGroup}>
                                                        <label htmlFor="chk-name" className={styles.label}>
                                                            Full Name
                                                        </label>
                                                        <input
                                                            id="chk-name"
                                                            type="text"
                                                            required
                                                            value={name}
                                                            onChange={(e) => {
                                                                setName(e.target.value);
                                                                if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
                                                            }}
                                                            placeholder="e.g. Aarav Patel"
                                                            aria-invalid={Boolean(errors.name)}
                                                            aria-describedby={errors.name ? "chk-name-err" : undefined}
                                                            className={`${styles.input} ${errors.name ? styles.inputError : ""}`}
                                                        />
                                                        {errors.name && (
                                                            <p id="chk-name-err" className={styles.fieldError}>
                                                                {errors.name}
                                                            </p>
                                                        )}
                                                    </div>

                                                    <div className={styles.fieldGroup}>
                                                        <label htmlFor="chk-phone" className={styles.label}>
                                                            Mobile / WhatsApp Number
                                                        </label>
                                                        <input
                                                            id="chk-phone"
                                                            type="tel"
                                                            required
                                                            inputMode="tel"
                                                            value={phone}
                                                            onChange={(e) => {
                                                                setPhone(e.target.value);
                                                                if (errors.phone) setErrors((p) => ({ ...p, phone: undefined }));
                                                            }}
                                                            placeholder="10-digit mobile number"
                                                            aria-invalid={Boolean(errors.phone)}
                                                            aria-describedby={errors.phone ? "chk-phone-err" : "chk-phone-hint"}
                                                            className={`${styles.input} ${errors.phone ? styles.inputError : ""}`}
                                                        />
                                                        {errors.phone ? (
                                                            <p id="chk-phone-err" className={styles.fieldError}>
                                                                {errors.phone}
                                                            </p>
                                                        ) : (
                                                            <p id="chk-phone-hint" className={styles.fieldHint}>
                                                                Used for order preparation updates
                                                            </p>
                                                        )}
                                                    </div>

                                                    {requiresAddress && (
                                                        <>
                                                            <div className={styles.fieldGroup}>
                                                                <label htmlFor="chk-house" className={styles.label}>
                                                                    House / Flat / Shop No.
                                                                </label>
                                                                <input
                                                                    id="chk-house"
                                                                    type="text"
                                                                    required
                                                                    value={houseFlat}
                                                                    onChange={(e) => {
                                                                        setHouseFlat(e.target.value);
                                                                        if (errors.houseFlat) {
                                                                            setErrors((p) => ({ ...p, houseFlat: undefined }));
                                                                        }
                                                                    }}
                                                                    placeholder="e.g. Shop 4, Ground Floor"
                                                                    aria-invalid={Boolean(errors.houseFlat)}
                                                                    aria-describedby={errors.houseFlat ? "chk-house-err" : undefined}
                                                                    className={`${styles.input} ${errors.houseFlat ? styles.inputError : ""}`}
                                                                />
                                                                {errors.houseFlat && (
                                                                    <p id="chk-house-err" className={styles.fieldError}>
                                                                        {errors.houseFlat}
                                                                    </p>
                                                                )}
                                                            </div>

                                                            <div className={styles.fieldGroup}>
                                                                <label htmlFor="chk-area" className={styles.label}>
                                                                    Area / Society / Road
                                                                </label>
                                                                <input
                                                                    id="chk-area"
                                                                    type="text"
                                                                    required
                                                                    value={area}
                                                                    onChange={(e) => {
                                                                        setArea(e.target.value);
                                                                        if (errors.area) setErrors((p) => ({ ...p, area: undefined }));
                                                                    }}
                                                                    placeholder="e.g. Rolex Road, Kothariya"
                                                                    aria-invalid={Boolean(errors.area)}
                                                                    aria-describedby={errors.area ? "chk-area-err" : undefined}
                                                                    className={`${styles.input} ${errors.area ? styles.inputError : ""}`}
                                                                />
                                                                {errors.area && (
                                                                    <p id="chk-area-err" className={styles.fieldError}>
                                                                        {errors.area}
                                                                    </p>
                                                                )}
                                                            </div>

                                                            <div className={styles.fieldTwoCol}>
                                                                <div className={styles.fieldGroup}>
                                                                    <label htmlFor="chk-landmark" className={styles.label}>
                                                                        Landmark (optional)
                                                                    </label>
                                                                    <input
                                                                        id="chk-landmark"
                                                                        type="text"
                                                                        value={landmark}
                                                                        onChange={(e) => setLandmark(e.target.value)}
                                                                        placeholder="e.g. Near Axis Bank"
                                                                        className={styles.input}
                                                                    />
                                                                </div>

                                                                <div className={styles.fieldGroup}>
                                                                    <label htmlFor="chk-pincode" className={styles.label}>
                                                                        Pincode
                                                                    </label>
                                                                    <input
                                                                        id="chk-pincode"
                                                                        type="text"
                                                                        required
                                                                        inputMode="numeric"
                                                                        value={pincode}
                                                                        onChange={(e) => {
                                                                            setPincode(e.target.value);
                                                                            if (errors.pincode) {
                                                                                setErrors((p) => ({ ...p, pincode: undefined }));
                                                                            }
                                                                        }}
                                                                        aria-invalid={Boolean(errors.pincode)}
                                                                        aria-describedby={errors.pincode ? "chk-pin-err" : undefined}
                                                                        className={`${styles.input} ${errors.pincode ? styles.inputError : ""}`}
                                                                    />
                                                                    {errors.pincode && (
                                                                        <p id="chk-pin-err" className={styles.fieldError}>
                                                                            {errors.pincode}
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </>
                                                    )}

                                                    <div className={styles.fieldGroup}>
                                                        <label htmlFor="chk-notes" className={styles.label}>
                                                            Preparation Notes (optional)
                                                        </label>
                                                        <textarea
                                                            id="chk-notes"
                                                            value={notes}
                                                            onChange={(e) => setNotes(e.target.value)}
                                                            placeholder="e.g. less spicy, extra napkins, or packing preference"
                                                            className={styles.textarea}
                                                        />
                                                    </div>
                                                </div>
                                            </section>

                                            <button type="submit" className={styles.primaryBtn}>
                                                {hasConfiguredUpi ? "Proceed to UPI Payment" : "Continue to Order Confirmation"}
                                            </button>
                                        </form>
                                    )}

                                    {/* STEP 2: Scan & Pay via UPI (when configured) or Contact Store Fallback */}
                                    {step === 2 && (
                                        hasConfiguredUpi ? (
                                            <form onSubmit={handlePlaceOrder} className={styles.formStack} noValidate>
                                                <div className={styles.infoBanner}>
                                                    <FontAwesomeIcon
                                                        icon={
                                                            deliveryMethod === "rapido"
                                                                ? faExclamationTriangle
                                                                : deliveryMethod === "local_delivery"
                                                                    ? faTruckFast
                                                                    : faStore
                                                        }
                                                        width={16}
                                                        height={16}
                                                        className={styles.infoBannerIcon}
                                                        aria-hidden="true"
                                                    />
                                                    <p style={{ margin: 0 }}>
                                                        <strong>{formatFulfillmentTitle(deliveryMethod)}:</strong>{" "}
                                                        {deliveryMethod === "rapido"
                                                            ? "Wait until Burger Bhau updates your status to Ready For Pickup before booking your Rapido Parcel rider."
                                                            : deliveryMethod === "local_delivery"
                                                                ? "Our counter team will verify your UPI payment and dispatch local delivery to your address."
                                                                : "Complete UPI payment below and submit your UTR to start kitchen preparation."}
                                                    </p>
                                                </div>

                                                {/* Bottle-green & Brass UPI Counter Slip */}
                                                <section className={styles.upiPlaque} aria-labelledby="upi-step-heading">
                                                    <div className={styles.upiPlaqueHead}>
                                                        <div className={styles.upiHeadTitleWrap}>
                                                            <FontAwesomeIcon icon={faQrcode} width={16} height={16} aria-hidden="true" />
                                                            <h2 id="upi-step-heading" className={styles.upiPlaqueTitle}>
                                                                Step 2 of 2: Scan &amp; Pay via UPI
                                                            </h2>
                                                        </div>
                                                        <span className={styles.upiPlaqueAmount}>₹{payableTotal}</span>
                                                    </div>

                                                    <div className={styles.upiCard}>
                                                        {hasConfiguredQr && (
                                                            <div className={styles.qrFrame}>
                                                                <img
                                                                    src={configuredQrUrl}
                                                                    alt="Burger Bhau Store UPI QR Code"
                                                                    className={styles.qrImg}
                                                                />
                                                            </div>
                                                        )}

                                                        <p className={styles.fieldHint}>
                                                            Account Name: <strong>{settings.upi_name || settings.shop_name}</strong>
                                                        </p>

                                                        <div className={styles.upiIdBox}>
                                                            <div>
                                                                <span className={styles.upiIdLabel}>UPI ID</span>
                                                                <span className={styles.upiIdValue}>{configuredUpiId}</span>
                                                            </div>
                                                            <button
                                                                type="button"
                                                                onClick={handleCopyUpi}
                                                                className={`${styles.copyBtn} ${copiedUpi ? styles.copyBtnCopied : ""}`}
                                                            >
                                                                <FontAwesomeIcon icon={copiedUpi ? faCheckCircle : faCopy} width={14} height={14} />
                                                                <span>{copiedUpi ? "Copied" : "Copy"}</span>
                                                            </button>
                                                        </div>
                                                    </div>
                                                </section>

                                                <section className={styles.framedCard}>
                                                    <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                                    <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                                    <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                                    <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                                    <div className={styles.fieldGroup}>
                                                        <label htmlFor="chk-utr" className={styles.label}>
                                                            Enter UPI Transaction ID (UTR / Reference No.)
                                                        </label>
                                                        <input
                                                            id="chk-utr"
                                                            type="text"
                                                            required
                                                            placeholder="e.g. 4231XXXX5432"
                                                            value={utr}
                                                            onChange={(e) => {
                                                                setUtr(e.target.value);
                                                                if (errors.utr) setErrors((p) => ({ ...p, utr: undefined }));
                                                            }}
                                                            aria-invalid={Boolean(errors.utr)}
                                                            aria-describedby={errors.utr ? "chk-utr-err" : "chk-utr-hint"}
                                                            className={`${styles.input} ${errors.utr ? styles.inputError : ""}`}
                                                        />
                                                        {errors.utr ? (
                                                            <p id="chk-utr-err" className={styles.fieldError}>
                                                                {errors.utr}
                                                            </p>
                                                        ) : (
                                                            <p id="chk-utr-hint" className={styles.fieldHint}>
                                                                12-digit UTR number from GPay, PhonePe, Paytm, or BHIM
                                                            </p>
                                                        )}
                                                    </div>
                                                </section>

                                                <button type="submit" disabled={submitting} className={styles.primaryBtn}>
                                                    {submitting ? "Submitting Order..." : "Confirm & Submit Order"}
                                                </button>
                                            </form>
                                        ) : (
                                            <section
                                                id="upi-unavailable-fallback"
                                                className={styles.docketCard}
                                                role="status"
                                                aria-labelledby="upi-step-heading"
                                            >
                                                <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                                                <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />

                                                <div className={styles.cardHeader}>
                                                    <h2 id="upi-step-heading" className={styles.cardTitle}>
                                                        Step 2 of 2: Online UPI Not Available
                                                    </h2>
                                                    <span className={styles.totalValue}>₹{payableTotal}</span>
                                                </div>

                                                <div className={styles.infoBanner}>
                                                    <FontAwesomeIcon
                                                        icon={faHeadset}
                                                        width={16}
                                                        height={16}
                                                        className={styles.infoBannerIcon}
                                                        aria-hidden="true"
                                                    />
                                                    <p style={{ margin: 0 }}>
                                                        Online UPI payment details are not available right now. Please contact Burger Bhau Kothariya directly to confirm payment and start preparation for your{" "}
                                                        <strong>{formatFulfillmentTitle(deliveryMethod)}</strong> order.
                                                    </p>
                                                </div>

                                                <div className={styles.guestMetaGrid}>
                                                    <div className={styles.guestMetaItem}>
                                                        <span className={styles.guestMetaLabel}>Fulfillment</span>
                                                        <span className={styles.guestMetaVal}>
                                                            {formatFulfillmentTitle(deliveryMethod)}
                                                        </span>
                                                    </div>
                                                    <div className={styles.guestMetaItem}>
                                                        <span className={styles.guestMetaLabel}>Customer</span>
                                                        <span className={styles.guestMetaVal}>
                                                            {name.trim()} ({normalizeIndianPhone(phone) || phone.trim()})
                                                        </span>
                                                    </div>
                                                </div>

                                                {requiresAddress && (
                                                    <p className={styles.guestAddressLine}>
                                                        <strong>Delivery Address:</strong> {fullAddress}
                                                    </p>
                                                )}

                                                {notes.trim() && (
                                                    <p className={styles.guestAddressLine}>
                                                        <strong>Preparation Notes:</strong> {notes.trim()}
                                                    </p>
                                                )}

                                                <div className={styles.guestActions}>
                                                    <a
                                                        href={buildWhatsAppUrl(
                                                            cartItems,
                                                            cartTotal,
                                                            name.trim() || undefined,
                                                            requiresAddress ? fullAddress : undefined,
                                                            normalizeIndianPhone(phone) || phone.trim() || undefined,
                                                            settings.whatsapp_number || STORE.whatsappNumber,
                                                            deliveryMethod,
                                                            notes.trim() || undefined
                                                        )}
                                                        target="_blank"
                                                        rel="noopener noreferrer"
                                                        className={styles.whatsappConfirmBtn}
                                                    >
                                                        <FontAwesomeIcon icon={faWhatsapp} width={16} height={16} aria-hidden="true" />
                                                        <span>Contact &amp; Send Order on WhatsApp</span>
                                                    </a>

                                                    <a
                                                        href={buildCallUrl(settings.shop_phone || STORE.phone)}
                                                        className={styles.secondaryBtn}
                                                    >
                                                        <FontAwesomeIcon icon={faPhone} width={15} height={15} aria-hidden="true" />
                                                        <span>Call Store (+91 95589 41555)</span>
                                                    </a>

                                                    <button
                                                        type="button"
                                                        onClick={() => setStep(1)}
                                                        className={styles.textReturnLink}
                                                        style={{ background: "transparent", border: "none", cursor: "pointer" }}
                                                    >
                                                        Back to Step 1 (Edit Details)
                                                    </button>
                                                </div>
                                            </section>
                                        )
                                    )}
                        </>
                    )}
                </div>
            </main>

            <LandingFooter />
        </div>
    );
}
