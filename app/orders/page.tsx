"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuthStore } from "@/store/authStore";
import { supabase } from "@/lib/supabase";
import { Order } from "@/lib/types";
import LandingFooter from "@/app/components/landing/LandingFooter";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowLeft,
    faBoxOpen,
    faMotorcycle,
    faStore,
    faChevronRight,
    faReceipt,
} from "@fortawesome/free-solid-svg-icons";
import styles from "./orders.module.css";

export default function MyOrdersPage() {
    const router = useRouter();
    const { user, isLoading } = useAuthStore();

    const [orders, setOrders] = useState<Order[]>([]);
    const [loadingOrders, setLoadingOrders] = useState(true);

    useEffect(() => {
        if (!isLoading && !user) {
            router.push("/login");
            return;
        }

        async function fetchMyOrders() {
            if (!user) return;
            setLoadingOrders(true);

            const { data, error } = await supabase
                .from("orders")
                .select("*, order_items(*)")
                .eq("customer_id", user.id)
                .order("created_at", { ascending: false });

            if (error) {
                console.error("Error fetching orders:", error);
            } else if (data) {
                setOrders(data as Order[]);
            }
            setLoadingOrders(false);
        }

        if (user) {
            fetchMyOrders();
        }
    }, [user, isLoading, router]);

    const getStatusClass = (status: string) => {
        if (status === "Delivered" || status === "Ready For Pickup") {
            return `${styles.badge} ${styles.badgeSuccess}`;
        }
        if (status === "Cancelled") {
            return `${styles.badge} ${styles.badgeDanger}`;
        }
        if (status === "Accepted" || status === "Preparing") {
            return `${styles.badge} ${styles.badgeAccent}`;
        }
        return `${styles.badge} ${styles.badgeBrass}`;
    };

    const formatDeliveryMethod = (method?: string, notes?: string) => {
        if (method === "local_delivery" || (notes && notes.includes("[LOCAL STORE DELIVERY]"))) {
            return "Local Delivery (By Burger Bhau)";
        }
        if (method === "rapido") return "Rapido Parcel (Book Own Rider)";
        if (method === "contact") return "Contact Store";
        return "Self Counter Pickup";
    };

    if (isLoading || loadingOrders) {
        return (
            <div className={styles.centerShell}>
                <div className={styles.stateCard}>
                    <div className={styles.stateIcon}>
                        <FontAwesomeIcon icon={faReceipt} width={22} height={22} />
                    </div>
                    <h1 className={styles.stateTitle}>Loading Order History</h1>
                    <p className={styles.stateBody}>
                        Fetching your kitchen order dockets from Burger Bhau.
                    </p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.pageWrap}>
            <div className={styles.page}>
                <div className={styles.container}>
                <header className={styles.headerBar}>
                    <div className={styles.headerLeft}>
                        <Link href="/menu/" className={styles.backLink}>
                            <FontAwesomeIcon icon={faArrowLeft} width={14} height={14} />
                            <span>Menu</span>
                        </Link>
                        <h1 className={styles.pageTitle}>My Orders</h1>
                    </div>

                    <div className={styles.headerNavRight}>
                        <Link href="/profile/" className={styles.navBtn}>
                            Profile
                        </Link>
                    </div>
                </header>

                {orders.length === 0 ? (
                    <div className={styles.stateCard} style={{ maxWidth: "100%" }}>
                        <div className={styles.stateIcon}>
                            <FontAwesomeIcon icon={faBoxOpen} width={24} height={24} />
                        </div>
                        <h2 className={styles.stateTitle}>No orders placed yet</h2>
                        <p className={styles.stateBody}>
                            Explore our 100% pure vegetarian burgers, 7-inch pizzas, toasted sandwiches and loaded fries.
                        </p>
                        <Link href="/menu/" className={styles.primaryBtn}>
                            Browse Menu
                        </Link>
                    </div>
                ) : (
                    <div className={styles.ordersList}>
                        {orders.map((order) => (
                            <Link
                                key={order.id}
                                href={`/orders/${order.id}/`}
                                prefetch={false}
                                className={styles.orderCard}
                            >
                                <div className={styles.orderCardHeader}>
                                    <div>
                                        <div className={styles.orderNumber}>
                                            Order #{order.order_number || order.id.slice(0, 6).toUpperCase()}
                                        </div>
                                        <div className={styles.orderDate}>
                                            {new Date(order.created_at).toLocaleString("en-IN", {
                                                dateStyle: "medium",
                                                timeStyle: "short",
                                            })}
                                        </div>
                                    </div>
                                    <span className={getStatusClass(order.status)}>{order.status}</span>
                                </div>

                                <div className={styles.orderItemsBox}>
                                    {order.order_items && order.order_items.length > 0 ? (
                                        order.order_items.slice(0, 3).map((item) => (
                                            <div key={item.id || `${order.id}-${item.name}`} className={styles.orderItemRow}>
                                                <span>
                                                    {item.quantity}x {item.name}{" "}
                                                    {item.variant_label ? `(${item.variant_label})` : ""}
                                                </span>
                                                <span className={styles.orderItemPrice}>
                                                    ₹{item.price * item.quantity}
                                                </span>
                                            </div>
                                        ))
                                    ) : (
                                        <span>Burger Bhau Meal</span>
                                    )}
                                    {order.order_items && order.order_items.length > 3 && (
                                        <span className={styles.moreItems}>
                                            +{order.order_items.length - 3} more items
                                        </span>
                                    )}
                                </div>

                                <div className={styles.orderCardFooter}>
                                    <div className={styles.methodTag}>
                                        <FontAwesomeIcon
                                            icon={
                                                order.delivery_method === "rapido" ||
                                                order.delivery_method === "local_delivery" ||
                                                (order.notes && order.notes.includes("[LOCAL STORE DELIVERY]"))
                                                    ? faMotorcycle
                                                    : faStore
                                            }
                                            className={styles.methodIcon}
                                            width={14}
                                            height={14}
                                        />
                                        <span>{formatDeliveryMethod(order.delivery_method, order.notes)}</span>
                                    </div>

                                    <div className={styles.orderTotalWrap}>
                                        <span className={styles.orderTotal}>₹{order.total}</span>
                                        <FontAwesomeIcon
                                            icon={faChevronRight}
                                            className={styles.chevron}
                                            width={12}
                                            height={12}
                                        />
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>
            </div>
            <LandingFooter />
        </div>
    );
}
