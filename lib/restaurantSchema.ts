import { STORE } from "@/app/data/storeConfig";
import { buildFaqItems } from "@/app/data/faqData";
import { categories as defaultCategories, menuItems as defaultItems, MenuCategory, MenuItem } from "@/app/data/menu";
import { SITE_URL } from "@/lib/siteConfig";

const SITE_ORIGIN = SITE_URL;

function buildBaseLocalBusinessFields() {
    const phoneDigits = (STORE.phone || "919558941555").replace(/[^0-9]/g, "");
    const socialUrls = Object.values(STORE.socialLinks || {}).filter(
        (u): u is string => typeof u === "string" && u.startsWith("http")
    );
    const sameAs = Array.from(
        new Set(
            [
                STORE.googleReviews?.googleMapsShortUrl,
                STORE.googleReviews?.googleMapsPlaceUrl,
                ...socialUrls,
            ].filter(
                (u): u is string => Boolean(u && u.startsWith("http"))
            )
        )
    );

    const shopName = STORE.name || "Burger Bhau Kothariya";

    return {
        shopName,
        phoneDigits,
        sameAs,
        base: {
            "@context": "https://schema.org",
            "@type": ["Restaurant", "FastFoodRestaurant"],
            "@id": `${SITE_ORIGIN}/#restaurant`,
            name: shopName,
            alternateName: ["Burger Bhau", "Burger Bhau Kothariya", "Burger Bhau Rajkot"],
            description:
                "100% pure vegetarian fast food counter in Kothariya, Rajkot serving freshly prepared burgers, 7-inch pizzas, loaded fries, grilled sandwiches, and garlic bread.",
            url: `${SITE_ORIGIN}/`,
            logo: `${SITE_ORIGIN}/logo-square.png`,
            image: [
                `${SITE_ORIGIN}/hero.webp`,
                `${SITE_ORIGIN}/hero.jpg`,
                `${SITE_ORIGIN}/og-image.jpg`,
                `${SITE_ORIGIN}/logo-square.png`,
            ],
            hasMap: STORE.googleReviews?.googleMapsShortUrl || STORE.googleReviews?.googleMapsPlaceUrl || STORE.mapsDirectionsUrl,
            sameAs: sameAs.length > 0 ? sameAs : undefined,
            telephone: `+${phoneDigits}`,
            priceRange: STORE.priceRangeSymbol || "₹",
            currenciesAccepted: "INR",
            servesCuisine: ["Fast Food", "Burgers", "Pizza", "Sandwiches", "Indian Street Food"],
            suitableForDiet: "https://schema.org/VegetarianDiet",
            address: {
                "@type": "PostalAddress",
                streetAddress: "Beside Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya",
                addressLocality: "Rajkot",
                addressRegion: "Gujarat",
                postalCode: "360004",
                addressCountry: "IN",
            },
            geo: {
                "@type": "GeoCoordinates",
                latitude: STORE.coordinates?.lat || 22.23738989719949,
                longitude: STORE.coordinates?.lng || 70.8122524236477,
            },
            areaServed: {
                "@type": "GeoCircle",
                geoMidpoint: {
                    "@type": "GeoCoordinates",
                    latitude: STORE.coordinates?.lat || 22.23738989719949,
                    longitude: STORE.coordinates?.lng || 70.8122524236477,
                },
                geoRadius: 3000,
            },
            openingHoursSpecification: [
                {
                    "@type": "OpeningHoursSpecification",
                    dayOfWeek: [
                        "Monday",
                        "Tuesday",
                        "Wednesday",
                        "Thursday",
                        "Friday",
                        "Saturday",
                        "Sunday",
                    ],
                    opens: STORE.hours?.monday?.open || "11:00",
                    closes: STORE.hours?.monday?.close || "23:00",
                },
            ],
        },
    };
}

function getRealSchemaImage(image?: string): string | undefined {
    if (!image) return undefined;
    const trimmed = image.trim();
    if (
        trimmed === "" ||
        trimmed.startsWith("/logo-") ||
        trimmed === "/BURGER-BHAU-logo.webp" ||
        trimmed.startsWith("/productimage/")
    ) {
        return undefined;
    }
    return trimmed.startsWith("http") ? trimmed : `${SITE_ORIGIN}${trimmed}`;
}

/**
 * Restaurant JSON-LD for AI search engines, Google Knowledge Graph, and LLM crawlers.
 * Embeds full menu and sections with INR currency offers derived directly from live/fallback menu data.
 * Strictly omits aggregateRating if no real verified ratings exist.
 */
