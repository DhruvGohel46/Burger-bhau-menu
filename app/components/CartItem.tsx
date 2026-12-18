"use client";

import Image from "next/image";
import { useCartStore, type CartItem as CartItemType } from "@/app/store/cartStore";
import styles from "./CartItem.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faMinus, faPlus, faTrash, faUtensils } from "@fortawesome/free-solid-svg-icons";

export default function CartItem({ item }: { item: CartItemType }) {
    const increaseQty = useCartStore((s) => s.increaseQty);
    const decreaseQty = useCartStore((s) => s.decreaseQty);
    const removeItem = useCartStore((s) => s.removeItem);

    const optionParts = [
        item.variantLabel ? `Option: ${item.variantLabel}` : null,
        item.extras && item.extras.length > 0
            ? `Extras: ${item.extras.map((e) => e.name).join(", ")}`
            : null,
    ].filter((part): part is string => Boolean(part));

    return (
        <div className={styles.row}>
            {/* Dish Thumbnail */}
            <div className={styles.image}>
                {item.image &&
                item.image.trim() !== "" &&
                !item.image.startsWith("/logo-") &&
                item.image !== "/BURGER-BHAU-logo.webp" ? (
                    <Image
                        src={item.image.trim()}
                        alt={item.name}
                        fill
                        sizes="60px"
                    />
                ) : (
                    <div className={styles.imageFallback} aria-hidden="true">
                        <FontAwesomeIcon icon={faUtensils} width={18} height={18} />
                    </div>
                )}
            </div>

            {/* Docket Ledger Line Details */}
            <div className={styles.body}>
                <div className={styles.top}>
                    <h3 className={styles.name}>{item.name}</h3>
                    <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className={styles.remove}
                        aria-label={`Remove ${item.name} from docket`}
                    >
                        <FontAwesomeIcon icon={faTrash} width={14} height={14} />
                    </button>
                </div>

                {optionParts.length > 0 && (
                    <div className={styles.options}>{optionParts.join(", ")}</div>
                )}

                <div className={styles.bottom}>
                    <span className={styles.price}>₹{item.price * item.quantity}</span>

                    <div className={styles.qty}>
                        <button
                            type="button"
                            onClick={() => decreaseQty(item.id)}
                            className={styles.qtyBtn}
                            aria-label={`Decrease quantity of ${item.name}`}
                        >
                            <FontAwesomeIcon icon={faMinus} width={12} height={12} />
                        </button>
                        <span className={styles.qtyVal}>{item.quantity}</span>
                        <button
                            type="button"
                            onClick={() => increaseQty(item.id)}
                            className={styles.qtyBtn}
                            aria-label={`Increase quantity of ${item.name}`}
                        >
                            <FontAwesomeIcon icon={faPlus} width={12} height={12} />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
