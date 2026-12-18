import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

// Provide in-memory localStorage mock before importing browser-persisted stores
const memoryStorage = new Map();
globalThis.localStorage = {
    getItem(key) {
        return memoryStorage.has(key) ? memoryStorage.get(key) : null;
    },
    setItem(key, value) {
        memoryStorage.set(String(key), String(value));
    },
    removeItem(key) {
        memoryStorage.delete(String(key));
    },
    clear() {
        memoryStorage.clear();
    },
    key(index) {
        return Array.from(memoryStorage.keys())[index] ?? null;
    },
    get length() {
        return memoryStorage.size;
    },
};

const unitDir = process.env.BB_UNIT_DIR;
const repoRoot = process.env.BB_REPO_ROOT || path.resolve(import.meta.dirname, "../..");

if (!unitDir) {
    throw new Error("BB_UNIT_DIR is not set. Run unit tests via: node tests/unit/run-unit.mjs");
}

const require = createRequire(import.meta.url);
const cartStoreMod = require(path.join(unitDir, "app/store/cartStore.js"));
const shopConfigMod = require(path.join(unitDir, "app/data/shopConfig.js"));
const storeConfigMod = require(path.join(unitDir, "app/data/storeConfig.js"));
const distanceMod = require(path.join(unitDir, "lib/useStoreDistance.js"));

const {
    buildCartLineId,
    useCartStore,
    selectCartCount,
    selectCartTotal,
} = cartStoreMod;

const {
    SHOP_PHONE,
    SHOP_LAT,
    SHOP_LNG,
    getHaversineDistance,
    buildWhatsAppMessage,
    buildWhatsAppUrl,
    buildCallUrl,
} = shopConfigMod;

const {
    STORE,
    getStoreStatus,
} = storeConfigMod;

const galleryDataMod = require(path.join(unitDir, "app/data/galleryData.js"));

const {
    fallbackGalleryImages,
} = galleryDataMod;

const menuMod = require(path.join(unitDir, "app/data/menu.js"));

const {
    resolveMenuImage,
    menuItems,
} = menuMod;

const {
    calculateHaversineDistance,
    formatDistanceString,
    formatWalkTimeString,
} = distanceMod;

function hasDisallowedEmoji(text) {
    for (const ch of text) {
        if (/\p{Extended_Pictographic}/u.test(ch) && !/^[©®™]$/.test(ch)) {
            return ch;
        }
    }
    return null;
}

describe("cartStore", () => {
    beforeEach(() => {
        memoryStorage.clear();
        useCartStore.getState().clearCart();
    });

    it("builds deterministic line IDs with sorted extras", () => {
        assert.equal(
            buildCartLineId({ itemId: "burger-aalu-tikki" }),
            "burger-aalu-tikki::single::"
        );
        assert.equal(
            buildCartLineId({
                itemId: "burger-tandoori-tadka",
                variantId: "with-cheese",
                extras: ["extra-cheese", "extra-dip"],
            }),
            "burger-tandoori-tadka::with-cheese::extra-cheese,extra-dip"
        );
        assert.equal(
            buildCartLineId({
                itemId: "burger-tandoori-tadka",
                variantId: "with-cheese",
                extras: ["extra-dip", "extra-cheese"],
            }),
            "burger-tandoori-tadka::with-cheese::extra-cheese,extra-dip"
        );
    });

    it("supports addItem, increaseQty, decreaseQty, removeItem, clearCart, and selectors", () => {
        const lineA = buildCartLineId({ itemId: "burger-aalu-tikki", variantId: "no-cheese" });
        const lineB = buildCartLineId({ itemId: "fries-loaded" });

        useCartStore.getState().addItem({
            id: lineA,
            itemId: "burger-aalu-tikki",
            name: "Aalu Tikki Burger",
            price: 40,
            image: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1792924466025-jfucb38vq7d.webp",
            variantLabel: "Without Cheese",
        });

        assert.equal(selectCartCount(useCartStore.getState()), 1);
        assert.equal(selectCartTotal(useCartStore.getState()), 40);

        // Adding same lineId increments quantity
        useCartStore.getState().addItem({
            id: lineA,
            itemId: "burger-aalu-tikki",
            name: "Aalu Tikki Burger",
            price: 40,
            image: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1792924466025-jfucb38vq7d.webp",
            variantLabel: "Without Cheese",
        });
        assert.equal(selectCartCount(useCartStore.getState()), 2);
        assert.equal(selectCartTotal(useCartStore.getState()), 80);

        useCartStore.getState().increaseQty(lineA);
        assert.equal(selectCartCount(useCartStore.getState()), 3);
        assert.equal(selectCartTotal(useCartStore.getState()), 120);

        useCartStore.getState().addItem({
            id: lineB,
            itemId: "fries-loaded",
            name: "Loaded Fries",
            price: 100,
            image: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793885146495-s75ug7bdjvd.webp",
        });
        assert.equal(selectCartCount(useCartStore.getState()), 4);
        assert.equal(selectCartTotal(useCartStore.getState()), 220);

        // Decrease from 3 -> 2
        useCartStore.getState().decreaseQty(lineA);
        assert.equal(selectCartCount(useCartStore.getState()), 3);

        // Decrease lineB from 1 -> removed
        useCartStore.getState().decreaseQty(lineB);
        assert.equal(useCartStore.getState().cartItems.length, 1);
        assert.equal(selectCartTotal(useCartStore.getState()), 80);

        // Remove lineA
        useCartStore.getState().removeItem(lineA);
        assert.equal(useCartStore.getState().cartItems.length, 0);
        assert.equal(selectCartTotal(useCartStore.getState()), 0);

        // Clear cart resets items and closes cart drawer
        useCartStore.getState().addItem({
            id: lineB,
            itemId: "fries-loaded",
            name: "Loaded Fries",
            price: 100,
            image: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793885146495-s75ug7bdjvd.webp",
        });
        useCartStore.getState().setIsCartOpen(true);
        useCartStore.getState().clearCart();
        assert.equal(useCartStore.getState().cartItems.length, 0);
        assert.equal(useCartStore.getState().isCartOpen, false);
    });

    it("removes dead isOrderSummaryOpen state", () => {
        const state = useCartStore.getState();
        assert.equal(Object.hasOwn(state, "isOrderSummaryOpen"), false);
        assert.equal(Object.hasOwn(state, "setIsOrderSummaryOpen"), false);
    });
});

