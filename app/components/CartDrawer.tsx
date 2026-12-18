"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { selectCartCount, selectCartTotal, useCartStore } from "@/app/store/cartStore";
import {
    MIN_ORDER_FOR_DELIVERY,
    MIN_ORDER_NEAR,
} from "@/app/data/shopConfig";
import { getStoreStatus } from "@/app/data/storeConfig";
import { supabase } from "@/lib/supabase";
import { useHasMounted } from "@/lib/useHasMounted";
import { useFocusTrap } from "@/lib/useFocusTrap";
import PureVegStamp from "@/app/components/PureVegStamp";
import styles from "./CartDrawer.module.css";
import CartItem from "./CartItem";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faReceipt, faXmark, faCartShopping, faClock } from "@fortawesome/free-solid-svg-icons";

export default function CartDrawer() {
    const hasMounted = useHasMounted();
    const cartItems = useCartStore((s) => s.cartItems);
    const isCartOpen = useCartStore((s) => s.isCartOpen);
    const setIsCartOpen = useCartStore((s) => s.setIsCartOpen);
    const cartTotal = useCartStore(selectCartTotal);
    const cartCount = useCartStore(selectCartCount);

    const router = useRouter();
    const panelRef = useRef<HTMLDivElement>(null);
    const [minOrder, setMinOrder] = useState<number>(MIN_ORDER_FOR_DELIVERY);

    useFocusTrap(isCartOpen, panelRef, () => setIsCartOpen(false));

    useEffect(() => {
        async function loadShopSettings() {
            try {
                const { data } = await supabase
                    .from("shop_settings")
                    .select("min_order_for_delivery")
                    .eq("id", 1)
                    .single();
                if (data && typeof data.min_order_for_delivery === "number") {
                    setMinOrder(data.min_order_for_delivery);
                }
            } catch {
                // Keep defaults
            }
        }
        loadShopSettings();
    }, []);

    const storeStatus = hasMounted ? getStoreStatus() : null;
    const isStoreClosed = Boolean(storeStatus && storeStatus.statusText && !storeStatus.isOpen);

    const handleProceedToCheckout = () => {
        setIsCartOpen(false);
        try {
            router.push("/checkout/");
        } catch {
            // Fallback navigation below
        }
        if (typeof window !== "undefined") {
            window.location.assign("/checkout/");
        }
    };

    return (
        <AnimatePresence>
            {isCartOpen && (
                <>
                    {/* Solid Espresso Backdrop */}
                    <motion.div
                        key="cart-drawer-backdrop"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                        onClick={() => setIsCartOpen(false)}
                        className={styles.backdrop}
                    />

                    {/* Perforated Burger Bhau Bill Docket */}
                    <motion.div
                        ref={panelRef}
                        key="cart-drawer-panel"
                        initial={{ opacity: 0, x: 24 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 24 }}
                        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                        className={`${styles.panel} safe-top`}
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="cart-drawer-title"
                    >
                        {/* Bill Docket Header */}
                        <div className={styles.header}>
                            <div className={styles.headerLeft}>
                                <FontAwesomeIcon
                                    icon={faReceipt}
                                    width={18}
                                    height={18}
                                    className={styles.headerIcon}
                                    aria-hidden="true"
                                />
                                <div className={styles.titleBlock}>
                                    <h2 id="cart-drawer-title" className={styles.title}>
                                        Your Order Docket
                                    </h2>
                                    <span className={styles.sub}>
                                        {cartCount} {cartCount === 1 ? "item" : "items"}
                                    </span>
                                </div>
                            </div>

                            <div className={styles.headerRight}>
                                <PureVegStamp variant="compact" className={styles.vegStamp} />
                                <button
                                    type="button"
                                    onClick={() => setIsCartOpen(false)}
                                    className={styles.close}
                                    aria-label="Close order docket"
                                >
                                    <FontAwesomeIcon icon={faXmark} width={18} height={18} />
                                </button>
                            </div>
                        </div>

                        {/* Non-blocking Closed-Hours Notice */}
                        {isStoreClosed && storeStatus && (
                            <div className={styles.closedNotice} role="status">
                                <FontAwesomeIcon
                                    icon={faClock}
                                    width={15}
                                    height={15}
                                    className={styles.closedIcon}
                                    aria-hidden="true"
                                />
                                <p className={styles.closedText}>
                                    {storeStatus.statusText}. You can still prepare your order slip or send a WhatsApp inquiry for when the kitchen opens.
                                </p>
                            </div>
                        )}

                        {/* Itemized Docket List */}
                        <div className={styles.list}>
                            {cartItems.length === 0 ? (
                                <div className={styles.empty}>
                                    <div className={styles.emptyIcon} aria-hidden="true">
                                        <FontAwesomeIcon icon={faCartShopping} width={32} height={32} />
                                    </div>
                                    <h3 className={styles.emptyTitle}>Your docket is empty</h3>
                                    <p className={styles.emptyText}>
                                        Browse our menu and add dishes to start your order slip.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={() => setIsCartOpen(false)}
                                        className={styles.emptyBtn}
                                    >
                                        Browse Menu
                                    </button>
                                </div>
                            ) : (
                                <div className={styles.ledgerSheet}>
                                    {cartItems.map((item) => (
                                        <CartItem key={item.id} item={item} />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Perforated Bill Summary Footer */}
                        {cartItems.length > 0 && (
                            <div className={`${styles.footer} safe-bottom`}>
                                <div className={styles.subtotalRow}>
                                    <span className={styles.subtotalLabel}>Bill Subtotal</span>
                                    <span className={styles.subtotalLeader} aria-hidden="true" />
                                    <span className={styles.subtotalValue}>₹{cartTotal}</span>
                                </div>

                                {cartTotal < minOrder && (
                                    <p className={styles.minOrderNote}>
                                        Store local delivery starts at ₹{MIN_ORDER_NEAR} within 100m or ₹{minOrder} within 400m. Self Pickup and Rapido Parcel are open for any order total.
                                    </p>
                                )}

                                <div className={styles.ctaGroup}>
                                    <button
                                        type="button"
                                        onClick={handleProceedToCheckout}
                                        className={styles.cta}
                                    >
                                        Proceed to Checkout
                                    </button>
                                </div>

                                <p className={styles.note}>
                                    Single secure checkout via UPI QR and UTR verification
                                </p>
                            </div>
                        )}
                    </motion.div>
                </>
            )}
        </AnimatePresence>
    );
}
