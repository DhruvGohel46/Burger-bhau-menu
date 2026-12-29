import Image from "next/image";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faInstagram } from "@fortawesome/free-brands-svg-icons";
import {
    faArrowLeft,
    faArrowRight,
    faCamera,
    faLocationDot,
    faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import { MenuItem } from "@/app/data/menu";
import { STORE } from "@/app/data/storeConfig";
import { INSTAGRAM_HANDLE, INSTAGRAM_URL } from "@/lib/instagram";
import PureVegStamp from "@/app/components/PureVegStamp";
import OrderWaysSection from "@/app/components/OrderWaysSection";
import LandingFooter from "@/app/components/landing/LandingFooter";
import StickyActionBar from "@/app/components/StickyActionBar";
import styles from "./CategoryLandingPage.module.css";

export interface LandingFaqItem {
    question: string;
    answer: string;
}

export interface RelatedCategoryCard {
    title: string;
    description: string;
    href: string;
    ctaLabel: string;
}

export interface CategorySectionGroup {
    id: string;
    heading: string;
    summary: string;
    items: MenuItem[];
}

interface CategoryLandingPageProps {
    breadcrumbLabel: string;
    h1: string;
    eyebrow: string;
    introParagraphs: string[];
    primaryCtaLabel: string;
    primaryCtaHref: string;
    groups: CategorySectionGroup[];
    highlightStrip?: {
        heading: string;
        items: RelatedCategoryCard[];
    };
    faqs: LandingFaqItem[];
    exploreLinks: RelatedCategoryCard[];
}

export function formatMenuItemPriceLabel(item: MenuItem): string {
    if (item.variants && item.variants.length > 0) {
        const prices = Array.from(new Set(item.variants.map((v) => Number(v.price)).filter((p) => p > 0))).sort(
            (a, b) => a - b
        );
        if (prices.length === 1) return `₹${prices[0]}`;
        if (prices.length > 1) return `₹${prices[0]} / ₹${prices[prices.length - 1]}`;
    }
    return `₹${item.price ?? 0}`;
}

export function getRealCardPhoto(image?: string): string {
    if (!image) return "/logo-120.webp";
    const trimmed = image.trim();
    if (trimmed === "" || trimmed.startsWith("/logo-")) return "/logo-120.webp";
    return trimmed;
}

export default function CategoryLandingPage({
    breadcrumbLabel,
    h1,
    eyebrow,
    introParagraphs,
    primaryCtaLabel,
    primaryCtaHref,
    groups,
    highlightStrip,
    faqs,
    exploreLinks,
}: CategoryLandingPageProps) {
    return (
        <div className={styles.page}>
            <header className={styles.header}>
                <div className={styles.headerInner}>
                    <Link href="/" className={styles.brandLink}>
                        <Image
                            src="/BURGER-BHAU-logo.webp"
                            alt="Burger Bhau Kothariya"
                            width={34}
                            height={34}
                            className={styles.brandImg}
                        />
                        <span className={styles.brandName}>
                            Burger <span className={styles.brandAccent}>Bhau</span>
                            <span className={styles.branchName}>, {STORE.branch}</span>
                        </span>
                    </Link>

                    <nav className={styles.navActions} aria-label="Primary navigation">
                        <Link href="/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faArrowLeft} width={13} height={13} aria-hidden="true" />
                            <span>Home</span>
                        </Link>
                        <Link href="/menu/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faUtensils} width={13} height={13} aria-hidden="true" />
                            <span>Menu</span>
                        </Link>
                        <Link href="/visit/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faLocationDot} width={13} height={13} aria-hidden="true" />
                            <span>Visit</span>
                        </Link>
                        <Link href="/gallery/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faCamera} width={13} height={13} aria-hidden="true" />
                            <span>Gallery</span>
                        </Link>
                        <a
                            href={INSTAGRAM_URL}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={styles.navIconLink}
                            aria-label={`Follow @${INSTAGRAM_HANDLE} on Instagram`}
                        >
                            <FontAwesomeIcon icon={faInstagram} width={18} height={18} aria-hidden="true" />
                        </a>
                    </nav>
                </div>
            </header>

            <main>
                <div className={styles.heroBand}>
                    <nav aria-label="Breadcrumb" className={styles.breadcrumbs}>
                        <Link href="/">Home</Link>
                        <span aria-hidden="true">/</span>
                        <span aria-current="page">{breadcrumbLabel}</span>
                    </nav>

                    <div className={styles.heroCard}>
                        <div className={styles.signboardTop}>
                            <span className={styles.eyebrow}>{eyebrow}</span>
                            <PureVegStamp variant="compact" onBoard />
                        </div>

                        <div className={styles.heroBody}>
                            <h1 className={styles.h1}>{h1}</h1>
                            {introParagraphs.map((paragraph, idx) => (
                                <p key={idx} className={styles.introParagraph}>
                                    {paragraph}
                                </p>
                            ))}

                            <div className={styles.heroActions}>
                                <Link href={primaryCtaHref} className={styles.primaryBtn}>
                                    <span>{primaryCtaLabel}</span>
                                    <FontAwesomeIcon icon={faArrowRight} width={14} height={14} aria-hidden="true" />
                                </Link>
                                <Link href="/visit/" className={styles.secondaryBtn}>
                                    <span>Directions &amp; hours</span>
                                </Link>
                                <a
                                    href={STORE.socialLinks.swiggy}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className={styles.secondaryBtn}
                                >
                                    <span>Order on Swiggy</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                {groups.map((group) => (
                    <section
                        key={group.id}
                        id={group.id}
                        className={styles.menuBand}
                        aria-labelledby={`${group.id}-heading`}
                    >
                        <div className={styles.sectionHead}>
                            <h2 id={`${group.id}-heading`} className={styles.sectionHeading}>
                                {group.heading}
                            </h2>
                            <p className={styles.sectionSummary}>{group.summary}</p>
                        </div>

                        <div className={styles.itemGrid}>
                            {group.items.map((item) => {
                                const imgSrc = getRealCardPhoto(item.image);
                                const priceLabel = formatMenuItemPriceLabel(item);
                                return (
                                    <article key={item.id} className={styles.itemCard}>
                                        <img
                                            src={imgSrc}
                                            alt={`${item.name} at Burger Bhau Kothariya, Rajkot`}
                                            width={400}
                                            height={300}
                                            loading="lazy"
                                            decoding="async"
                                            className={styles.itemImg}
                                        />
                                        <header className={styles.itemHeader}>
                                            <h3 className={styles.itemTitle}>
                                                <Link href={`/menu/#${item.id}`} className={styles.itemTitleLink}>
                                                    {item.name.trim()}
                                                </Link>
                                            </h3>
                                            <span className={styles.itemPrice}>{priceLabel}</span>
                                        </header>
                                        <p className={styles.itemDesc}>{item.description}</p>
                                        <footer className={styles.itemFooter}>
                                            {item.variants && item.variants.length > 0 && (
                                                <span className={styles.variantNote}>
                                                    {item.variants
                                                        .map((v) => `${v.label}: ₹${v.price}`)
                                                        .join(" · ")}
                                                </span>
                                            )}
                                            <Link
                                                href={`/menu/#${item.id}`}
                                                className={styles.itemAction}
                                            >
                                                View on menu
                                                <span className="sr-only"> — {item.name.trim()}</span>
                                            </Link>
                                        </footer>
                                    </article>
                                );
                            })}
                        </div>
                    </section>
                ))}

                {highlightStrip && (
                    <section className={styles.relatedBand} aria-labelledby="highlight-strip-heading">
                        <div className={styles.sectionHead}>
                            <h2 id="highlight-strip-heading" className={styles.sectionHeading}>
                                {highlightStrip.heading}
                            </h2>
                        </div>
                        <div className={styles.relatedGrid}>
                            {highlightStrip.items.map((card) => (
                                <Link key={card.href} href={card.href} className={styles.relatedCardLink}>
                                    <article className={styles.relatedCard}>
                                        <h3 className={styles.relatedTitle}>{card.title}</h3>
                                        <p className={styles.relatedCopy}>{card.description}</p>
                                        <span className={styles.relatedCta}>
                                            {card.ctaLabel}
                                            <FontAwesomeIcon icon={faArrowRight} width={13} height={13} aria-hidden="true" />
                                        </span>
                                    </article>
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                <OrderWaysSection />

                <section className={styles.faqBand} aria-labelledby="category-faq-heading">
                    <div className={styles.sectionHead}>
                        <h2 id="category-faq-heading" className={styles.sectionHeading}>
                            Frequently asked questions
                        </h2>
                    </div>
                    <div className={styles.faqList}>
                        {faqs.map((faq, idx) => (
                            <details key={idx} className={styles.faqItem} open={idx === 0}>
                                <summary className={styles.faqSummary}>{faq.question}</summary>
                                <p className={styles.faqAnswer}>{faq.answer}</p>
                            </details>
                        ))}
                    </div>
                </section>

                <section className={styles.relatedBand} aria-labelledby="explore-more-heading">
                    <div className={styles.sectionHead}>
                        <h2 id="explore-more-heading" className={styles.sectionHeading}>
                            Explore more at Burger Bhau Kothariya
                        </h2>
                    </div>
                    <div className={styles.relatedGrid}>
                        {exploreLinks.map((card) => (
                            <Link key={card.href} href={card.href} className={styles.relatedCardLink}>
                                <article className={styles.relatedCard}>
                                    <h3 className={styles.relatedTitle}>{card.title}</h3>
                                    <p className={styles.relatedCopy}>{card.description}</p>
                                    <span className={styles.relatedCta}>
                                        {card.ctaLabel}
                                        <FontAwesomeIcon icon={faArrowRight} width={13} height={13} aria-hidden="true" />
                                    </span>
                                </article>
                            </Link>
                        ))}
                    </div>
                </section>
            </main>

            <LandingFooter />
            <StickyActionBar />
        </div>
    );
}
