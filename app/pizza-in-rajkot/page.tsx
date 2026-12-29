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

const PAGE_PATH = "/pizza-in-rajkot/";
const PAGE_URL = `${SITE_URL}${PAGE_PATH}`;

function getMinMax(items: MenuItem[]): { min: number; max: number } {
    const prices = items
        .flatMap((it) =>
            it.variants && it.variants.length > 0
                ? it.variants.map((v) => Number(v.price))
                : [Number(it.price ?? 0)]
        )
        .filter((p) => Number.isFinite(p) && p > 0);
    if (prices.length === 0) return { min: 60, max: 160 };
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
    const pizzas = items.filter((i) => i.category?.trim().toLowerCase() === "pizza");
    const { min } = getMinMax(pizzas);
    const title = "Cheese Burst & 7-inch Pizza in Rajkot | Burger Bhau Kothariya";
    const description = `Freshly baked 7-inch pure veg & Cheese Burst pizzas in Rajkot from ₹${min} at Burger Bhau, Rolex Road, Kothariya. Pickup city-wide, Swiggy & 3 km delivery.`;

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

export default async function PizzaInRajkotPage() {
    const allItems = await getDynamicMenuItems();
    const pizzas = allItems.filter((i) => i.category?.trim().toLowerCase() === "pizza");
    const { min, max } = getMinMax(pizzas);
    const cheeseBurstPrice = getItemPriceText(pizzas, "pizza-cheese-burst");
    const cheesy7Price = getItemPriceText(pizzas, "pizza-cheesy-7");
    const vegPizzaPrice = getItemPriceText(pizzas, "pizza-veg");

    const introParagraphs = [
        `When you want a hot, freshly baked 7-inch pizza in Rajkot that stays crisp at the edge and generous with cheese across the center, Burger Bhau Kothariya keeps the oven running daily from 11:00 AM to 11:00 PM IST. Every pie on our Rolex Road counter is 100% pure vegetarian and eggless, sized so one guest can finish a whole pie alongside fries or two friends can split a couple of contrasting flavors.`,
        `Our live pizza menu features ${pizzas.length} 7-inch options spanning ₹${min} to ₹${max}. Simple everyday orders start with the Veg Pizza (${vegPizzaPrice || "₹60"}), Margherita, and Double Cheese Veg, moving into richer blends like Cheese Corn, Italian Pizza, and 4 Cheese. Cheese lovers gravitate toward Cheesy-7 Pizza (${cheesy7Price || "₹160"}) and the molten Cheese Burst Pizza (${cheeseBurstPrice || "₹160"}), which seals warm liquid cheese inside the crust beneath a blistered top layer.`,
        `If you prefer heartier Indian toppings on a crisp base, look at our paneer trio: Tandoori Paneer Pizza, Makhni Paneer Pizza, and Peri Peri Paneer Pizza. Every pizza is made after you place the order so it reaches your hands straight from the oven — whether you stop by Beside Axis Bank, Surbhi Possible 3 on Rolex Road (with plenty of customer parking outside) for pickup from anywhere in Rajkot, or order delivery within 3 km of our Kothariya store through Swiggy or WhatsApp.`,
    ];

    const faqs: LandingFaqItem[] = [
        {
            question: "What size are the pizzas at Burger Bhau Kothariya?",
            answer: `Every pizza on our menu is baked fresh as a 7-inch personal-to-sharing pie. With ${pizzas.length} vegetarian styles available, prices currently run from ₹${min} to ₹${max}.`,
        },
        {
            question: "How much is the Cheese Burst Pizza (7 inch)?",
            answer: `The Cheese Burst Pizza (7 inch) is currently ${cheeseBurstPrice || "₹160"} on our live menu, baked with molten cheese inside the crust and topped with extra cheese.`,
        },
        {
            question: "Are the pizzas 100% vegetarian and eggless?",
            answer: `Yes. Our entire kitchen at Burger Bhau Kothariya is 100% pure vegetarian with zero meat, poultry, or eggs used in any pizza base, sauce, or topping.`,
        },
        {
            question: "Can I order pizza for delivery outside Kothariya?",
            answer: `Our own riders deliver within 3 km of our Kothariya store (minimum order ₹299, ₹30 delivery charge), alongside Swiggy nearby. Guests anywhere else in Rajkot can pick up fresh pies on Rolex Road or arrange a Rapido Parcel rider once ready.`,
        },
    ];

    const localBusinessJsonLd = buildCompactLocalBusinessJsonLd();
    const faqJsonLd = buildCategoryFaqJsonLd(PAGE_PATH, faqs);
    const breadcrumbJsonLd = buildBreadcrumbJsonLd([
        { name: "Home", path: "/" },
        { name: "Cheese Burst & 7-inch Pizza in Rajkot", path: PAGE_PATH },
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
                breadcrumbLabel="Pizza in Rajkot"
                eyebrow={`7-inch Oven Menu · ${pizzas.length} Pure Veg Pizzas`}
                h1="Cheese Burst & 7-inch Pizza in Rajkot"
                introParagraphs={introParagraphs}
                primaryCtaLabel="View pizzas on full menu"
                primaryCtaHref="/menu/#section-pizza"
                groups={[
                    {
                        id: "pizzas-list",
                        heading: `All ${pizzas.length} 7-inch Pure Veg Pizzas`,
                        summary: `From classic Veg and Margherita at ₹${min} up to Cheese Burst, Cheesy-7, and spiced paneer pies at ₹${max}.`,
                        items: pizzas,
                    },
                ]}
                faqs={faqs}
                exploreLinks={[
                    {
                        title: "Pure Veg Burgers in Rajkot",
                        description: "Toasted buns, crispy veg patties, Tandoori Tadka, Korean, and Bhau Special Open Burger.",
                        href: "/burgers-in-rajkot/",
                        ctaLabel: "Explore burgers",
                    },
                    {
                        title: "Pure Veg Fast Food in Rajkot",
                        description: "Garlic bread, grilled sandwiches, and loaded fries to pair with your 7-inch pizza.",
                        href: "/pure-veg-fast-food-rajkot/",
                        ctaLabel: "Explore fast food",
                    },
                    {
                        title: "Visit & Store Hours",
                        description: "Directions to Beside Axis Bank, Rolex Road, Kothariya, Rajkot and parking details.",
                        href: "/visit/",
                        ctaLabel: "Plan your visit",
                    },
                ]}
            />
        </>
    );
}
