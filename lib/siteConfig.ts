/**
 * Central site configuration and canonical URL definition.
 * Single source of truth for the primary website domain and pending owner confirmations.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://burgerbhaukothariya.in").replace(/\/+$/, "");

export const INDEXNOW_KEY = "b677f9c9523428901a8f124645e77126";

/**
 * Remaining unconfirmed / optional external profile placeholders
 * (confirmed by owner: name, coordinates, Google Maps URL, review URL, WhatsApp number,
 * Swiggy URL, Instagram URL, single ₹ currency symbol, plenty of parking,
 * 7-day + festival late-night hours, and no kitchen-wide Jain option).
 * Never rendered verbatim into customer UI.
 */
export const SITE_PLACEHOLDERS = {
    facebookUrl: "TODO_FACEBOOK_URL",
    zomatoUrl: "TODO_ZOMATO_URL",
    garlicBreadPhoto: "TODO_GARLIC_BREAD_PHOTO",
    confirmUpi: "TODO_CONFIRM_UPI",
    confirmDelivery: "TODO_CONFIRM_DELIVERY",
} as const;
