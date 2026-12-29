// Burger Bhau MenuSite — Shop configuration
// Core values come from storeConfig.ts (the single file you edit).
// This file re-exports them for backward compatibility and adds business logic.
import { STORE } from "./storeConfig";
import type { CartItem } from "@/app/store/cartStore";
import type { DeliveryMethod } from "@/lib/types";

// ─── Shop Details (from storeConfig.ts) ─────────────────
export const SHOP_PHONE = STORE.phone;
export const SHOP_NAME = STORE.name;
export const SHOP_TAGLINE = STORE.tagline;
export const WEBSITE_URL = STORE.websiteUrl;

// ─── Shop Location ──────────────────────────────────────
export const SHOP_LAT = STORE.coordinates.lat;
export const SHOP_LNG = STORE.coordinates.lng;

// ─── Delivery Policy (confirmed: ₹299 min, ₹30 charge, within 3 km) ────────
export const DELIVERY_RADIUS_METERS = 3000;
export const MIN_ORDER_FOR_DELIVERY = 299;
export const DELIVERY_RADIUS_NEAR = 3000;
export const MIN_ORDER_NEAR = 299;
export const DELIVERY_CHARGE_LOCAL = 30;

// ─── Google Maps Embed ──────────────────────────────────
export const GOOGLE_MAPS_EMBED_URL = STORE.mapsEmbedUrl;

// ─── Haversine Distance (meters) ────────────────────────
export function getHaversineDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number
): number {
    const R = 6371000; // Earth radius in meters
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatFulfillmentLabel(deliveryMethod?: DeliveryMethod): string {
    switch (deliveryMethod) {
        case "pickup":
            return "Self Pickup at Counter";
        case "local_delivery":
            return "Local Delivery (By Burger Bhau)";
        case "rapido":
            return "Rapido Parcel (Book Own Rider)";
        case "contact":
            return "Contact Store";
        default:
            return "Self Pickup at Counter";
    }
}

// ─── WhatsApp Message Builder (Burger Bhau Bill Docket) ──
export function buildWhatsAppMessage(
    cartItems: CartItem[],
    cartTotal: number,
    customerName?: string,
    customerAddress?: string,
    customerPhone?: string,
    deliveryMethod?: DeliveryMethod,
    notes?: string
): string {
    const now = new Date();
    const dateStr = now.toLocaleDateString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
    const timeStr = now.toLocaleTimeString("en-IN", {
        timeZone: "Asia/Kolkata",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });

    const itemLines = cartItems.map((item) => {
        const variant = item.variantLabel ? ` (${item.variantLabel})` : "";
        const extras =
            item.extras && item.extras.length > 0
                ? ` [${item.extras.map((e) => e.name).join(", ")}]`
                : "";
        return `- *${item.quantity}x* ${item.name}${variant}${extras} — *₹${item.price * item.quantity}*`;
    });

    const lines: string[] = [
        `========================`,
        `*${SHOP_NAME.toUpperCase()}*`,
        `100% Pure Vegetarian Kitchen`,
        `========================`,
        `*Date:* ${dateStr}`,
        `*Time:* ${timeStr}`,
        `*Fulfillment:* ${formatFulfillmentLabel(deliveryMethod)}`,
        ``,
        `*ORDER SUMMARY*`,
        `------------------------`,
        ...itemLines,
        `------------------------`,
        `*TOTAL AMOUNT: ₹${cartTotal}*`,
    ];

    const hasCustomerDetails =
        Boolean(customerName?.trim()) ||
        Boolean(customerPhone?.trim()) ||
        Boolean(customerAddress?.trim()) ||
        Boolean(notes?.trim());

    if (hasCustomerDetails) {
        lines.push(``);
        lines.push(`*CUSTOMER DETAILS*`);
        lines.push(`------------------------`);
        if (customerName?.trim()) lines.push(`*Name:* ${customerName.trim()}`);
        if (customerPhone?.trim()) lines.push(`*Phone:* ${customerPhone.trim()}`);
        if (customerAddress?.trim()) lines.push(`*Address:* ${customerAddress.trim()}`);
        if (notes?.trim()) lines.push(`*Notes:* ${notes.trim()}`);
    }

    lines.push(``);
    lines.push(`------------------------`);
    lines.push(`Please confirm my order. Thank you.`);

    return lines.join("\n");
}

export function buildWhatsAppUrl(
    cartItems: CartItem[],
    cartTotal: number,
    customerName?: string,
    customerAddress?: string,
    customerPhone?: string,
    whatsappNumber?: string,
    deliveryMethod?: DeliveryMethod,
    notes?: string
): string {
    const targetNum = (whatsappNumber || SHOP_PHONE).replace(/[^0-9]/g, "");
    if (cartItems.length === 0) {
        return `https://wa.me/${targetNum}?text=${encodeURIComponent(`Hello ${SHOP_NAME}, I would like to place an order.`)}`;
    }
    const message = buildWhatsAppMessage(
        cartItems,
        cartTotal,
        customerName,
        customerAddress,
        customerPhone,
        deliveryMethod,
        notes
    );
    return `https://wa.me/${targetNum}?text=${encodeURIComponent(message)}`;
}

export function buildCallUrl(phoneNumber?: string): string {
    const targetNum = (phoneNumber || SHOP_PHONE).replace(/[^0-9]/g, "");
    return `tel:+${targetNum}`;
}
