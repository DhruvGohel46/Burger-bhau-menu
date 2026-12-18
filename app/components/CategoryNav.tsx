"use client";

import { motion } from "framer-motion";
import { categories, type MenuCategory } from "@/app/data/menu";
import { useEffect, useRef, useState } from "react";
import styles from "./CategoryNav.module.css";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faBurger,
    faPizzaSlice,
    faBreadSlice,
    faBoxOpen,
    faUtensils,
} from "@fortawesome/free-solid-svg-icons";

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

export default function CategoryNav({ categories: navCategories = categories }: { categories?: MenuCategory[] }) {
    const [activeCategory, setActiveCategory] = useState(navCategories[0]?.id || "burger");
    const scrollRef = useRef<HTMLDivElement>(null);
    const itemRefs = useRef<Record<string, HTMLElement | null>>({});

    useEffect(() => {
        const handleScroll = () => {
            const scrollPosition = window.scrollY + 136;

            for (let i = navCategories.length - 1; i >= 0; i--) {
                const section = document.getElementById(`section-${navCategories[i].id}`);
                if (section && section.offsetTop <= scrollPosition) {
                    setActiveCategory(navCategories[i].id);
                    break;
                }
            }
        };

        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [navCategories]);

    useEffect(() => {
        const activeItem = itemRefs.current[activeCategory];
        if (activeItem && scrollRef.current) {
            const container = scrollRef.current;
            const itemLeft = activeItem.offsetLeft;
            const itemWidth = activeItem.offsetWidth;
            const containerWidth = container.offsetWidth;
            const scrollLeft = itemLeft - containerWidth / 2 + itemWidth / 2;
            container.scrollTo({ left: scrollLeft, behavior: "smooth" });
        }
    }, [activeCategory]);

    const scrollToCategory = (id: string) => {
        const element = document.getElementById(`section-${id}`);
        if (element) {
            const yOffset = -132;
            const y = element.getBoundingClientRect().top + window.scrollY + yOffset;
            window.scrollTo({ top: y, behavior: "smooth" });
            setActiveCategory(id);
        }
    };

    return (
        <nav className={styles.wrap} aria-label="Menu categories">
            <div ref={scrollRef} className={styles.scroller}>
                {navCategories.map((cat) => {
                    const isActive = activeCategory === cat.id;
                    return (
                        <a
                            key={cat.id}
                            href={`#section-${cat.id}`}
                            ref={(el) => {
                                itemRefs.current[cat.id] = el;
                            }}
                            onClick={(e) => {
                                e.preventDefault();
                                scrollToCategory(cat.id);
                            }}
                            className={`${styles.pill} ${isActive ? styles.pillActive : ""}`}
                            aria-current={isActive ? "true" : undefined}
                        >
                            {isActive && (
                                <motion.div
                                    layoutId="activeCategoryPill"
                                    className={styles.activeBg}
                                    initial={false}
                                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                                />
                            )}
                            <span className={styles.icon} aria-hidden="true">
                                <FontAwesomeIcon icon={categoryIcon(cat.icon)} width={14} height={14} />
                            </span>
                            <span>{cat.name}</span>
                        </a>
                    );
                })}
            </div>
        </nav>
    );
}
