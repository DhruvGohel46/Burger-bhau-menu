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

const PAGE_PATH = "/pure-veg-fast-food-rajkot/";
const PAGE_URL = `${SITE_URL}${PAGE_PATH}`;

function getMinMax(items: MenuItem[]): { min: number; max: number } {
    const prices = items
        .flatMap((it) =>
            it.variants && it.variants.length > 0
                ? it.variants.map((v) => Number(v.price))
                : [Number(it.price ?? 0)]
        )
        .filter((p) => Number.isFinite(p) && p > 0);
    if (prices.length === 0) return { min: 30, max: 160 };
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
    const { min } = getMinMax(items);
    const title = "Pure Veg Fast Food in Rajkot | Burger Bhau, Rolex Road";
    const description = `100% pure veg fast food on Rolex Road, Kothariya, Rajkot: ${items.length} dishes from ₹${min} including sandwiches, loaded fries & garlic bread. Pickup & 3 km delivery.`;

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

export default async function PureVegFastFoodRajkotPage() {
    const allItems = await getDynamicMenuItems();
    const sandwiches = allItems.filter((i) => i.category?.trim().toLowerCase() === "sandwich");
    const fries = allItems.filter((i) => i.category?.trim().toLowerCase() === "french fries");
    const garlicBreads = allItems.filter((i) => i.category?.trim().toLowerCase() === "garlic bread");
    const burgerCount = allItems.filter((i) => i.category?.trim().toLowerCase() === "burger").length;
    const pizzaCount = allItems.filter((i) => i.category?.trim().toLowerCase() === "pizza").length;
    const { min, max } = getMinMax(allItems);
    const indoriPrice = getItemPriceText(sandwiches, "sandwich-indori-jumbo");
    const loadedFriesPrice = getItemPriceText(fries, "fries-loaded");
    const cheesy7GbPrice = getItemPriceText(garlicBreads, "garlic-cheesy-7");

    const introParagraphs = [
        `Burger Bhau Kothariya is a 100% pure vegetarian fast food counter on Rolex Road in Rajkot built around freshly cooked street snacks, honest portion sizes, and quick counter service. Nothing non-vegetarian or egg-based enters the kitchen. Today the full menu holds ${allItems.length} dishes across five categories — burgers, 7-inch pizzas, grilled sandwiches, French fries, and toasted garlic breads — priced from ₹${min} to ₹${max}.`,
        `Beyond burgers and pizzas, the snack counter shines for evening hangouts and group orders. Grilled sandwiches run from a quick Cheese Chilli toast up to the heavy three-layer Indori Jumbo Sandwich (${indoriPrice || "₹150"}), stacked with spicy masala filling, veggies, and paneer. Crinkle-cut fries cover classic salted, fiery peri peri, and saucy Loaded Fries (${loadedFriesPrice || "₹100"}), while warm baguette-style garlic breads finish with flavors like Makni, Schezwan, Veg Loaded, and Cheesy-7 Garlic Bread (${cheesy7GbPrice || "₹100"}).`,
        `Find us Beside Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya, Rajkot, Gujarat 360004. There is plenty of customer parking space right outside the store, and we stay open daily from 11:00 AM to 11:00 PM IST. Everyone across Rajkot can call ahead or drop in for pickup and counter visits, while delivery is limited strictly to within 3 km of our Kothariya store through Swiggy or direct enquiry on WhatsApp.`,
    ];

    const faqs: LandingFaqItem[] = [
        {
            question: "How many items are on the pure veg menu at Burger Bhau Kothariya?",
            answer: `There are currently ${allItems.length} pure vegetarian dishes across burgers (${burgerCount}), 7-inch pizzas (${pizzaCount}), grilled sandwiches (${sandwiches.length}), French fries (${fries.length}), and garlic breads (${garlicBreads.length}), with prices from ₹${min} to ₹${max}.`,
        },
        {
            question: "What snacks are available apart from burgers and pizzas?",
            answer: `You can pair or order standalone items from our sandwich menu (starting from ₹${getMinMax(sandwiches).min}, including Indori Jumbo Sandwich at ${indoriPrice || "₹150"}), crispy French fries (including Loaded Fries at ${loadedFriesPrice || "₹100"}), and toasted garlic breads (including Cheesy-7 at ${cheesy7GbPrice || "₹100"}).`,
        },
        {
            question: "Is parking available if we drive from another part of Rajkot?",
            answer: `Yes. Plenty of customer parking space is available right outside our Rolex Road counter at Beside Axis Bank, Surbhi Possible 3, Kothariya, Rajkot. Pickup and visits are open daily from 11:00 AM to 11:00 PM IST.`,
        },
        {
            question: "How do pickup, Swiggy, and 3 km delivery work?",
            answer: `Pickup at the counter is open to customers anywhere in Rajkot — call or WhatsApp ${STORE.phoneDisplay} before arriving. Own-rider store delivery covers within 3 km of our Kothariya store (minimum order ₹299, delivery charge ₹30), Swiggy is available nearby, and Rapido Parcel lets customers across Rajkot book their own rider.`,
        },
    ];

    const localBusinessJsonLd = buildCompactLocalBusinessJsonLd();
    const faqJsonLd = buildCategoryFaqJsonLd(PAGE_PATH, faqs);
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Pure Veg Fast Food in Rajkot", path: PAGE_PATH },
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
                breadcrumbLabel="Pure Veg Fast Food in Rajkot"
                eyebrow={`Rolex Road Counter · ${allItems.length} Pure Veg Dishes`}
                h1="Pure Veg Fast Food in Rajkot"
                introParagraphs={introParagraphs}
                primaryCtaLabel={`Browse all ${allItems.length} items`}
                primaryCtaHref="/menu/"
                groups={[
                    {
                        id: "sandwiches-list",
                        heading: `Grilled Sandwiches (${sandwiches.length})`,
                        summary: `Double- and triple-layer vegetarian sandwiches toasted fresh, including the Indori Jumbo Sandwich (${indoriPrice || "₹150"}).`,
                        items: sandwiches,
                    },
                    {
                        id: "fries-list",
                        heading: `French Fries (${fries.length})`,
                        summary: "Golden crisp fries served salted, tossed in peri peri spice, or topped generously with warm cheese sauce.",
                        items: fries,
                    },
                    {
                        id: "garlic-bread-list",
                        heading: `Toasted Garlic Bread (${garlicBreads.length})`,
                        summary: "Crisp herb-buttered bread topped with molten cheese blends, sweet corn, and bold desi seasonings.",
                        items: garlicBreads,
                    },
                ]}
                highlightStrip={{
                    heading: "Looking for Burgers or 7-inch Pizzas?",
                    items: [
                        {
                            title: `Pure Veg Burgers (${burgerCount})`,
                            description: "Explore our toasted-bun veg burger lineup, sauces, cheese choices, and live prices.",
                            href: "/burgers-in-rajkot/",
                            ctaLabel: "Open burgers page",
                        },
                        {
                            title: `7-inch & Cheese Burst Pizzas (${pizzaCount})`,
                            description: "Check baked-fresh 7-inch pizzas from classic Veg to Cheese Burst and paneer specials.",
                            href: "/pizza-in-rajkot/",
                            ctaLabel: "Open pizza page",
                        },
                        {
                            title: `Complete Menu (${allItems.length} items)`,
                            description: "Use search, wheel navigation, and live cart checkout across every kitchen category.",
                            href: "/menu/",
                            ctaLabel: "Open full menu",
                        },
                    ],
                }}
                faqs={faqs}
                exploreLinks={[
                    {
                        title: "Pure Veg Burgers in Rajkot",
                        description: "All pure vegetarian burgers from classic Aloo Tikki to Bhau Special Open Burger.",
                        href: "/burgers-in-rajkot/",
                        ctaLabel: "Explore burgers",
                    },
                    {
                        title: "Cheese Burst & 7-inch Pizza",
                        description: "All 7-inch pure veg pizzas baked fresh on Rolex Road, Kothariya.",
                        href: "/pizza-in-rajkot/",
                        ctaLabel: "Explore pizzas",
                    },
                    {
                        title: "Visit & Store Hours",
                        description: "Map pin, Axis Bank landmark, customer parking details, and daily opening hours.",
                        href: "/visit/",
                        ctaLabel: "Plan your visit",
                    },
                ]}
            />
        </>
    );
}