describe("shopConfig & distance helpers", () => {
    it("computes accurate Haversine distances", () => {
        assert.equal(getHaversineDistance(SHOP_LAT, SHOP_LNG, SHOP_LAT, SHOP_LNG), 0);
        const oneDegLat = getHaversineDistance(22.0, 70.8, 23.0, 70.8);
        assert.ok(oneDegLat > 111000 && oneDegLat < 111400, `Expected ~111.2km, got ${oneDegLat}`);
        assert.equal(
            Math.round(calculateHaversineDistance(22.0, 70.8, 23.0, 70.8)),
            Math.round(oneDegLat)
        );
        assert.equal(formatDistanceString(245), "250 meters");
        assert.equal(formatDistanceString(1500), "1.5 km");
        assert.equal(formatWalkTimeString(160, 80), "2 minutes");
        assert.equal(formatWalkTimeString(40, 80), "1 minute");
    });

    it("builds an emoji-free WhatsApp receipt including deliveryMethod and notes", () => {
        const items = [
            {
                id: "burger-korean::with-cheese::",
                itemId: "burger-korean",
                name: "Korean Burger",
                price: 60,
                quantity: 2,
                image: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793870552155-5xqcpvterl3.webp",
                variantLabel: "With Cheese",
            },
        ];

        const msg = buildWhatsAppMessage(
            items,
            120,
            "Aarav Patel",
            "Rolex Road, Kothariya",
            "9876543210",
            "pickup",
            "Jain without onion"
        );

        assert.equal(hasDisallowedEmoji(msg), null, `Unexpected emoji in WhatsApp message: ${msg}`);
        assert.match(msg, /BURGER BHAU/i);
        assert.match(msg, /2x.*Korean Burger/);
        assert.match(msg, /With Cheese/);
        assert.match(msg, /₹120/);
        assert.match(msg, /Aarav Patel/);
        assert.match(msg, /9876543210/);
        assert.match(msg, /pickup/i);
        assert.match(msg, /Jain without onion/);

        const localMsg = buildWhatsAppMessage(
            items,
            520,
            "Aarav Patel",
            "Surbhi Possible 3",
            "9876543210",
            "local_delivery"
        );
        assert.equal(hasDisallowedEmoji(localMsg), null);
        assert.match(localMsg, /Local Delivery \(By Burger Bhau\)/i);

        const rapidoMsg = buildWhatsAppMessage(
            items,
            120,
            "Aarav Patel",
            "Surbhi Possible 3",
            "9876543210",
            "rapido"
        );
        assert.equal(hasDisallowedEmoji(rapidoMsg), null);
        assert.match(rapidoMsg, /Rapido Parcel/i);
    });

    it("builds valid WhatsApp and tel: URLs", () => {
        const emptyUrl = buildWhatsAppUrl([], 0);
        assert.equal(emptyUrl.startsWith(`https://wa.me/${SHOP_PHONE}?text=`), true);

        const items = [
            {
                id: "fries-classic::single::",
                itemId: "fries-classic",
                name: "Classic Salted Fries",
                price: 50,
                quantity: 1,
                image: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793884659650-0h3wqsv4nils.webp",
            },
        ];
        const url = buildWhatsAppUrl(items, 50, "Riya", "", "9999988888", undefined, "pickup", "Less salt");
        assert.equal(url.startsWith(`https://wa.me/${SHOP_PHONE}?text=`), true);
        const decoded = decodeURIComponent(url.split("?text=")[1]);
        assert.match(decoded, /Classic Salted Fries/);
        assert.match(decoded, /Less salt/);

        assert.equal(buildCallUrl(), `tel:+${SHOP_PHONE}`);
        assert.equal(buildCallUrl("+91 95589-41555"), "tel:+919558941555");
    });
});

