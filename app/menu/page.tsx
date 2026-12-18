import type { Metadata } from "next";
import { SITE_URL } from "@/lib/siteConfig";
import { getDynamicCategories, getDynamicMenuItems } from "@/app/data/menu";
import MenuPageClient from "@/app/components/MenuPageClient";
import { buildCompactLocalBusinessJsonLd, buildMenuJsonLd } from "@/lib/restaurantSchema";

export const metadata: Metadata = {
    title: {
        absolute: "Menu & Prices | Burger Bhau Kothariya, Rajkot",
    },
    description:
        "Full pure veg menu and live prices at Burger Bhau Kothariya, Rajkot. Burgers, 7-inch pizzas, loaded fries, grilled sandwiches & garlic bread. Call or order online.",
    alternates: {
        canonical: `${SITE_URL}/menu/`,
    },
    openGraph: {
        title: "Menu & Prices | Burger Bhau Kothariya, Rajkot",
        description:
            "Full pure veg menu and prices at Burger Bhau Kothariya, Rajkot. Burgers, 7-inch pizzas, loaded fries, grilled sandwiches & garlic bread.",
        url: `${SITE_URL}/menu/`,
        type: "website",
        locale: "en_IN",
        images: [
            {
                url: "/hero.webp",
                width: 900,
                height: 1040,
                alt: "Burger Bhau Kothariya storefront in Rajkot",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Menu & Prices | Burger Bhau Kothariya, Rajkot",
        description:
            "Full pure veg menu and prices at Burger Bhau Kothariya, Rajkot. Burgers, 7-inch pizzas, loaded fries, grilled sandwiches & garlic bread.",
        images: ["/hero.webp"],
    },
};

export default async function MenuPage() {
    const categories = await getDynamicCategories();
    const items = await getDynamicMenuItems();
    const restaurantJsonLd = buildCompactLocalBusinessJsonLd();
    const menuJsonLd = buildMenuJsonLd(categories, items);

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(menuJsonLd) }}
            />
            <MenuPageClient initialCategories={categories} initialItems={items} />
        </>
    );
}
