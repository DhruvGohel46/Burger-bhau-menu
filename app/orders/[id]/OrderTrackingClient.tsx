"use client";

import { useEffect, useState, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import { Order, OrderStatus } from "@/lib/types";
import { STORE } from "@/app/data/storeConfig";
import PureVegStamp from "@/app/components/PureVegStamp";
import LandingFooter from "@/app/components/landing/LandingFooter";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowLeft,
    faCheckCircle,
    faClock,
    faStore,
    faMotorcycle,
    faPhone,
    faCopy,
    faCheck,
    faLocationDot,
    faFireBurner,
    faBagShopping,
    faReceipt,
    faCircleDot,
    faExclamationTriangle,
} from "@fortawesome/free-solid-svg-icons";
import { faInstagram, faWhatsapp } from "@fortawesome/free-brands-svg-icons";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL, handleInstagramClick } from "@/lib/instagram";
import styles from "../orders.module.css";

interface StepItem {
    status: OrderStatus;
    title: string;
    description: string;
    timeKey?: keyof Order;
    icon: typeof faClock;
}

const STATUS_STEPS: StepItem[] = [
    {
        status: "Pending Payment Verification",
        title: "Order Placed & UTR Submitted",
        description: "Your payment reference is under verification by our counter team.",
        timeKey: "created_at",
        icon: faClock,
    },
    {
        status: "Accepted",
        title: "Order Accepted by Kitchen",
        description: "Payment confirmed. Our kitchen has queued your order for preparation.",
        timeKey: "accepted_at",
        icon: faCheckCircle,
    },
    {
        status: "Preparing",
        title: "Cooking Hot & Fresh",
        description: "Burgers, pizzas and sides are being prepared fresh on order.",
        timeKey: "preparing_at",
        icon: faFireBurner,
    },
    {
        status: "Ready For Pickup",
        title: "Ready for Collection / Delivery",
        description: "Packed hot and waiting at our counter or for your rider.",
        timeKey: "ready_at",
        icon: faBagShopping,
    },
    {
        status: "Delivered",
        title: "Order Completed",
        description: "Handed over and completed. Thank you for dining with Burger Bhau.",
        icon: faCheckCircle,
    },
];