export function buildRestaurantJsonLd(categories?: MenuCategory[], items?: MenuItem[]) {
    const { phoneDigits, base } = buildBaseLocalBusinessFields();
    const resolvedCategories = categories && categories.length > 0 ? categories : defaultCategories;
    const resolvedItems = items && items.length > 0 ? items : defaultItems;

    return {
        ...base,
        hasMenu: {
            "@type": "Menu",
            "@id": `${SITE_ORIGIN}/menu/#menu`,
            name: `${base.name} Official Menu`,
            url: `${SITE_ORIGIN}/menu/`,
            inLanguage: "en-IN",
            hasMenuSection: resolvedCategories.map((cat) => {
                const sectionItems = resolvedItems.filter(
                    (item) => item.category?.toLowerCase() === cat.name?.toLowerCase()
                );
                return {
                    "@type": "MenuSection",
                    name: cat.name,
                    hasMenuItem: sectionItems.map((item) => {
                        const minPrice =
                            item.variants && item.variants.length > 0
                                ? Math.min(...item.variants.map((v) => v.price))
                                : item.price ?? 0;
                        const schemaImg = getRealSchemaImage(item.image);
                        return {
                            "@type": "MenuItem",
                            name: item.name,
                            description: item.description || `${item.name} at ${base.name}`,
                            ...(schemaImg ? { image: schemaImg } : {}),
                            suitableForDiet: "https://schema.org/VegetarianDiet",
                            offers: {
                                "@type": "Offer",
                                price: String(minPrice),
                                priceCurrency: "INR",
                            },
                        };
                    }),
                };
            }),
        },
        potentialAction: [
            ...(STORE.socialLinks?.swiggy
                ? [
                      {
                          "@type": "OrderAction",
                          target: {
                              "@type": "EntryPoint",
                              urlTemplate: STORE.socialLinks.swiggy,
                              inLanguage: "en-IN",
                              actionPlatform: [
                                  "http://schema.org/DesktopWebPlatform",
                                  "http://schema.org/MobileWebPlatform",
                              ],
                          },
                      },
                  ]
                : []),
            {
                "@type": "OrderAction",
                target: {
                    "@type": "EntryPoint",
                    urlTemplate: `tel:+${phoneDigits}`,
                    actionPlatform: [
                        "http://schema.org/DesktopWebPlatform",
                        "http://schema.org/MobileWebPlatform",
                    ],
                },
                deliveryMethod: "http://purl.org/goodrelations/v1#DeliveryModePickUp",
            },
            {
                "@type": "ViewAction",
                target:
                    STORE.mapsDirectionsUrl ||
                    `https://www.google.com/maps/dir/?api=1&destination=${STORE.coordinates.lat},${STORE.coordinates.lng}`,
                name: "Get Directions on Google Maps",
            },
        ],
    };
}

/**
 * Compact FastFoodRestaurant JSON-LD linking to /menu/ for secondary public pages (/menu/, /gallery/, /visit/).
 */
export function buildCompactLocalBusinessJsonLd() {
    const { base } = buildBaseLocalBusinessFields();
    return {
        ...base,
        hasMenu: `${SITE_ORIGIN}/menu/`,
    };
}

/**
 * WebSite Schema JSON-LD for homepage.
 */
export function buildWebSiteJsonLd() {
    return {
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": `${SITE_ORIGIN}/#website`,
        name: STORE.name || "Burger Bhau Kothariya",
        url: `${SITE_ORIGIN}/`,
    };
}

/**
 * FAQ Schema JSON-LD derived directly from live/fallback menu items so schema answers match visible HTML text verbatim.
 */
export function buildFaqJsonLd(items?: MenuItem[]) {
    const resolvedItems = items && items.length > 0 ? items : defaultItems;
    const faqItems = buildFaqItems(resolvedItems);
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${SITE_ORIGIN}/#faq`,
        mainEntity: faqItems.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
            },
        })),
    };
}

/**
 * Category-page FAQPage JSON-LD matching visible FAQ items verbatim.
 */
export function buildCategoryFaqJsonLd(
    pagePath: string,
    faqs: { question: string; answer: string }[]
) {
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "@id": `${SITE_ORIGIN}${pagePath}#faq`,
        mainEntity: faqs.map((item) => ({
            "@type": "Question",
            name: item.question,
            acceptedAnswer: {
                "@type": "Answer",
                text: item.answer,
            },
        })),
    };
}

/**
 * BreadcrumbList JSON-LD for landing pages.
 */
export function buildBreadcrumbJsonLd(
    crumbs: { name: string; path: string }[]
) {
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, idx) => ({
            "@type": "ListItem",
            position: idx + 1,
            name: crumb.name,
            item: `${SITE_ORIGIN}${crumb.path}`,
        })),
    };
}

/**
 * Menu Schema JSON-LD for /menu/ page.
 */
export function buildMenuJsonLd(categories: MenuCategory[], items: MenuItem[]) {
    return {
        "@context": "https://schema.org",
        "@type": "Menu",
        "@id": `${SITE_ORIGIN}/menu/#menu`,
        name: `${STORE.name || "Burger Bhau Kothariya"} Official Menu`,
        url: `${SITE_ORIGIN}/menu/`,
        inLanguage: "en-IN",
        hasMenuSection: categories.map((cat) => {
            const sectionItems = items.filter(
                (item) => item.category?.toLowerCase() === cat.name?.toLowerCase()
            );

            return {
                "@type": "MenuSection",
                name: cat.name,
                hasMenuItem: sectionItems.map((item) => {
                    const minPrice =
                        item.variants && item.variants.length > 0
                            ? Math.min(...item.variants.map((v) => v.price))
                            : item.price ?? 0;
                    const schemaImg = getRealSchemaImage(item.image);

                    return {
                        "@type": "MenuItem",
                        name: item.name,
                        description: item.description || `${item.name} at ${STORE.name || "Burger Bhau Kothariya"}`,
                        ...(schemaImg ? { image: schemaImg } : {}),
                        suitableForDiet: "https://schema.org/VegetarianDiet",
                        offers: {
                            "@type": "Offer",
                            price: String(minPrice),
                            priceCurrency: "INR",
                        },
                    };
                }),
            };
        }),
    };
}
