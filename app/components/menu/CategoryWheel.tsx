"use client";

import { useEffect, useRef, useState } from "react";
import { MenuCategory } from "@/app/data/menu";
import styles from "./CategoryWheel.module.css";

interface CategoryWheelProps {
    categories: (MenuCategory & { count: number })[];
    activeIndex: number;
    onSelect: (index: number) => void;
    isSticky: boolean;
}

const CATEGORY_IMAGES: Record<string, string> = {
    burger: "/food/burger-400.webp",
    "french-fries": "/food/fries-400.webp",
    sandwich: "/food/sandwich-v2-400.webp",
    pizza: "/food/pizza-400.webp",
    "garlic-bread": "/food/garlic-bread-400.webp",
};

function getCategoryImg(id: string): string {
    return CATEGORY_IMAGES[id] || "/food/burger-400.webp";
}

export default function CategoryWheel({
    categories,
    activeIndex,
    onSelect,
    isSticky,
}: CategoryWheelProps) {
    const dragStartX = useRef<number | null>(null);
    const [dragDelta, setDragDelta] = useState(0);
    const [isDragging, setIsDragging] = useState(false);

    const activeCat = categories[activeIndex] || categories[0];

    const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest("a, button")) return;
        dragStartX.current = e.clientX;
        setIsDragging(true);
        setDragDelta(0);
        e.currentTarget.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
        if (!isDragging || dragStartX.current === null) return;
        setDragDelta(e.clientX - dragStartX.current);
    };

    const handlePointerUp = () => {
        if (!isDragging) return;
        if (Math.abs(dragDelta) > 38) {
            const step = dragDelta < 0 ? 1 : -1;
            const len = categories.length;
            const next = ((activeIndex + step) % len + len) % len;
            onSelect(next);
        }
        dragStartX.current = null;
        setIsDragging(false);
        setDragDelta(0);
    };

    // Keep drag visual angle smooth while dragging
    const dragAngleOffset = isDragging ? Math.max(-24, Math.min(24, dragDelta * 0.16)) : 0;

    return (
        <>
            {/* Compact sticky category bar shown after scrolling down */}
            <div className={`${styles.stickyBar} ${isSticky ? styles.stickyBarVisible : ""}`} aria-hidden={!isSticky}>
                <div className={styles.stickyScroller}>
                    {categories.map((cat, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                            <a
                                key={`sticky-${cat.id}`}
                                href={`#section-${cat.id}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    onSelect(idx);
                                }}
                                className={`${styles.stickyPill} ${isActive ? styles.stickyPillActive : ""}`}
                                aria-current={isActive ? "true" : undefined}
                            >
                                <span>{cat.name}</span>
                                <span className={styles.stickyCount}>{cat.count}</span>
                            </a>
                        );
                    })}
                </div>
            </div>

            {/* Rotating Half-Wheel */}
            <section
                className={`${styles.wheelSection} ${isSticky ? styles.wheelShrunk : ""}`}
                aria-label="Category wheel"
            >
                <div
                    className={styles.wheelStage}
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onPointerCancel={handlePointerUp}
                >
                    <div className={styles.arcTrack} aria-hidden="true" />

                    <div className={styles.wheelItems}>
                        {categories.map((cat, idx) => {
                            const len = categories.length;
                            let offset = idx - activeIndex;
                            if (len > 2) {
                                if (offset > Math.floor(len / 2)) offset -= len;
                                if (offset < -Math.floor(len / 2)) offset += len;
                            }
                            const angleDeg = offset * 30 + dragAngleOffset;
                            const rad = (angleDeg * Math.PI) / 180;
                            // Arc radius: 190px horizontal spread, 105px vertical drop curve
                            const tx = Math.sin(rad) * 195;
                            const ty = (1 - Math.cos(rad)) * 105;
                            const isSelected = idx === activeIndex;
                            const scale = isSelected ? 1.16 : Math.max(0.72, 1 - Math.abs(offset) * 0.14);
                            const opacity = Math.max(0.42, 1 - Math.abs(offset) * 0.26);

                            return (
                                <a
                                    key={cat.id}
                                    href={`#section-${cat.id}`}
                                    onClick={(e) => {
                                        e.preventDefault();
                                        onSelect(idx);
                                    }}
                                    className={`${styles.wheelNode} ${isSelected ? styles.wheelNodeActive : ""}`}
                                    style={{
                                        transform: `translate3d(${tx.toFixed(1)}px, ${ty.toFixed(1)}px, 0) scale(${scale.toFixed(3)})`,
                                        opacity: opacity.toFixed(2),
                                        zIndex: isSelected ? 5 : 4 - Math.abs(offset),
                                        transition: isDragging
                                            ? "none"
                                            : "transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.32s ease",
                                    }}
                                    aria-current={isSelected ? "true" : undefined}
                                >
                                    <span className={styles.nodeImgWrap}>
                                        <img
                                            src={getCategoryImg(cat.id)}
                                            alt={`${cat.name} at Burger Bhau Kothariya`}
                                            width={76}
                                            height={76}
                                            loading="lazy"
                                            decoding="async"
                                            className={styles.nodeImg}
                                        />
                                    </span>
                                    <span className={styles.nodeLabel}>{cat.name}</span>
                                </a>
                            );
                        })}
                    </div>

                    {/* Center Active Hub Readout */}
                    {activeCat && (
                        <div className={styles.hubSummary} aria-live="polite">
                            <span className={styles.hubName}>{activeCat.name}</span>
                            <span className={styles.hubCount}>
                                {activeCat.count} {activeCat.count === 1 ? "item" : "items"}
                            </span>
                        </div>
                    )}
                </div>
            </section>
        </>
    );
}