export default function OrderTrackingClient({ params }: { params: Promise<{ id: string }> }) {
    const resolvedParams = use(params);
    const paramId = resolvedParams?.id || "";

    const [orderId, setOrderId] = useState<string>(
        paramId && paramId !== "placeholder" && paramId !== "[id]" ? paramId : ""
    );
    const [routeResolved, setRouteResolved] = useState(false);

    const router = useRouter();
    const { user, isLoading: authLoading } = useAuthStore();

    const [order, setOrder] = useState<Order | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [shopPhone, setShopPhone] = useState(STORE.phone);
    const [whatsappNum, setWhatsappNum] = useState(STORE.whatsappNumber);
    const [copiedUtr, setCopiedUtr] = useState(false);

    useEffect(() => {
        if (typeof window !== "undefined") {
            const parts = window.location.pathname.replace(/^\/|\/$/g, "").split("/");
            if (parts.length >= 2 && parts[0] === "orders" && parts[1] !== "placeholder" && parts[1] !== "[id]") {
                setOrderId(parts[1]);
                setRouteResolved(true);
                return;
            }
            const queryId = new URLSearchParams(window.location.search).get("id");
            if (queryId) {
                setOrderId(queryId);
                setRouteResolved(true);
                return;
            }
        }
        if (paramId && paramId !== "placeholder" && paramId !== "[id]") {
            setOrderId(paramId);
        }
        setRouteResolved(true);
    }, [paramId]);

    useEffect(() => {
        async function fetchSettings() {
            try {
                const { data } = await supabase.from("shop_settings").select("*").eq("id", 1).single();
                if (data) {
                    if (data.shop_phone) setShopPhone(data.shop_phone);
                    if (data.whatsapp_number) setWhatsappNum(data.whatsapp_number);
                }
            } catch {
                // Keep defaults from storeConfig
            }
        }
        fetchSettings();
    }, []);

    useEffect(() => {
        if (!routeResolved) return;

        if (!authLoading && !user) {
            router.push("/login");
            return;
        }

        if (!orderId) {
            if (!authLoading) {
                setError("Order not found. No valid order ID was provided.");
                setLoading(false);
            }
            return;
        }

        const fetchOrder = async (showLoader = false) => {
            if (showLoader) setLoading(true);
            try {
                const { data, error: err } = await supabase
                    .from("orders")
                    .select("*, order_items(*)")
                    .eq("id", orderId)
                    .single();

                if (err || !data) {
                    if (showLoader) setError("Order not found or permission denied.");
                } else {
                    setOrder(data as Order);
                    if (showLoader) setError("");
                }
            } catch (e) {
                console.error("Order fetch error:", e);
            } finally {
                if (showLoader) setLoading(false);
            }
        };

        fetchOrder(true);

        const refreshInterval = setInterval(() => {
            fetchOrder(false);
        }, 15000);

        const onWindowFocus = () => {
            fetchOrder(false);
        };
        window.addEventListener("focus", onWindowFocus);

        const channel = supabase
            .channel(`order-tracking-${orderId}`)
            .on(
                "postgres_changes",
                {
                    event: "UPDATE",
                    schema: "public",
                    table: "orders",
                    filter: `id=eq.${orderId}`,
                },
                (payload) => {
                    if (payload.new) {
                        setOrder((prev) => (prev ? { ...prev, ...(payload.new as Order) } : null));
                    }
                }
            )
            .subscribe();

        return () => {
            clearInterval(refreshInterval);
            window.removeEventListener("focus", onWindowFocus);
            supabase.removeChannel(channel);
        };
    }, [routeResolved, orderId, user, authLoading, router]);

    const handleCopyUtr = (utrValue: string) => {
        if (!utrValue) return;
        navigator.clipboard.writeText(utrValue);
        setCopiedUtr(true);
        setTimeout(() => setCopiedUtr(false), 2000);
    };

    if (loading || authLoading || !routeResolved) {
        return (
            <div className={styles.centerShell}>
                <div className={styles.stateCard}>
                    <div className={styles.stateIcon}>
                        <FontAwesomeIcon icon={faReceipt} width={22} height={22} />
                    </div>
                    <h1 className={styles.stateTitle}>Loading Order Docket</h1>
                    <p className={styles.stateBody}>
                        Checking live kitchen preparation status for your order.
                    </p>
                </div>
            </div>
        );
    }

    if (error || !order) {
        return (
            <div className={styles.centerShell}>
                <div className={styles.stateCard}>
                    <div className={`${styles.stateIcon} ${styles.stateIconDanger}`}>
                        <FontAwesomeIcon icon={faExclamationTriangle} width={22} height={22} />
                    </div>
                    <h1 className={styles.stateTitle}>{error || "Order Not Found"}</h1>
                    <p className={styles.stateBody}>
                        We could not find the order details. It may still be syncing or belong to another account.
                    </p>
                    <Link href="/orders/" className={styles.primaryBtn}>
                        View My Orders
                    </Link>
                </div>
            </div>
        );
    }

    const currentStepIndex = STATUS_STEPS.findIndex((s) => s.status === order.status);
    const cleanWhatsappNum = whatsappNum.replace(/[^0-9]/g, "");
    const cleanShopPhone = shopPhone.replace(/[^0-9]/g, "");

    const itemsSummary = (order.order_items || [])
        .map((i) => `${i.quantity}x ${i.name}${i.variant_label ? ` (${i.variant_label})` : ""}`)
        .join(", ");

    const isLocalStoreDelivery =
        order.delivery_method === "local_delivery" ||
        Boolean(order.notes && order.notes.includes("[LOCAL STORE DELIVERY]"));

    const deliveryLabel = isLocalStoreDelivery
        ? "Local Delivery (By Burger Bhau)"
        : order.delivery_method === "rapido"
            ? "Rapido Parcel (Book Own Rider)"
            : order.delivery_method === "contact"
                ? "Contact Store"
                : "Self Counter Pickup";

    const confirmMessage = `Hello Burger Bhau, I have placed Order #${order.order_number || order.id.slice(0, 6)}.\n\nItems: ${itemsSummary || "Burger Bhau Order"}\nTotal: ₹${order.total}\nPayment UTR: ${order.utr}\nFulfillment: ${deliveryLabel}\n\nPlease confirm my order and start kitchen preparation.`;
    const whatsappConfirmUrl = `https://wa.me/${cleanWhatsappNum}?text=${encodeURIComponent(confirmMessage)}`;

    const getHeroStatusInfo = () => {
        if (order.status === "Cancelled") {
            return {
                title: "Order Cancelled",
                subtitle: "This order has been cancelled. For refunds or inquiries, please contact our counter.",
                badgeClass: `${styles.badge} ${styles.badgeDanger}`,
                badge: "Cancelled",
            };
        }
        if (order.status === "Delivered") {
            return {
                title: "Order Completed",
                subtitle: "Your meal has been handed over. Thank you for dining with Burger Bhau.",
                badgeClass: `${styles.badge} ${styles.badgeSuccess}`,
                badge: "Delivered",
            };
        }
        if (order.status === "Ready For Pickup") {
            return {
                title: "Order Ready for Pickup",
                subtitle:
                    order.delivery_method === "rapido"
                        ? "Freshly packed and ready. You can now book your Rapido Parcel rider for collection."
                        : "Your order is ready and waiting at our counter (Beside Axis Bank, Rolex Road).",
                badgeClass: `${styles.badge} ${styles.badgeSuccess}`,
                badge: "Ready Now",
            };
        }
        if (order.status === "Preparing") {
            return {
                title: "Cooking Hot & Fresh",
                subtitle: "Our kitchen has accepted your order and is preparing your dishes fresh right now.",
                badgeClass: `${styles.badge} ${styles.badgeAccent}`,
                badge: "Preparing",
            };
        }
        if (order.status === "Accepted") {
            return {
                title: "Order Accepted by Kitchen",
                subtitle: "Your payment is approved and your order is in the cooking queue.",
                badgeClass: `${styles.badge} ${styles.badgeAccent}`,
                badge: "Accepted",
            };
        }
        return {
            title: "Order Received — Verifying Payment",
            subtitle: "We have received your order and UTR. Our counter team is verifying your payment.",
            badgeClass: `${styles.badge} ${styles.badgeBrass}`,
            badge: "Verifying UTR",
        };
    };

    const heroInfo = getHeroStatusInfo();

    return (
        <div className={styles.pageWrap}>
            <div className={styles.page}>
                <div className={styles.container}>
                <header className={styles.headerBar}>
                    <div className={styles.headerLeft}>
                        <Link href="/orders/" className={styles.backLink}>
                            <FontAwesomeIcon icon={faArrowLeft} width={14} height={14} />
                            <span>My Orders</span>
                        </Link>
                    </div>

                    <div className={styles.headerNavRight}>
                        <Link href="/menu/" className={styles.navBtn}>
                            Menu
                        </Link>
                    </div>
                </header>

                {/* 1. Kitchen Docket Hero Status Card */}
                <section className={styles.docketCard} aria-labelledby="order-hero-status">
                    <div className={styles.docketHeroTop}>
                        <div className={styles.docketOrderId}>
                            Order #{order.order_number || order.id.slice(0, 6).toUpperCase()}
                        </div>
                        <span className={heroInfo.badgeClass}>{heroInfo.badge}</span>
                    </div>

                    <h1 id="order-hero-status" className={styles.docketHeroTitle}>
                        {heroInfo.title}
                    </h1>
                    <p className={styles.docketHeroSub}>{heroInfo.subtitle}</p>

                    <div className={styles.metaPillsRow}>
                        <div className={styles.metaPill}>
                            <FontAwesomeIcon
                                icon={
                                    order.delivery_method === "rapido" || isLocalStoreDelivery
                                        ? faMotorcycle
                                        : faStore
                                }
                                className={styles.metaPillIcon}
                                width={14}
                                height={14}
                            />
                            <span>{deliveryLabel}</span>
                        </div>

                        {order.status !== "Delivered" &&
                            order.status !== "Cancelled" &&
                            STORE.claims.prepTimes.enabled &&
                            STORE.claims.prepTimes.orderTrackingLabel && (
                            <div className={styles.metaPill}>
                                <FontAwesomeIcon
                                    icon={faClock}
                                    className={styles.metaPillIcon}
                                    width={14}
                                    height={14}
                                />
                                <span>Prep Time: {STORE.claims.prepTimes.orderTrackingLabel}</span>
                            </div>
                        )}

                        <PureVegStamp variant="compact" />
                    </div>
                </section>

                {/* 2. Customer Action Buttons */}
                <div className={styles.actionButtonsGrid}>
                    <a
                        href={whatsappConfirmUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.whatsappBtn}
                    >
                        <FontAwesomeIcon icon={faWhatsapp} width={18} height={18} />
                        <span>Send WhatsApp</span>
                    </a>

                    <a href={`tel:+${cleanShopPhone}`} className={styles.callBtn}>
                        <FontAwesomeIcon icon={faPhone} width={15} height={15} />
                        <span>Call Store</span>
                    </a>
                </div>

                {/* Rapido Rider Timing Notice */}
                {order.delivery_method === "rapido" &&
                    STORE.claims.deliveryMethods.enabled &&
                    STORE.claims.deliveryMethods.rapidoEnabled && (
                    <div
                        className={`${styles.noticeBox} ${
                            order.status === "Ready For Pickup" ? styles.noticeBoxReady : ""
                        }`}
                    >
                        <FontAwesomeIcon
                            icon={faMotorcycle}
                            className={styles.noticeIcon}
                            width={18}
                            height={18}
                        />
                        <div>
                            <div className={styles.noticeTitle}>
                                {order.status === "Ready For Pickup"
                                    ? "Food Ready — Book Your Rapido Rider Now"
                                    : "Rapido Parcel Instructions"}
                            </div>
                            <p className={styles.noticeBody}>
                                {order.status === "Ready For Pickup"
                                    ? "Your order is freshly packed. You can dispatch your Rapido rider to the Burger Bhau counter."
                                    : "Please wait until the status changes to Ready for Collection before booking Rapido so your food stays hot."}
                            </p>
                        </div>
                    </div>
                )}

                {/* 3. Live Order Journey Stepper */}
                {order.status !== "Cancelled" && (
                    <section className={styles.docketCard} aria-labelledby="order-timeline-heading">
                        <div className={styles.sectionTitleRow}>
                            <h2 id="order-timeline-heading" className={styles.sectionTitle}>
                                <FontAwesomeIcon
                                    icon={faClock}
                                    className={styles.sectionIcon}
                                    width={15}
                                    height={15}
                                />
                                <span>Live Progress Timeline</span>
                            </h2>
                        </div>

                        <div className={styles.stepperList}>
                            {STATUS_STEPS.map((step, idx) => {
                                const isDone = idx <= currentStepIndex;
                                const isCurrent = idx === currentStepIndex;
                                const isLast = idx === STATUS_STEPS.length - 1;
                                const timeVal =
                                    step.timeKey && order[step.timeKey]
                                        ? new Date(order[step.timeKey] as string).toLocaleTimeString("en-IN", {
                                              hour: "2-digit",
                                              minute: "2-digit",
                                          })
                                        : null;

                                return (
                                    <div key={step.status} className={styles.stepRow}>
                                        <div className={styles.stepRail}>
                                            <div
                                                className={`${styles.stepNode} ${
                                                    isCurrent
                                                        ? styles.stepNodeCurrent
                                                        : isDone
                                                            ? styles.stepNodeDone
                                                            : ""
                                                }`}
                                            >
                                                <FontAwesomeIcon
                                                    icon={isDone ? faCheck : step.icon}
                                                    width={13}
                                                    height={13}
                                                />
                                            </div>
                                            {!isLast && (
                                                <div
                                                    className={`${styles.stepLine} ${
                                                        isDone && !isCurrent ? styles.stepLineDone : ""
                                                    }`}
                                                />
                                            )}
                                        </div>

                                        <div
                                            className={`${styles.stepContent} ${
                                                isLast ? styles.stepContentLast : ""
                                            }`}
                                        >
                                            <div className={styles.stepHeadRow}>
                                                <div
                                                    className={`${styles.stepTitle} ${
                                                        isCurrent
                                                            ? styles.stepTitleCurrent
                                                            : isDone
                                                                ? styles.stepTitleDone
                                                                : ""
                                                    }`}
                                                >
                                                    {step.title}
                                                </div>
                                                {timeVal && <span className={styles.stepTime}>{timeVal}</span>}
                                            </div>

                                            <div
                                                className={`${styles.stepDesc} ${
                                                    isDone ? styles.stepDescDone : ""
                                                }`}
                                            >
                                                {step.description}
                                            </div>

                                            {isCurrent && (
                                                <div className={styles.inProgressTag}>
                                                    <FontAwesomeIcon icon={faCircleDot} width={10} height={10} />
                                                    <span>In Progress</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </section>
                )}

                {/* 4. Payment & UTR Card */}
                <section className={styles.docketCard} aria-labelledby="order-payment-heading">
                    <div className={styles.sectionTitleRow}>
                        <h2 id="order-payment-heading" className={styles.sectionTitle}>
                            Payment Verification
                        </h2>
                        <span
                            className={`${styles.badge} ${
                                order.payment_status === "Approved"
                                    ? styles.badgeSuccess
                                    : order.payment_status === "Rejected"
                                        ? styles.badgeDanger
                                        : styles.badgeBrass
                            }`}
                        >
                            {order.payment_status === "Approved"
                                ? "Verified"
                                : order.payment_status === "Rejected"
                                    ? "Rejected"
                                    : "Pending Verification"}
                        </span>
                    </div>

                    <div className={styles.utrBox}>
                        <div className={styles.utrMeta}>
                            <div className={styles.utrLabel}>Transaction Reference (UTR / UPI Ref)</div>
                            <div className={styles.utrValue}>{order.utr || "Not provided"}</div>
                        </div>

                        <button
                            type="button"
                            onClick={() => handleCopyUtr(order.utr)}
                            className={`${styles.copyBtn} ${copiedUtr ? styles.copyBtnDone : ""}`}
                        >
                            <FontAwesomeIcon icon={copiedUtr ? faCheck : faCopy} width={13} height={13} />
                            <span>{copiedUtr ? "Copied" : "Copy"}</span>
                        </button>
                    </div>

                    <div className={styles.totalRow}>
                        <span className={styles.totalLabel}>Total Amount Paid</span>
                        <span className={styles.totalValue}>₹{order.total}</span>
                    </div>
                </section>

                {/* 5. Itemized Order Details & Customer Info */}
                <section className={styles.docketCard} aria-labelledby="order-items-heading">
                    <div className={styles.sectionTitleRow}>
                        <h2 id="order-items-heading" className={styles.sectionTitle}>
                            <FontAwesomeIcon
                                icon={faReceipt}
                                className={styles.sectionIcon}
                                width={15}
                                height={15}
                            />
                            <span>Order Items ({order.order_items?.length || 0})</span>
                        </h2>
                    </div>

                    <div className={styles.itemsLedger}>
                        {order.order_items &&
                            order.order_items.map((item) => (
                                <div key={item.id || `${order.id}-${item.name}`} className={styles.ledgerRow}>
                                    <div>
                                        <span className={styles.ledgerName}>
                                            {item.quantity}x {item.name}
                                        </span>
                                        {item.variant_label && (
                                            <span className={styles.variantPill}>{item.variant_label}</span>
                                        )}
                                    </div>
                                    <span className={styles.ledgerPrice}>₹{item.price * item.quantity}</span>
                                </div>
                            ))}
                    </div>

                    <div className={styles.customerInfoBox}>
                        <div className={styles.customerRow}>
                            <span className={styles.customerKey}>Customer</span>
                            <span className={styles.customerVal}>{order.customer_name}</span>
                        </div>
                        <div className={styles.customerRow}>
                            <span className={styles.customerKey}>Phone</span>
                            <span className={styles.customerVal}>{order.customer_phone}</span>
                        </div>
                        {order.customer_address && (
                            <div className={styles.customerRow}>
                                <span className={styles.customerKey}>Delivery Address</span>
                                <span className={styles.customerVal}>{order.customer_address}</span>
                            </div>
                        )}
                    </div>
                </section>

                {/* 6. Post-Order Instagram Story Prompt (omitted only if order was cancelled) */}
                {order.status !== "Cancelled" && (
                    <section className={styles.instaStoryCard} aria-labelledby="order-insta-heading">
                        <div className={styles.instaStoryCopy}>
                            <h2 id="order-insta-heading" className={styles.instaStoryTitle}>
                                Tag @{INSTAGRAM_HANDLE} in your story
                            </h2>
                            <p className={styles.instaStoryText}>
                                Share your freshly made Burger Bhau order moment on Instagram.
                            </p>
                        </div>
                        <a
                            href={INSTAGRAM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => handleInstagramClick(e, "post_order_tracking")}
                            className={styles.instaStoryBtn}
                        >
                            <FontAwesomeIcon icon={faInstagram} width={17} height={17} aria-hidden="true" />
                            <span>Open Instagram</span>
                        </a>
                    </section>
                )}

                {/* 7. Store Counter Location */}
                <section className={styles.docketCard} aria-labelledby="order-store-heading">
                    <div className={styles.storeRow}>
                        <div className={styles.storeIconBox}>
                            <FontAwesomeIcon icon={faLocationDot} width={16} height={16} />
                        </div>
                        <div>
                            <h2 id="order-store-heading" className={styles.storeTitle}>
                                Burger Bhau Store Counter
                            </h2>
                            <div className={styles.storeAddress}>
                                {STORE.address.street}, {STORE.address.city} {STORE.address.postalCode}
                            </div>
                            <div className={styles.storeHours}>Open daily: 11:00 AM to 11:00 PM IST</div>
                        </div>
                    </div>

                    <a
                        href={STORE.mapsDirectionsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.mapsBtn}
                    >
                        <FontAwesomeIcon
                            icon={faLocationDot}
                            className={styles.sectionIcon}
                            width={14}
                            height={14}
                        />
                        <span>Get Directions on Google Maps</span>
                    </a>
                </section>

                <div className={styles.footerReturn}>
                    <Link href="/menu/" className={styles.footerLink}>
                        Return to Menu
                    </Link>
                </div>
            </div>
            </div>
            <LandingFooter />
        </div>
    );
}
