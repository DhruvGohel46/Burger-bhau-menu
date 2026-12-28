import type { MouseEvent } from "react";
import { STORE } from "@/app/data/storeConfig";
import { trackEvent } from "@/lib/analytics";

export const INSTAGRAM_HANDLE = "burgerbhau_kothariya";
export const INSTAGRAM_URL =
    STORE.socialLinks?.instagram || "https://www.instagram.com/burgerbhau_kothariya/";

const ANDROID_INSTAGRAM_INTENT =
    "intent://instagram.com/_u/burgerbhau_kothariya/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=https%3A%2F%2Fwww.instagram.com%2Fburgerbhau_kothariya%2F;end";

/**
 * Progressive mobile Instagram app launcher:
 * - Android: launches Android intent straight into Instagram with automatic HTTPS fallback.
 * - iOS & Desktop: lets the semantic HTTPS link trigger Universal Links / new tab cleanly.
 */
export function handleInstagramClick(
    e: MouseEvent<HTMLAnchorElement>,
    source: string
): void {
    trackEvent("instagram_click", { source });

    if (typeof window === "undefined" || typeof navigator === "undefined") return;

    if (/Android/i.test(navigator.userAgent)) {
        e.preventDefault();
        window.location.href = ANDROID_INSTAGRAM_INTENT;
    }
}
