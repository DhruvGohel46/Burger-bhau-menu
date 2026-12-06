"use client";

import { motion } from "framer-motion";
import MenuCard from "./MenuCard";
import type { MenuCategory, MenuItem } from "@/app/data/menu";
import { STORE } from "@/app/data/storeConfig";
import { buildCallUrl, buildWhatsAppUrl } from "@/app/data/shopConfig";
import styles from "./MenuSection.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBurger,
    faPizzaSlice,
    faBreadSlice,
    faBoxOpen,
    faUtensils,
    faPhone,
} from "@fortawesome/free-solid-svg-icons";
import { faWhatsapp } from "@fortawesome/free-brands-svg-icons";

function categoryIcon(iconKey: string) {
    switch (iconKey) {
        case "burger":
            return faBurger;
        case "pizza":
            return faPizzaSlice;
        case "garlic-bread":
            return faBreadSlice;
        case "sandwich":
            return faUtensils;
        case "french-fries":
            return faBoxOpen;
        case "dips":
            return faUtensils;
        default:
            return faUtensils;
    }
}

export default function MenuSection({
    category,
    items,
    index = 0,
}: {
    category: MenuCategory;
    items: MenuItem[];
    index?: number;
}) {
    const whatsappHref = buildWhatsAppUrl([], 0, undefined, undefined, undefined, STORE.whatsappNumber);
    const callHref = buildCallUrl(STORE.phone);

    return (
        <section
            id={`section-${category.id}`}
            className={`${styles.section}${index === 0 ? ` ${styles.sectionFirst}` : ""}`}
        >
            {/* Vintage Irani Café Ledger Header */}
            <motion.div
                className={styles.titleRow}
                initial={{ opacity: 0, y: 8 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-40px" }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1], delay: Math.min(index * 0.04, 0.16) }}
            >
                <h2 className={styles.title}>
                    <span aria-hidden="true" className={styles.titleIcon}>
                        <FontAwesomeIcon icon={categoryIcon(category.icon)} width={18} height={18} />
                    </span>
                    <span>{category.name}</span>
                </h2>
                <div className={styles.rule} aria-hidden="true" />
                <span className={styles.countMeta}>
                    {items.length} {items.length === 1 ? "dish" : "dishes"}
                </span>
            </motion.div>

            {/* Menu Cards Grid */}
            <div className={styles.list}>
                {items.map((item) => (
                    <MenuCard key={item.id} item={item} />
                ))}
            </div>

            {/* Category Conversion Strip */}
            <div className={styles.sectionOrderStrip}>
                <span className={styles.sectionOrderCopy}>
                    Quick order {category.name.toLowerCase()} by call or WhatsApp
                </span>
                <div className={styles.sectionOrderActions}>
                    <a href={callHref} className={styles.sectionCallLink}>
                        <FontAwesomeIcon icon={faPhone} width={13} height={13} aria-hidden="true" />
                        <span>Call {STORE.phoneDisplay}</span>
                    </a>
                    <a
                        href={whatsappHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.sectionWaLink}
                    >
                        <FontAwesomeIcon icon={faWhatsapp} width={14} height={14} aria-hidden="true" />
                        <span>WhatsApp</span>
                    </a>
                </div>
            </div>
        </section>
    );
}
