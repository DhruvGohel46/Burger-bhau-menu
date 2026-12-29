// ─── Burger Bhau Store Configuration ─────────────────────────
// Edit this file to update all store details on the landing page.
// After editing, rebuild and redeploy the site.
//
// This is the single source of truth for store information.
// The older shopConfig.ts reads from here automatically.

import { SITE_URL } from "@/lib/siteConfig";

export const STORE = {
    // ─── Store Identity ─────────────────────────────────────
    name: "Burger Bhau Kothariya",
    shortName: "Burger Bhau",
    branch: "Kothariya",
    tagline: "Fresh burgers, pizza and more",
    phone: "919558941555",
    phoneDisplay: "+91 95589 41555",
    // Verified active WhatsApp Business number (confirmed by owner)
    whatsappNumber: "919558941555",
    websiteUrl: SITE_URL,
    menuLastUpdated: "December 6, 2026",
    // Single consistent currency symbol across customer UI (₹)
    priceRangeSymbol: "₹",
    // Verified social & ordering profiles (confirmed: Instagram @burgerbhau_kothariya and Swiggy only)
    socialLinks: {
        instagram: "https://www.instagram.com/burgerbhau_kothariya/",
        swiggy: "https://www.swiggy.com/menu/1303701",
    },

    // ─── Dietary & Jain Policy (confirmed by owner) ─────────
    dietary: {
        jainPublicNote:
            "Our kitchen does not offer separate Jain preparation (no separate onion/garlic/root-vegetable-free handling). The menu lists an item named \"Jain Chipotle Burger\"; please call +91 95589 41555 before ordering if you have dietary restrictions.",
    },

    // ─── Store Claims Config (confirmed by owner) ───────────
    claims: {
        prepTimes: {
            enabled: true,
            heroLabel: "5–10 mins",
            orderTrackingLabel: "~15-20 mins",
            showcase: {
                burger: "Fresh in 6–8 mins",
                "french fries": "Crisp in 5–7 mins",
                sandwich: "Grilled in 7–9 mins",
                pizza: "Baked in 10–12 mins",
                "garlic bread": "Toasted in 6–8 mins",
            } as Record<string, string>,
            board: {
                pizza: "12–15 mins baked fresh",
                "garlic bread": "8–10 mins toasted fresh",
                "french fries": "6–8 mins crisp on order",
                default: "8–12 mins prepared fresh",
            },
            modal: {
                pizza: "12 to 15 min",
                burger: "6 to 9 min",
                sandwich: "6 to 9 min",
                "french fries": "4 to 6 min",
                "garlic bread": "8 to 10 min",
            } as Record<string, string>,
        },
        deliveryMethods: {
            enabled: true,
            radiusKm: 3,
            radiusMeters: 3000,
            minOrderRs: 299,
            deliveryChargeRs: 30,
            rapidoEnabled: true,
            localDeliveryEnabled: true,
            confirmedSummary: "Delivery within 3 km of our Kothariya store (min ₹299, ₹30 charge)",
            faqOrderingSummary:
                "Self Pickup or visit at our Rolex Road store in Kothariya (open to everyone across Rajkot), store own-rider delivery within 3 km (minimum order ₹299, delivery charge ₹30), Rapido Parcel (book your own rider across Rajkot), or online ordering on Swiggy",
        },
        cheeseVariantLabels: {
            enabled: true,
            regularLabel: "Without cheese",
            cheeseLabel: "With cheese",
            faqShowWords: true,
        },
    },

    // ─── Gujarati Intro Section (approved by owner) ─────────
    gujaratiIntro: {
        enabled: true,
        heading: "રાજકોટમાં શુદ્ધ શાકાહારી બર્ગર, પિઝા અને ફાસ્ટ ફૂડ",
        paragraphOne:
            "બર્ગર ભાઉ કોઠારીયા રોલેક્સ રોડ, એક્સિસ બેંકની બાજુમાં ૧૦૦% શુદ્ધ શાકાહારી બર્ગર, ૭-ઇંચ પિઝા, સેન્ડવીચ અને ફ્રેન્ચ ફ્રાઈસ તાજા બનાવીને પીરસે છે.",
        paragraphTwo:
            "રાજકોટના કોઈપણ વિસ્તારમાંથી પિકઅપ અથવા મુલાકાત માટે આપનું સ્વાગત છે, અને અમારા કોઠારીયા સ્ટોરથી ૩ કિમીની અંદર ડિલિવરી ઉપલબ્ધ છે.",
    },

    // ─── Directions From Main Roads (owner-supplied landmarks & distances) ──
    directionsFromMainRoads: {
        enabled: true,
        items: [
            "About 200 m from Saibaba Circle",
            "About 300 m from Kothariya Gam",
            "About 1 km from Gondal Chowkdi",
            "About 1 km from Ramapir Mandir",
            "About 2 km from Hudko Chokdi",
        ],
    },

    // ─── About Narrative (SEO & Local Citation) ─────────────
    aboutHeading: "About Burger Bhau Kothariya",
    aboutStory:
        "Welcome to Burger Bhau Kothariya, Rajkot's neighborhood fast food destination for freshly made street-style burgers, pizzas, and snacks. Located on Rolex Road Beside Axis Bank at Surbhi Possible 3 in Kothariya with plenty of parking space outside, our kitchen is 100% pure vegetarian and prepares every dish fresh to order. Our kitchen does not offer separate Jain preparation; please call +91 95589 41555 before ordering if you have dietary restrictions. From signature Tandoori Tadka, Korean, and African Peri Peri burgers to Cheesy-7 Garlic Bread, loaded fries, and Indori Jumbo Sandwiches, we serve comforting street flavors across our vegetarian menu.\n\nWe are open all 7 days a week from 11:00 AM to 11:00 PM IST, extending late at night on festivals such as Navratri till 2:00 AM and Diwali till 1:00 AM, and staying open later whenever customers are present. Visit us in Kothariya or call +91 95589 41555.",

    // ─── Hero Section ───────────────────────────────────────
    // Path to hero image (relative to /public or Supabase Storage URL).
    heroImage: "/hero.webp",
    // Short headline (7 words max)
    heroHeadline: "Made fresh, right when you order",
    // One line of copy (12 words max)
    heroSubline: "Burgers, pizza, sandwiches and more in Kothariya, Rajkot",

    // ─── Address ────────────────────────────────────────────
    address: {
        street: "Beside Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya",
        city: "Rajkot",
        state: "Gujarat",
        postalCode: "360004",
        country: "IN",
        // Add a landmark to help visitors find you, e.g. "Near XYZ Circle"
        landmark: "Beside Axis Bank, Surbhi Possible 3",
    },

    // ─── Location ───────────────────────────────────────────
    // Verified store pin coordinates (confirmed by owner)
    coordinates: {
        lat: 22.23738989719949,
        lng: 70.8122524236477,
    },
    // Distance Card Add-on configuration (editable)
    distanceCard: {
        enabled: true,
        maxDistanceMeters: 2000, // 2 km
        walkingSpeedMetersPerMinute: 80, // 80 m/min (~4.8 km/h walking speed)
        accuracyThresholdMeters: 300, // fallback if GPS accuracy is worse than 300m
        linesFile: "@/app/data/distance-lines.json",
    },
    // Google Maps navigation link (opens turn-by-turn directions on tap)
    mapsDirectionsUrl:
        "https://www.google.com/maps/dir/?api=1&destination=22.23738989719949,70.8122524236477",
    // Google Maps embed URL centered on verified store coordinates (22.23738989719949, 70.8122524236477)
    mapsEmbedUrl:
        "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3692.8!2d70.8122524236477!3d22.23738989719949!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3959b530de7af957%3A0x13afca3988e94f96!2sBurger%20Bhau!5e1!3m2!1sen!2sin!4v1774524524083!5m2!1sen!2sin",

    // ─── Opening Hours ──────────────────────────────────────
    // 24-hour format. Set both open and close to "" for a closed day.
    hours: {
        monday:    { open: "11:00", close: "23:00" },
        tuesday:   { open: "11:00", close: "23:00" },
        wednesday: { open: "11:00", close: "23:00" },
        thursday:  { open: "11:00", close: "23:00" },
        friday:    { open: "11:00", close: "23:00" },
        saturday:  { open: "11:00", close: "23:00" },
        sunday:    { open: "11:00", close: "23:00" },
    } as Record<string, { open: string; close: string }>,

    // ─── Landing Page: "Most Loved" Items ───────────────────
    // Item IDs from menu.json. These show as large photo cards on the homepage.
    highlightedItems: [
        "burger-bhau-special",
        "burger-tandoori-tadka",
        "burger-korean",
        "fries-loaded",
        "pizza-cheesy-7",
        "sandwich-indori-jumbo",
        "garlic-veg-loaded",
        "burger-african-peri-peri",
    ],

    // ─── Reviews ────────────────────────────────────────────
    // Replace with your real Google rating and reviews.
    // Set googleRating to 0 to hide the reviews section entirely.
    googleRating: 0,
    googleReviewCount: 0,
    reviews: [] as { author: string; text: string; rating: number }[],

    // ─── Google Reviews Add-on Configuration ────────────────
    // Configures the weekly Google Business Profile sync and website review section.
    googleReviews: {
        // Master switch for the reviews section
        enabled: true,
        // Static reviews file loaded by browser after first paint
        reviewsDataUrl: "/data/reviews.json",
        // Verified Google Maps short link & Place link
        googleMapsShortUrl: "https://maps.app.goo.gl/NQHTQ1Uv6DyS1uhm6",
        googleMapsPlaceUrl: "https://www.google.com/maps/place/Burger+Bhau/@22.23738989719949,70.8122524236477,17z/data=!4m6!3m5!1s0x3959b530de7af957:0x13afca3988e94f96!8m2!3d22.23738989719949!4d70.8122524236477!16s%2Fg%2F11w7_0y76j",
        // Verified direct Google Business review link
        writeReviewUrl: "https://g.page/r/CZZP6Yg5yq8TEBM/review",
        // Selection filter: Minimum stars (4 or 5 stars only)
        minRating: 4,
        // Selection filter: Minimum comment character length (skips empty or one-word ratings)
        minCommentLength: 40,
        // Selection filter: Maximum age in months (0 = no limit, 24 = last 24 months)
        maxAgeMonths: 24,
        // Maximum reviews shown in the section
        maxDisplayReviews: 6,
        // Section typography & headings
        sectionHeading: "What our customers say",
        sectionSubtitle: "Real Google reviews from our Kothariya, Rajkot store",
        // Weekly server sync job schedule
        scheduleDescription: "Every Monday at 03:00 UTC (08:30 AM IST)",
        scheduleCron: "0 3 * * 1",
        // Set true to preview placeholder cards during local design testing
        showPlaceholdersInDev: false,
    },

    // ─── Google Analytics / Ads ─────────────────────────────
    // Paste your Google tag ID here to enable tracking.
    // Examples: "G-XXXXXXXXXX" (Analytics) or "AW-XXXXXXXXXX" (Ads).
    // Leave empty to keep all tracking off.
    googleTagId: "",

    // ─── Parking / Visit Notes ──────────────────────────────
    // A short note about parking or how to reach the store. Leave empty to hide.
    visitNote: "Plenty of customer parking space available right outside the store on Rolex Road.",
};

