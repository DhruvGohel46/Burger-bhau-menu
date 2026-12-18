"use client";

import { motion, AnimatePresence } from "framer-motion";
import { selectCartCount, selectCartTotal, useCartStore } from "@/app/store/cartStore";
import { useHasMounted } from "@/lib/useHasMounted";
import styles from "./FloatingCartBar.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBagShopping, faChevronRight } from "@fortawesome/free-solid-svg-icons";

export default function FloatingCartBar() {
    const hasMounted = useHasMounted();
    const cartItems = useCartStore((s) => s.cartItems);
    const cartCount = useCartStore(selectCartCount);
    const cartTotal = useCartStore(selectCartTotal);
    const setIsCartOpen = useCartStore((s) => s.setIsCartOpen);

    const visible = hasMounted && cartItems.length > 0;

    return (
        <AnimatePresence>
            {visible && (
                <motion.div
                    initial={{ y: 40, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 40, opacity: 0 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className={`${styles.wrap} safe-bottom`}
                >
                    <button
                        type="button"
                        onClick={() => setIsCartOpen(true)}
                        className={styles.bar}
                        aria-label={`View order docket with ${cartCount} ${cartCount === 1 ? "item" : "items"}, total ₹${cartTotal}`}
                    >
                        <div className={styles.left}>
                            <div className={styles.iconWrapper} aria-hidden="true">
                                <FontAwesomeIcon icon={faBagShopping} width={18} height={18} />
                                {cartCount > 0 && (
                                    <span className={styles.countBadge}>{cartCount}</span>
                                )}
                            </div>
                            <span className={styles.itemsText}>
                                {cartCount} {cartCount === 1 ? "item" : "items"}
                            </span>
                        </div>

                        <div className={styles.right}>
                            <span className={styles.total}>₹{cartTotal}</span>
                            <span className={styles.view}>
                                <span>View Order</span>
                                <FontAwesomeIcon icon={faChevronRight} width={12} height={12} aria-hidden="true" />
                            </span>
                        </div>
                    </button>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