describe("storeConfig", () => {
    it("evaluates same-day open, closed, special-hours, and cross-midnight status in IST without middle dots", () => {
        // 2026-12-06 14:00 IST = 08:30 UTC
        const openAfternoon = getStoreStatus(null, new Date("2026-12-06T08:30:00Z"));
        assert.equal(openAfternoon.isOpen, true);
        assert.equal(openAfternoon.statusText.includes("·"), false);
        assert.equal(openAfternoon.statusText.includes("•"), false);

        // 2026-12-06 09:00 IST = 03:30 UTC
        const closedMorning = getStoreStatus(null, new Date("2026-12-06T03:30:00Z"));
        assert.equal(closedMorning.isOpen, false);
        assert.equal(closedMorning.statusText.includes("·"), false);
        assert.equal(closedMorning.statusText.includes("•"), false);

        // 2026-12-06 23:30 IST = 18:00 UTC (regular close 23:00)
        const closedNight = getStoreStatus(null, new Date("2026-12-06T18:00:00Z"));
        assert.equal(closedNight.isOpen, false);
        assert.equal(closedNight.statusText.includes("·"), false);

        // Same-day special hours extended to 23:45 IST
        const specialExtended = getStoreStatus(
            {
                enabled: true,
                date: "2026-12-06",
                open_time: "11:00",
                close_time: "23:45",
                label: "Weekend Extended",
            },
            new Date("2026-12-06T18:00:00Z")
        );
        assert.equal(specialExtended.isOpen, true);
        assert.equal(specialExtended.isSpecialHours, true);
        assert.equal(specialExtended.statusText.includes("·"), false);

        // Cross-midnight special hours at 00:15 IST (2026-12-05T18:45:00Z -> 2026-12-06 00:15 IST)
        const crossMidnightEarly = getStoreStatus(
            {
                enabled: true,
                date: "2026-12-05",
                open_time: "11:00",
                close_time: "02:00",
                label: "Festival Night",
            },
            new Date("2026-12-05T18:45:00Z")
        );
        assert.equal(crossMidnightEarly.isOpen, true);
        assert.equal(crossMidnightEarly.isSpecialHours, true);
        assert.equal(crossMidnightEarly.shiftOriginDate, "2026-12-05");
        assert.equal(crossMidnightEarly.statusText.includes("·"), false);

        // Cross-midnight special hours from yesterday 2026-12-05 closing 02:00 IST on 2026-12-06
        // 2026-12-06 01:15 IST = 2026-12-05T19:45:00Z
        const crossMidnightOpen = getStoreStatus(
            {
                enabled: true,
                date: "2026-12-05",
                open_time: "11:00",
                close_time: "02:00",
                label: "Festival Night",
            },
            new Date("2026-12-05T19:45:00Z")
        );
        assert.equal(crossMidnightOpen.isOpen, true);
        assert.equal(crossMidnightOpen.isSpecialHours, true);
        assert.equal(crossMidnightOpen.shiftOriginDate, "2026-12-05");
        assert.equal(crossMidnightOpen.statusText.includes("·"), false);

        // After 02:00 IST cross-midnight close (02:15 IST = 2026-12-05T20:45:00Z)
        const crossMidnightClosed = getStoreStatus(
            {
                enabled: true,
                date: "2026-12-05",
                open_time: "11:00",
                close_time: "02:00",
                label: "Festival Night",
            },
            new Date("2026-12-05T20:45:00Z")
        );
        assert.equal(crossMidnightClosed.isOpen, false);
        assert.equal(crossMidnightClosed.statusText.includes("·"), false);
    });

    it("keeps aboutStory between 100 and 200 words without exclamation marks", () => {
        const words = STORE.aboutStory.replace(/\s+/g, " ").trim().split(" ");
        assert.ok(words.length >= 100 && words.length <= 200, `Word count was ${words.length}`);
        assert.ok(STORE.aboutStory.includes("neighborhood fast food destination"));
        assert.ok(STORE.aboutStory.includes("pure vegetarian"));
        assert.equal(STORE.aboutStory.includes("!"), false, "aboutStory must not contain exclamation marks");
    });
});

