import type { Metadata } from "next";
import { getDynamicMenuItems, type MenuItem } from "@/app/data/menu";
import { STORE } from "@/app/data/storeConfig";
import { SITE_URL } from "@/lib/siteConfig";
import {
    buildBreadcrumbJsonLd,
    buildCategoryFaqJsonLd,
    buildCompactLocalBusinessJsonLd,
} from "@/lib/restaurantSchema";
import CategoryLandingPage, { type LandingFaqItem } from "@/app/components/CategoryLandingPage";

const PAGE_PATH = "/burgers-in-rajkot/";
const PAGE_URL = `${SITE_URL}${PAGE_PATH}`;

function getMinMax(items: MenuItem[]): { min: number; max: number } {
    const prices = items
        .flatMap((it) =>
            it.variants && it.variants.length > 0
                ? it.variants.map((v) => Number(v.price))
                : [Number(it.price ?? 0)]
        )
        .filter((p) => Number.isFinite(p) && p > 0);
    if (prices.length === 0) return { min: 40, max: 100 };
    return { min: Math.min(...prices), max: Math.max(...prices) };
}

function getItemPriceText(items: MenuItem[], id: string): string {
    const found = items.find((i) => i.id === id);
    if (!found) return "";
    if (found.variants && found.variants.length > 0) {
        const prices = Array.from(new Set(found.variants.map((v) => v.price))).sort((a, b) => a - b);
        return prices.length > 1 ? `₹${prices[0]}/₹${prices[prices.length - 1]}` : `₹${prices[0]}`;
    }
    return `₹${found.price ?? 0}`;
}

export async function generateMetadata(): Promise<Metadata> {
    const items = await getDynamicMenuItems();
    const burgers = items.filter((i) => i.category?.trim().toLowerCase() === "burger");
    const { min } = getMinMax(burgers);
    const title = `Pure Veg Burgers in Rajkot from ₹${min} | Burger Bhau Kothariya`;
    const description = `Browse ${burgers.length} 100% pure veg burgers in Rajkot starting at ₹${min} at Burger Bhau, Rolex Road, Kothariya. Pickup for all of Rajkot, Swiggy & 3 km delivery.`;

    return {
        title: { absolute: title },
        description,
        alternates: { canonical: PAGE_URL },
        openGraph: {
            title,
            description,
            url: PAGE_URL,
            type: "website",
            locale: "en_IN",
            images: [{ url: "/og-image.jpg", width: 1200, height: 630, alt: title }],
        },
        twitter: {
            card: "summary_large_image",
            title,
            description,
            images: ["/og-image.jpg"],
        },
    };
}

