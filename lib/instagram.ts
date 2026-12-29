import type { MouseEvent } from "react";
import { STORE } from "@/app/data/storeConfig";
import { trackEvent } from "@/lib/analytics";

// Single source of truth derived from STORE.socialLinks.instagram (@burgerbhau_kothariya)
export const INSTAGRAM_URL = (STORE.socialLinks?.instagram || "").trim();

function extractHandle(url: string): string {
    try {
        const parsed = new URL(url);
        const seg = parsed.pathname.split("/").filter(Boolean)[0];
        return seg || "burgerbhau_kothariya";
    } catch {
        return "burgerbhau_kothariya";
    }
}

export const INSTAGRAM_HANDLE = extractHandle(INSTAGRAM_URL);

const ANDROID_INSTAGRAM_INTENT = INSTAGRAM_URL
    ? `intent://instagram.com/_u/${encodeURIComponent(INSTAGRAM_HANDLE)}/#Intent;package=com.instagram.android;scheme=https;S.browser_fallback_url=${encodeURIComponent(INSTAGRAM_URL)};end`
    : "";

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

    if (!ANDROID_INSTAGRAM_INTENT || typeof window === "undefined" || typeof navigator === "undefined") {
        return;
    }

    if (/Android/i.test(navigator.userAgent)) {
        e.preventDefault();
        window.location.href = ANDROID_INSTAGRAM_INTENT;
    }
}
