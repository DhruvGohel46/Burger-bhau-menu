"use client";

import { useState } from "react";
import Link from "next/link";
import { FAQ_ITEMS } from "@/app/data/faqData";
import styles from "./FaqSection.module.css";

export default function FaqSection() {
    const [openIndex, setOpenIndex] = useState<number | null>(0);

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
                    {FAQ_ITEMS.map((item, idx) => {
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
                                <div
                                    id={answerId}
                                    role="region"
                                    aria-labelledby={questionId}
                                    aria-hidden={!isOpen}
                                    inert={!isOpen}
                                    className={`${styles.faqPanel} ${isOpen ? styles.faqPanelOpen : styles.faqPanelClosed}`}
                                >
                                    <div className={styles.faqPanelInner}>
                                        <p className={styles.faqAnswer}>{item.answer}</p>
                                        {item.menuLinkLabel && (
                                            <p className={styles.faqActionLine}>
                                                <Link
                                                    href="/menu/"
                                                    className={styles.faqInlineLink}
                                                    tabIndex={isOpen ? undefined : -1}
                                                >
                                                    {item.menuLinkLabel}
                                                </Link>
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