// ─── Store Status ───────────────────────────────────────────
// Returns whether the store is currently open and a human-readable status line.
// Runs client-side, computes against IST (Asia/Kolkata).

import type { SpecialHoursConfig } from "../../lib/types";

export interface StoreStatusResult {
    isOpen: boolean;
    statusText: string;
    isSpecialHours?: boolean;
    specialCloseTime?: string;
    specialLabel?: string;
    shiftOriginDate?: string;
}

export function formatTime12(hour: number, minute: number): string {
    const period = hour >= 12 ? "PM" : "AM";
    const h = hour % 12 || 12;
    return `${h}:${String(minute).padStart(2, "0")} ${period}`;
}

export function formatTimeStr(time24: string): string {
    if (!time24) return "";
    const [h, m] = time24.split(":").map(Number);
    return formatTime12(h, m);
}

// Helper to extract IST date parts
export function getIstParts(date: Date = new Date()) {
    const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: "Asia/Kolkata",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        weekday: "long",
        hour: "numeric",
        minute: "numeric",
        hourCycle: "h23",
    });
    const parts = formatter.formatToParts(date);
    const year = parts.find((p) => p.type === "year")?.value || "";
    const month = parts.find((p) => p.type === "month")?.value || "";
    const day = parts.find((p) => p.type === "day")?.value || "";
    const dateStr = `${year}-${month}-${day}`;
    const weekday = (parts.find((p) => p.type === "weekday")?.value || "").toLowerCase();
    const rawHour = parseInt(parts.find((p) => p.type === "hour")?.value || "0", 10);
    const hour = rawHour === 24 ? 0 : rawHour;
    const minute = parseInt(parts.find((p) => p.type === "minute")?.value || "0", 10);
    return { year, month, day, dateStr, weekday, hour, minute, currentMin: hour * 60 + minute };
}