export default async function BurgersInRajkotPage() {
    const allItems = await getDynamicMenuItems();
    const burgers = allItems.filter((i) => i.category?.trim().toLowerCase() === "burger");
    const { min, max } = getMinMax(burgers);
    const bhauSpecialPrice = getItemPriceText(burgers, "burger-bhau-special");
    const tandooriPrice = getItemPriceText(burgers, "burger-tandoori-tadka");
    const jainPrice = getItemPriceText(burgers, "burger-jain-chipotle");

    const introParagraphs = [
        `Looking for freshly assembled pure veg burgers in Rajkot without spending café prices? At Burger Bhau Kothariya on Rolex Road, every burger starts on a soft toasted bun built to order with hot crisp patties, shredded vegetables, and house sauces. Our counter keeps zero meat, poultry, or eggs anywhere in the kitchen, making it a straightforward stop for families, students, and evening snack groups visiting from across Rajkot.`,
        `The burger board currently carries ${burgers.length} pure vegetarian options priced between ₹${min} and ₹${max}. Value staples like the Aloo Tikki Burger keep things light and crunchy for a quick bite, while bold regional and global sauces define the middle tier — including Tandoori Tadka (${tandooriPrice || "₹50/₹60"}), Korean Burger, African Peri Peri, La Mexicano, and Punjabi Makni. When you want a bigger plate, the signature Bhau Special Open Burger (${bhauSpecialPrice || "₹100"}) trades the standard lid for a loaded open-face serve stacked with melted cheese and creamy dressing.`,
        `Most regular burgers can be ordered as you like them with straightforward pricing shown clearly on every card below. If you are planning a visit, we are located ${STORE.address.street}, ${STORE.address.city}, ${STORE.address.state} ${STORE.address.postalCode}, open daily from 11:00 AM to 11:00 PM IST with plenty of customer parking space outside the shop on Rolex Road. Everyone across Rajkot is welcome to drop by for pickup or counter dining; delivery is available only within 3 km of our Kothariya store via Swiggy or direct enquiry on WhatsApp.`,
    ];

    const faqs: LandingFaqItem[] = [
        {
            question: "What is the price range for veg burgers at Burger Bhau Kothariya?",
            answer: `Across all ${burgers.length} burgers on our live menu, prices start at ₹${min} for entry-level classics and go up to ₹${max} for the Bhau Special Open Burger. Exact pricing for every burger and variant is shown directly on this page and on /menu/.`,
        },
        {
            question: "Which spicy or signature burgers do regulars usually pick first?",
            answer: `Guests looking for heat and smoky sauces often choose the Tandoori Tadka Burger (${tandooriPrice || "₹50/₹60"}), Korean Burger, African Peri Peri Burger, or Hot Like Hill Burger. If you prefer a milder creamy bite, Aloo Tikki and Veggie Lovers are easy starting points.`,
        },
        {
            question: "Do you have a Jain burger option in Rajkot?",
            answer: `Our menu lists the Jain Chipotle Burger (${jainPrice || "₹50/₹60"}). ${STORE.dietary.jainPublicNote}`,
        },
        {
            question: "Can I get these burgers delivered anywhere in Rajkot?",
            answer: `Store own-rider delivery is available within 3 km of our Kothariya store on Rolex Road (minimum order ₹299, delivery charge ₹30), and you can also check Swiggy nearby. Outside 3 km across Rajkot, you can visit or pick up daily from 11:00 AM to 11:00 PM IST, or book your own Rapido Parcel rider.`,
        },
    ];

    const localBusinessJsonLd = buildCompactLocalBusinessJsonLd();
    const faqJsonLd = buildCategoryFaqJsonLd(PAGE_PATH, faqs);
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Pure Veg Burgers in Rajkot", path: PAGE_PATH },
    ]);

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
            />
            <CategoryLandingPage
                breadcrumbLabel="Burgers in Rajkot"
                eyebrow={`Burger Counter · ${burgers.length} Pure Veg Options`}
                h1="Pure Veg Burgers in Rajkot"
                introParagraphs={introParagraphs}
                primaryCtaLabel="Open full interactive menu"
                primaryCtaHref="/menu/#section-burger"
                groups={[
                    {
                        id: "burgers-list",
                        heading: `All ${burgers.length} Pure Veg Burgers`,
                        summary: `Live pricing from ₹${min} to ₹${max}. Prepared fresh to order at Beside Axis Bank, Rolex Road, Kothariya, Rajkot.`,
                        items: burgers,
                    },
                ]}
                faqs={faqs}
                exploreLinks={[
                    {
                        title: "7-inch & Cheese Burst Pizza",
                        description: "Freshly baked pure veg 7-inch pizzas topped with molten cheese pulls and spiced paneer.",
                        href: "/pizza-in-rajkot/",
                        ctaLabel: "Explore pizzas",
                    },
                    {
                        title: "Pure Veg Fast Food in Rajkot",
                        description: "Loaded crinkle fries, triple-layer grilled sandwiches, and herb garlic bread on Rolex Road.",
                        href: "/pure-veg-fast-food-rajkot/",
                        ctaLabel: "Explore fast food",
                    },
                    {
                        title: "Visit & Store Hours",
                        description: "Find Beside Axis Bank, Surbhi Possible 3 with parking notes, map pin, and daily hours.",
                        href: "/visit/",
                        ctaLabel: "Plan your visit",
                    },
                ]}
            />
        </>
    );
}