describe("menu.json & galleryData integrity", () => {
    it("contains 43 unique vegetarian items across 5 categories with real Supabase food photography and zero vector placeholders", () => {
        const menuJsonPath = path.join(repoRoot, "app/data/menu.json");
        const menuData = JSON.parse(fs.readFileSync(menuJsonPath, "utf8"));

        assert.deepEqual(menuData.categories, [
            "Burger",
            "French Fries",
            "Sandwich",
            "Pizza",
            "Garlic Bread",
        ]);
        assert.equal(menuData.items.length, 43);

        const categoryCounts = new Map();
        const seenIds = new Set();
        let realPhotoCount = 0;

        for (const item of menuData.items) {
            assert.ok(item.id && typeof item.id === "string");
            assert.equal(seenIds.has(item.id), false, `Duplicate item id: ${item.id}`);
            seenIds.add(item.id);

            categoryCounts.set(item.category, (categoryCounts.get(item.category) || 0) + 1);

            if (Array.isArray(item.variants) && item.variants.length > 0) {
                for (const v of item.variants) {
                    assert.ok(typeof v.price === "number" && v.price >= 30 && v.price <= 160, `Invalid variant price for ${item.id}: ${v.price}`);
                }
            } else {
                assert.ok(typeof item.price === "number" && item.price >= 30 && item.price <= 160, `Invalid price for ${item.id}: ${item.price}`);
            }

            assert.equal(
                item.image.includes("/images/menu/") || item.image.includes("/productimage/"),
                false,
                `Disallowed synthetic/legacy path for ${item.id}: ${item.image}`
            );
            if (item.image.startsWith("https://hblsadtgtrdtbqresppg.supabase.co/")) {
                realPhotoCount++;
            } else {
                assert.equal(item.image, "", `Expected either real Supabase URL or empty fallback for ${item.id}, got ${item.image}`);
            }
        }

        assert.ok(realPhotoCount >= 30, `Expected >= 30 real Supabase food photos in menu.json, got ${realPhotoCount}`);
        assert.equal(categoryCounts.get("Burger"), 14);
        assert.equal(categoryCounts.get("Pizza"), 11);
        assert.equal(categoryCounts.get("Sandwich"), 9);
        assert.equal(categoryCounts.get("Garlic Bread"), 6);
        assert.equal(categoryCounts.get("French Fries"), 3);

        assert.ok(Array.isArray(fallbackGalleryImages) && fallbackGalleryImages.length >= 11);
        for (const g of fallbackGalleryImages) {
            assert.equal(g.public_url.includes("cafe-ambience") || g.public_url.includes("/images/menu/"), false);
        }

        const customSupabaseUrl = "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/custom-live-upload.webp";
        assert.equal(
            resolveMenuImage("burger-aalu-tikki", customSupabaseUrl, "Aalu Tikki Burger"),
            customSupabaseUrl
        );
        assert.ok(
            resolveMenuImage("pizza-cheese-corn", "/logo-120.webp", "Cheese Corn Pizza (7 inch)").startsWith("https://hblsadtgtrdtbqresppg.supabase.co/")
        );
        assert.ok(
            resolveMenuImage("item-999", "", "Cheesy-7 Pizza (7 inch)").startsWith("https://hblsadtgtrdtbqresppg.supabase.co/")
        );
        assert.ok(
            resolveMenuImage("pizza-cheese-burst", "", "Cheese Burst Pizza (7 inch)").startsWith("https://hblsadtgtrdtbqresppg.supabase.co/")
        );
        assert.equal(
            resolveMenuImage("custom-id", "products/test-photo.webp", "Custom Product"),
            "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/test-photo.webp"
        );
        assert.ok(
            resolveMenuImage("item-alias", "/logo-120.webp", "Cremy Garlic Burger").startsWith("https://hblsadtgtrdtbqresppg.supabase.co/")
        );
        assert.equal(resolveMenuImage("unknown-dish-id", "", "Unknown Dish"), "");
        assert.equal(menuItems.length, 43);
    });
});
