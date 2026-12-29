import { STORE } from "@/app/data/storeConfig";
import { menuItems as defaultMenuItems, type MenuItem } from "@/app/data/menu";

export interface FaqEntry {
    id: string;
    question: string;
    answer: string;
    menuLinkLabel?: string;
}

function getAllPrices(item: MenuItem): number[] {
    if (item.variants && item.variants.length > 0) {
        return item.variants.map((v) => Number(v.price)).filter((p) => Number.isFinite(p) && p > 0);
    }
    const p = Number(item.price);
    return Number.isFinite(p) && p > 0 ? [p] : [];
}

function formatFaqPrice(item: MenuItem, useCheeseWords = false): string {
    const prices = Array.from(new Set(getAllPrices(item))).sort((a, b) => a - b);
    if (prices.length === 0) return "";
    if (prices.length === 1) return `₹${prices[0]}`;

    const cfg = STORE.claims.cheeseVariantLabels;
    const isCheesePair =
        useCheeseWords &&
        cfg.enabled &&
        cfg.faqShowWords &&
        item.variants &&
        item.variants.length === 2 &&
        item.variants.some((v) => /without\s*cheese/i.test(v.label)) &&
        item.variants.some((v) => /with\s*cheese/i.test(v.label));

    if (isCheesePair && item.variants) {
        const reg = item.variants.find((v) => /without\s*cheese/i.test(v.label));
        const ch = item.variants.find((v) => /with\s*cheese/i.test(v.label));
        if (reg && ch) {
            return `₹${reg.price} ${cfg.regularLabel.toLowerCase()}, ₹${ch.price} ${cfg.cheeseLabel.toLowerCase()}`;
        }
    }

    return `₹${prices[0]}/₹${prices[prices.length - 1]}`;
}

function formatDishMention(items: MenuItem[], id: string, useCheeseWords = false): string | null {
    const found = items.find((i) => i.id === id);
    if (!found) return null;
    const cleanName = found.name.replace(/\s+/g, " ").trim();
    const price = formatFaqPrice(found, useCheeseWords);
    return price ? `${cleanName} (${price})` : cleanName;
}

/**
 * Generates FAQ entries directly from menu data and STORE config so every price,
 * dish name, item count, Jain policy, and delivery option stays consistent with /menu/
 * and FAQPage JSON-LD.
 */
export function buildFaqItems(items: MenuItem[]): FaqEntry[] {
    const sourceItems = items && items.length > 0 ? items : defaultMenuItems;

    // Derive lowest overall, lowest burger, and highest overall directly from menu data
    const pricedItems = sourceItems
        .map((item) => {
            const prices = getAllPrices(item);
            if (prices.length === 0) return null;
            return {
                item,
                min: Math.min(...prices),
                max: Math.max(...prices),
            };
        })
        .filter((x): x is { item: MenuItem; min: number; max: number } => Boolean(x));

    const lowestEntry = pricedItems.reduce(
        (best, cur) => (cur.min < best.min ? cur : best),
        pricedItems[0]
    );
    const highestEntry = pricedItems.reduce(
        (best, cur) => (cur.max > best.max ? cur : best),
        pricedItems[0]
    );
    const burgerEntries = pricedItems.filter((e) => e.item.category?.trim().toLowerCase() === "burger");
    const lowestBurger = burgerEntries.length
        ? burgerEntries.reduce((best, cur) => (cur.min < best.min ? cur : best), burgerEntries[0])
        : null;

    const popularMentions = [
        formatDishMention(sourceItems, "burger-bhau-special", false),
        formatDishMention(sourceItems, "burger-tandoori-tadka", true),
        formatDishMention(sourceItems, "burger-korean", false),
        formatDishMention(sourceItems, "burger-african-peri-peri", false),
        formatDishMention(sourceItems, "fries-loaded", false),
        formatDishMention(sourceItems, "pizza-cheese-burst", false),
        formatDishMention(sourceItems, "sandwich-indori-jumbo", false),
        formatDishMention(sourceItems, "garlic-cheesy-7", false),
    ].filter((x): x is string => Boolean(x));

    const deliveryConfig = STORE.claims.deliveryMethods;
    const orderingText = deliveryConfig.enabled
        ? `Customers anywhere in Rajkot can order for ${deliveryConfig.faqOrderingSummary}, call ${STORE.phoneDisplay}, or message our WhatsApp order line at ${STORE.phoneDisplay}. Website checkout uses UPI QR payment verified with your transaction ID (UTR). All prices use ₹.`
        : `Customers anywhere in Rajkot can order for pickup or visit at our Rolex Road store in Kothariya, order online on Swiggy, call ${STORE.phoneDisplay}, or message our WhatsApp order line at ${STORE.phoneDisplay}. All prices use ₹.`;

    const priceRangeSentence = lowestEntry && highestEntry
        ? `Across all ${sourceItems.length} menu items, prices start from ₹${lowestEntry.min} for ${lowestEntry.item.name.trim()}${
              lowestBurger ? ` and ₹${lowestBurger.min} for classic veg burgers` : ""
          }, up to ₹${highestEntry.max} for ${highestEntry.item.name.trim()}.`
        : `All ${sourceItems.length} menu items are listed with live ₹ pricing.`;

    return [
        {
            id: "pure-veg",
            question: "Is Burger Bhau Kothariya 100% pure vegetarian?",
            answer: `Yes, Burger Bhau Kothariya operates a 100% pure vegetarian kitchen with zero meat, poultry, or eggs across every burger, 7-inch pizza, loaded fries portion, sandwich, and garlic bread. ${STORE.dietary.jainPublicNote}`,
        },
        {
            id: "location",
            question: "Where is Burger Bhau Kothariya located in Rajkot?",
            answer: `Burger Bhau Kothariya is located ${STORE.address.street}, ${STORE.address.city}, ${STORE.address.state} ${STORE.address.postalCode}, with plenty of parking space available outside for visitors. Use the Get Directions link on our website to open turn-by-turn navigation directly to our store pin on Google Maps.`,
        },
        {
            id: "hours",
            question: "What are your daily opening hours?",
            answer: "Burger Bhau Kothariya is open all 7 days a week from 11:00 AM to 11:00 PM IST. On festivals and special days the store stays open late at night, including until 2:00 AM during Navratri and 1:00 AM during Diwali, extending later depending on customer presence.",
        },
        {
            id: "sundays-holidays",
            question: "Is Burger Bhau Kothariya open on Sundays and holidays?",
            answer: "Yes, our Kothariya store is open every Sunday and on major festivals all 7 days a week. Regular daily hours are 11:00 AM to 11:00 PM IST, while special festival schedules stay open till 2:00 AM on Navratri nights, 1:00 AM on Diwali nights, and later when customers are present.",
        },
        {
            id: "menu-prices",
            question: "Is there a menu with prices?",
            answer: `Yes, our complete menu with item descriptions and live pricing is published online at ${STORE.websiteUrl}/menu/. ${priceRangeSentence}`,
            menuLinkLabel: "View full menu and prices",
        },
        {
            id: "popular-items",
            question: "What are the most recommended dishes at Burger Bhau Kothariya?",
            answer: `Customer favorites include ${popularMentions.slice(0, -1).join(", ")}, and ${popularMentions[popularMentions.length - 1]}.`,
        },
        {
            id: "ordering",
            question: "How can I order from Burger Bhau Kothariya?",
            answer: orderingText,
        },
    ];
}

export const FAQ_ITEMS: FaqEntry[] = buildFaqItems(defaultMenuItems);