export function getTodayIstDateStr(ref: Date = new Date()): string {
    return getIstParts(ref).dateStr;
}

export function getYesterdayIstDateStr(ref: Date = new Date()): string {
    const yDate = new Date(ref.getTime() - 24 * 60 * 60 * 1000);
    return getIstParts(yDate).dateStr;
}

export function getTomorrowIstDateStr(ref: Date = new Date()): string {
    const tDate = new Date(ref.getTime() + 24 * 60 * 60 * 1000);
    return getIstParts(tDate).dateStr;
}

export function getActiveSpecialHours(
    dateStr: string,
    configs?: SpecialHoursConfig | SpecialHoursConfig[] | null
): SpecialHoursConfig | null {
    if (!configs) return null;
    const list = Array.isArray(configs) ? configs : [configs];
    const found = list.find((item) => item && item.date === dateStr && item.enabled !== false);
    return found || null;
}

export function getStoreStatus(
    customSpecialHours?: SpecialHoursConfig | SpecialHoursConfig[] | null,
    referenceDate?: Date
): StoreStatusResult {
    try {
        const now = referenceDate || new Date();

        // If customSpecialHours wasn't passed directly, check localStorage on client
        let specialConfigs = customSpecialHours;
        if (specialConfigs === undefined && typeof window !== "undefined") {
            try {
                const stored = localStorage.getItem("bb_admin_special_hours");
                if (stored) {
                    specialConfigs = JSON.parse(stored);
                }
            } catch {
                // Ignore localStorage read errors
            }
        }

        const today = getIstParts(now);
        const yesterday = getIstParts(new Date(now.getTime() - 24 * 60 * 60 * 1000));

        // ─── PHASE 1: Check if yesterday's shift crossed midnight into early morning today ───
        const yesterdaySpecial = getActiveSpecialHours(yesterday.dateStr, specialConfigs);
        const yOpenStr = yesterdaySpecial?.open_time || STORE.hours[yesterday.weekday]?.open || "11:00";
        const yCloseStr = yesterdaySpecial ? yesterdaySpecial.close_time : (STORE.hours[yesterday.weekday]?.close || "23:00");

        const [yOpenH, yOpenM] = yOpenStr.split(":").map(Number);
        const [yCloseH, yCloseM] = yCloseStr.split(":").map(Number);
        const yOpenMin = yOpenH * 60 + yOpenM;
        const yCloseMin = yCloseH * 60 + yCloseM;

        // A shift crosses midnight when close_time < open_time (e.g. 02:00 = 120 < 11:00 = 660)
        const yCrossesMidnight = yCloseMin < yOpenMin;
        if (yCrossesMidnight) {
            // Yesterday's shift continues past midnight into today until yCloseMin
            if (today.currentMin < yCloseMin) {
                return {
                    isOpen: true,
                    statusText: yesterdaySpecial
                        ? `Open now, specially open until ${formatTime12(yCloseH, yCloseM)}`
                        : `Open now, closes at ${formatTime12(yCloseH, yCloseM)}`,
                    isSpecialHours: Boolean(yesterdaySpecial),
                    specialCloseTime: yCloseStr,
                    specialLabel: yesterdaySpecial?.label || "Special Late Night",
                    shiftOriginDate: yesterday.dateStr,
                };
            }
        }

        // ─── PHASE 2: Evaluate Today's Shift ───
        const todaySpecial = getActiveSpecialHours(today.dateStr, specialConfigs);
        const todayHours = STORE.hours[today.weekday];
        const tOpenStr = todaySpecial?.open_time || todayHours?.open || "11:00";
        const tCloseStr = todaySpecial ? todaySpecial.close_time : (todayHours?.close || "23:00");

        if (!tOpenStr || !tCloseStr) {
            return { isOpen: false, statusText: "Closed today" };
        }

        const [tOpenH, tOpenM] = tOpenStr.split(":").map(Number);
        const [tCloseH, tCloseM] = tCloseStr.split(":").map(Number);
        const tOpenMin = tOpenH * 60 + tOpenM;
        const tCloseMin = tCloseH * 60 + tCloseM;

        const tCrossesMidnight = tCloseMin < tOpenMin;

        if (tCrossesMidnight) {
            // Case A: Today's shift crosses midnight into tomorrow morning
            if (today.currentMin >= tOpenMin) {
                // It is currently between open time and 23:59 tonight
                return {
                    isOpen: true,
                    statusText: todaySpecial
                        ? `Open now, specially open today until ${formatTime12(tCloseH, tCloseM)}`
                        : `Open now, closes at ${formatTime12(tCloseH, tCloseM)}`,
                    isSpecialHours: Boolean(todaySpecial),
                    specialCloseTime: tCloseStr,
                    specialLabel: todaySpecial?.label || "Special Late Night",
                    shiftOriginDate: today.dateStr,
                };
            } else {
                // Before today's opening time (and yesterday's late shift is already over)
                return {
                    isOpen: false,
                    statusText: todaySpecial
                        ? `Closed, opens today at ${formatTime12(tOpenH, tOpenM)} (specially open until ${formatTime12(tCloseH, tCloseM)})`
                        : `Closed, opens today at ${formatTime12(tOpenH, tOpenM)}`,
                    isSpecialHours: Boolean(todaySpecial),
                    specialCloseTime: tCloseStr,
                    specialLabel: todaySpecial?.label,
                    shiftOriginDate: today.dateStr,
                };
            }
        } else {
            // Case B: Standard same-day shift (e.g. 11:00 to 23:00 or 23:30)
            if (today.currentMin >= tOpenMin && today.currentMin < tCloseMin) {
                return {
                    isOpen: true,
                    statusText: todaySpecial
                        ? `Open now, specially open today until ${formatTime12(tCloseH, tCloseM)}`
                        : `Open now, closes at ${formatTime12(tCloseH, tCloseM)}`,
                    isSpecialHours: Boolean(todaySpecial),
                    specialCloseTime: tCloseStr,
                    specialLabel: todaySpecial?.label,
                    shiftOriginDate: today.dateStr,
                };
            } else if (today.currentMin < tOpenMin) {
                return {
                    isOpen: false,
                    statusText: todaySpecial
                        ? `Closed, opens today at ${formatTime12(tOpenH, tOpenM)} (specially open until ${formatTime12(tCloseH, tCloseM)})`
                        : `Closed, opens today at ${formatTime12(tOpenH, tOpenM)}`,
                    isSpecialHours: Boolean(todaySpecial),
                    specialCloseTime: tCloseStr,
                    shiftOriginDate: today.dateStr,
                };
            } else {
                // After closing — check next open day
                const days = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
                const todayIndex = days.indexOf(today.weekday);
                for (let i = 1; i <= 7; i++) {
                    const nextDayIndex = (todayIndex + i) % 7;
                    const nextDay = days[nextDayIndex];
                    const nextDate = new Date(now.getTime() + i * 24 * 60 * 60 * 1000);
                    const nextDateStr = getIstParts(nextDate).dateStr;
                    const nextSpecial = getActiveSpecialHours(nextDateStr, specialConfigs);
                    const nextHours = STORE.hours[nextDay];
                    const nOpenStr = nextSpecial?.open_time || nextHours?.open;
                    if (nOpenStr) {
                        const [nh, nm] = nOpenStr.split(":").map(Number);
                        const label = i === 1 ? "tomorrow" : nextDay.charAt(0).toUpperCase() + nextDay.slice(1);
                        return {
                            isOpen: false,
                            statusText: `Closed, opens ${label} at ${formatTime12(nh, nm)}`,
                        };
                    }
                }
                return { isOpen: false, statusText: "Closed" };
            }
        }
    } catch {
        return { isOpen: false, statusText: "" };
    }
}
