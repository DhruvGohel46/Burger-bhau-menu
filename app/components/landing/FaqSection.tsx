"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { buildFaqItems } from "@/app/data/faqData";
import { menuItems as defaultMenuItems, type MenuItem } from "@/app/data/menu";
import styles from "./FaqSection.module.css";

interface FaqSectionProps {
    items?: MenuItem[];
}

interface FaqPanelProps {
    id: string;
    labelledBy: string;
    isOpen: boolean;
    answer: string;
    menuLinkLabel?: string;
}

function FaqAnswerPanel({ id, labelledBy, isOpen, answer, menuLinkLabel }: FaqPanelProps) {
    const innerRef = useRef<HTMLDivElement>(null);
    const hasMountedRef = useRef(false);
    const [panelHeight, setPanelHeight] = useState<string>(isOpen ? "auto" : "0px");

    useEffect(() => {
        const inner = innerRef.current;
        if (!inner) return;

        // Avoid flashing animation on initial mount (keeps SSR height = auto for item 0)
        if (!hasMountedRef.current) {
            hasMountedRef.current = true;
            setPanelHeight(isOpen ? "auto" : "0px");
            return;
        }

        const targetHeight = inner.scrollHeight;
        let raf1 = 0;
        let raf2 = 0;

        if (isOpen) {
            setPanelHeight("0px");
            raf1 = window.requestAnimationFrame(() => {
                raf2 = window.requestAnimationFrame(() => {
                    setPanelHeight(`${inner.scrollHeight}px`);
                });
            });
        } else {
            // Lock current rendered pixel height before animating smoothly back to 0px
            setPanelHeight(`${targetHeight}px`);
            raf1 = window.requestAnimationFrame(() => {
                raf2 = window.requestAnimationFrame(() => {
                    setPanelHeight("0px");
                });
            });
        }

        return () => {
            if (raf1) window.cancelAnimationFrame(raf1);
            if (raf2) window.cancelAnimationFrame(raf2);
        };
    }, [isOpen]);

    const handleTransitionEnd = (e: React.TransitionEvent<HTMLDivElement>) => {
        if (e.propertyName === "height" && isOpen) {
            setPanelHeight("auto");
        }
    };

    return (
        <div
            id={id}
            role="region"
            aria-labelledby={labelledBy}
            aria-hidden={!isOpen}
            inert={!isOpen}
            onTransitionEnd={handleTransitionEnd}
            style={{ height: panelHeight }}
            className={`${styles.faqPanel} ${isOpen ? styles.faqPanelOpen : styles.faqPanelClosed}`}
        >
            <div ref={innerRef} className={styles.faqPanelInner}>
                <p className={styles.faqAnswer}>{answer}</p>
                {menuLinkLabel && (
                    <p className={styles.faqActionLine}>
                        <Link
                            href="/menu/"
                            className={styles.faqInlineLink}
                            tabIndex={isOpen ? undefined : -1}
                        >
                            {menuLinkLabel}
                        </Link>
                    </p>
                )}
            </div>
        </div>
    );
}

export default function FaqSection({ items }: FaqSectionProps) {
    const [openIndex, setOpenIndex] = useState<number | null>(0);
    const faqItems = useMemo(
        () => buildFaqItems(items && items.length > 0 ? items : defaultMenuItems),
        [items]
    );

    const toggleQuestion = (index: number) => {
        setOpenIndex((prev) => (prev === index ? null : index));
    };

    return (
        <section className={styles.section} aria-labelledby="faq-heading">
            <div className={styles.container}>
                <div className={styles.headBlock}>
                    <h2 id="faq-heading" className={styles.title}>
                        Frequently asked questions
                    </h2>
                    <p className={styles.lead}>
                        Everything you need to know about our pure veg kitchen, location, menu prices, and orders.
                    </p>
                </div>

                <div className={styles.faqList}>
                    {faqItems.map((item, idx) => {
                        const isOpen = openIndex === idx;
                        const questionId = `faq-q-${idx}`;
                        const answerId = `faq-a-${idx}`;

                        return (
                            <div
                                key={item.id}
                                className={`${styles.faqItem} ${isOpen ? styles.faqItemOpen : ""}`}
                            >
                                <button
                                    type="button"
                                    id={questionId}
                                    aria-expanded={isOpen}
                                    aria-controls={answerId}
                                    onClick={() => toggleQuestion(idx)}
                                    className={styles.faqQuestionBtn}
                                >
                                    <span>{item.question}</span>
                                    <span
                                        className={`${styles.faqIcon} ${isOpen ? styles.faqIconOpen : ""}`}
                                        aria-hidden="true"
                                    >
                                        +
                                    </span>
                                </button>
                                <FaqAnswerPanel
                                    id={answerId}
                                    labelledBy={questionId}
                                    isOpen={isOpen}
                                    answer={item.answer}
                                    menuLinkLabel={item.menuLinkLabel}
                                />
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
