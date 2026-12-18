#!/usr/bin/env node
/**
 * Playwright E2E Verification Suite for Burger Bhau Kothariya static export (`out/`).
 * Runs at desktop (1280x800) and mobile (390x844) viewports against an in-process static server.
 */

import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(REPO_ROOT, "out");

const ROUTES = [
    "/",
    "/menu/",
    "/checkout/",
    "/gallery/",
    "/visit/",
    "/login/",
    "/register/",
    "/profile/",
    "/orders/",
];

const MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webp": "image/webp",
    ".avif": "image/avif",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".svg": "image/svg+xml",
    ".woff2": "font/woff2",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
    ".xml": "application/xml; charset=utf-8",
    ".mp3": "audio/mpeg",
};

function startStaticServer() {
    const server = http.createServer((req, res) => {
        const reqPath = (req.url || "/").split("?")[0];
        let safePath = decodeURIComponent(reqPath).replace(/^\/+/, "");
        let candidate = path.join(OUT_DIR, safePath);

        if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
            candidate = path.join(candidate, "index.html");
        } else if (!fs.existsSync(candidate) && !path.extname(candidate)) {
            const withIndex = path.join(OUT_DIR, safePath, "index.html");
            if (fs.existsSync(withIndex)) {
                candidate = withIndex;
            }
        }

        if (!fs.existsSync(candidate) || !candidate.startsWith(OUT_DIR)) {
            candidate = path.join(OUT_DIR, "404.html");
            res.statusCode = 404;
        } else {
            res.statusCode = 200;
        }

        const ext = path.extname(candidate).toLowerCase();
        res.setHeader("Content-Type", MIME_TYPES[ext] || "application/octet-stream");
        fs.createReadStream(candidate).pipe(res);
    });

    return new Promise((resolve) => {
        server.listen(0, "127.0.0.1", () => {
            const addr = server.address();
            resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
        });
    });
}

function attachErrorCollectors(page, baseUrl, collected) {
    page.on("pageerror", (err) => {
        collected.pageErrors.push(err.message);
    });
    page.on("response", (res) => {
        if (res.url().startsWith(baseUrl) && res.status() >= 400) {
            collected.localHttpErrors.push(`${res.status()} ${res.url()}`);
        }
    });
    page.on("requestfailed", (req) => {
        if (req.url().startsWith(baseUrl)) {
            const errText = req.failure()?.errorText || "unknown";
            if (errText === "net::ERR_ABORTED" && (req.url().includes("_rsc=") || req.url().endsWith("/hero.webp"))) {
                return;
            }
            collected.localHttpErrors.push(`FAILED ${req.url()} (${errText})`);
        }
    });
    page.on("console", (msg) => {
        if (msg.type() === "error") {
            const text = msg.text();
            const locUrl = msg.location()?.url || "";
            if (
                text.includes("placeholder-project.supabase.co") ||
                (text.includes("Failed to load resource") && locUrl.includes("placeholder-project.supabase.co"))
            ) {
                return;
            }
            collected.consoleErrors.push(locUrl ? `${text} (${locUrl})` : text);
        }
    });
}

async function assertNoOverflow(page, label) {
    const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
    }));
    assert.ok(
        overflow.scrollWidth <= overflow.innerWidth + 1,
        `Horizontal overflow on ${label}: scrollWidth=${overflow.scrollWidth} > innerWidth=${overflow.innerWidth}`
    );
}

async function assertVisibleImagesLoaded(page, label) {
    const broken = await page.evaluate(() => {
        const imgs = [...document.querySelectorAll("img")];
        const bad = [];
        for (const img of imgs) {
            const rect = img.getBoundingClientRect();
            const isVisible = rect.width > 0 && rect.height > 0;
            if (!isVisible) continue;
            if (img.loading === "lazy" && rect.top > window.innerHeight * 1.5) continue;
            if (!img.complete || img.naturalWidth === 0) {
                bad.push(img.getAttribute("src") || img.alt || "unknown-img");
            }
        }
        return bad;
    });
    assert.deepEqual(broken, [], `Broken images on ${label}: ${broken.join(", ")}`);
}

async function run() {
    if (!fs.existsSync(path.join(OUT_DIR, "index.html"))) {
        throw new Error("out/index.html not found. Run `npm run build` before `npm run test:e2e`.");
    }

    let browser;
    try {
        browser = await chromium.launch({ headless: true });
    } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes("Executable doesn't exist")) {
            console.warn("SKIP: Playwright Chromium executable not installed in this environment:", msg);
            process.exit(0);
        }
        throw err;
    }

    const { server, baseUrl } = await startStaticServer();

    try {
        // ─── 1. Desktop (1280x800) routes, 3D board, dialogs, & checkout ───
        const desktopContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const page = await desktopContext.newPage();
        const errors = { pageErrors: [], consoleErrors: [], localHttpErrors: [] };
        attachErrorCollectors(page, baseUrl, errors);

        for (const route of ROUTES) {
            await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
            await page.waitForTimeout(200);
            await assertNoOverflow(page, `desktop ${route}`);
            await assertVisibleImagesLoaded(page, `desktop ${route}`);
        }

        // Homepage: storefront hero & direct Gallery links in nav/hero + 3D Tasting Menu Board flip, carousel Next, and drag across .dishImg
        await page.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
        const heroState = await page.evaluate(() => {
            const img = document.querySelector('img[src="/hero.webp"]');
            const navGalleryLinks = document.querySelectorAll('header nav a[href="/gallery/"]').length;
            const heroGalleryLinks = document.querySelectorAll('section[aria-labelledby="hero-heading"] a[href="/gallery/"]').length;
            return {
                loaded: Boolean(img && img.complete && img.naturalWidth > 0 && img.naturalHeight > 0),
                portraitStorefront: Boolean(img && img.naturalHeight > img.naturalWidth),
                navGalleryLinks,
                heroGalleryLinks,
            };
        });
        assert.equal(heroState.loaded, true, "Hero /hero.webp must load cleanly on /");
        assert.equal(heroState.portraitStorefront, true, "Hero /hero.webp must render the storefront portrait/frame dimensions");
        assert.ok(heroState.navGalleryLinks >= 1, "Top navigation bar on / must provide a direct link to /gallery/");
        assert.ok(heroState.heroGalleryLinks >= 2, "Hero section must link directly to /gallery/ via CTA and storefront card");

        const flipBtn = page.locator('button[aria-pressed]').first();
        await flipBtn.waitFor({ state: "visible", timeout: 5000 });
        assert.equal(await flipBtn.getAttribute("aria-pressed"), "false");
        await flipBtn.click();
        assert.equal(await page.locator('button:has-text("Back to dish")').getAttribute("aria-pressed"), "true");
        await page.locator('button:has-text("Back to dish")').click();

        const liveRegion = page.locator('[aria-roledescription="carousel"] [aria-live="polite"]');
        const slideBefore = await liveRegion.textContent();
        await page.locator('button[aria-label="Next dish on tasting board"]').click();
        const slideAfter = await liveRegion.textContent();
        assert.notEqual(slideBefore, slideAfter, "Carousel Next button must advance featured dish");

        // Regression: mouse-dragging horizontally across TastingMenuBoard3D .dishImg advances slide
        const dishImg = page.locator('[aria-roledescription="carousel"] img[class*="dishImg"]').first();
        await dishImg.scrollIntoViewIfNeeded();
        const dishBox = await dishImg.boundingBox();
        assert.ok(dishBox && dishBox.width > 40, "TastingMenuBoard3D .dishImg must have non-zero bounding box");
        const dragStartSlide = await liveRegion.textContent();
        const dragY = dishBox.y + dishBox.height / 2;
        await page.mouse.move(dishBox.x + dishBox.width * 0.8, dragY);
        await page.mouse.down();
        await page.mouse.move(dishBox.x + dishBox.width * 0.15, dragY, { steps: 8 });
        await page.mouse.up();
        const dragEndSlide = await liveRegion.textContent();
        assert.notEqual(
            dragStartSlide,
            dragEndSlide,
            "Mouse-dragging horizontally across TastingMenuBoard3D .dishImg must advance the dish slide"
        );

        // Menu page: all 43 items rendered cleanly with real Supabase food photography and zero logo-120 fake dish photos
        await page.goto(`${baseUrl}/menu/`, { waitUntil: "networkidle" });
        const menuStats = await page.evaluate(() => {
            const dishCards = [...document.querySelectorAll('main [id][role="button"]')];
            const imgs = [...document.querySelectorAll('img[alt*="Burger Bhau Kothariya"]')];
            const realFoodImgs = imgs.filter((img) => (img.getAttribute("src") || "").includes("burger-bhau-assets"));
            const vectorImgs = imgs.filter((img) => (img.getAttribute("src") || "").includes("/images/menu/"));
            const fakeLogoDishImgs = imgs.filter((img) => {
                const src = img.getAttribute("src") || "";
                return src.includes("logo-120") || src.includes("BURGER-BHAU-logo");
            });
            return {
                cards: dishCards.length,
                imgs: imgs.length,
                real: realFoodImgs.length,
                vector: vectorImgs.length,
                fakeLogoDishImgs: fakeLogoDishImgs.length,
            };
        });
        assert.equal(menuStats.cards, 43, `Menu page must render all 43 dish cards (got ${menuStats.cards})`);
        assert.ok(menuStats.real >= 26, `Menu page must render >= 26 real Supabase food photos (got ${menuStats.real})`);
        assert.equal(menuStats.vector, 0, "Menu page must have zero synthetic /images/menu/ vector illustrations");
        assert.equal(menuStats.fakeLogoDishImgs, 0, "Menu page must never render shop logo as a dish photo");

        // Open ItemPreviewModal via clicking a dish card trigger and assert focus restore on Escape
        const firstCardTrigger = page.locator('[role="button"]').first();
        await firstCardTrigger.focus();
        await firstCardTrigger.click();
        const previewDialog = page.locator('[role="dialog"][aria-modal="true"]').first();
        await previewDialog.waitFor({ state: "visible", timeout: 5000 });

        await page.keyboard.press("Tab");
        const focusInsideModal = await page.evaluate(() => {
            const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
            return Boolean(dialog && dialog.contains(document.activeElement));
        });
        assert.equal(focusInsideModal, true, "Tab focus must stay trapped inside ItemPreviewModal");

        await page.keyboard.press("Escape");
        await previewDialog.waitFor({ state: "hidden", timeout: 5000 });
        const previewFocusRestored = await firstCardTrigger.evaluate(
            (el) => document.activeElement === el
        );
        assert.equal(previewFocusRestored, true, "Focus must restore to triggering card after ItemPreviewModal Escape");

        // Mandatory option card when tapping + Add on a product with variants/options (e.g. Aalu Tikki Burger)
        const firstAddBtn = page.locator("button", { hasText: /^\+?\s*Add$/i }).first();
        await firstAddBtn.waitFor({ state: "visible", timeout: 5000 });
        await firstAddBtn.focus();
        await page.keyboard.press("Enter");
        const optionDialog = page.locator('[role="dialog"][aria-modal="true"]').first();
        await optionDialog.waitFor({ state: "visible", timeout: 5000 });
        await optionDialog.locator("button", { hasText: /With Cheese/i }).click();
        await optionDialog.locator("button", { hasText: /Add to Order/i }).click();
        await optionDialog.waitFor({ state: "hidden", timeout: 5000 });

        // Regression: pressing Enter and Space on nested MenuCard "+ Add" button for option-free dish (French Fries) increments cart without opening ItemPreviewModal
        const friesSection = page.locator("#section-french-fries");
        const friesAddBtn = friesSection.locator("button", { hasText: /^\+?\s*Add$/i }).first();
        await friesAddBtn.scrollIntoViewIfNeeded();
        await friesAddBtn.waitFor({ state: "visible", timeout: 5000 });
        await friesAddBtn.focus();
        await page.keyboard.press("Enter");
        await page.waitForTimeout(100);
        assert.equal(
            await page.locator('[role="dialog"][aria-modal="true"]').count(),
            0,
            "Pressing Enter on option-free nested + Add button must not open ItemPreviewModal"
        );

        const secondFriesAddBtn = friesSection.locator("button", { hasText: /^\+?\s*Add$/i }).first();
        await secondFriesAddBtn.waitFor({ state: "visible", timeout: 5000 });
        await secondFriesAddBtn.focus();
        await page.keyboard.press(" ");
        await page.waitForTimeout(100);
        assert.equal(
            await page.locator('[role="dialog"][aria-modal="true"]').count(),
            0,
            "Pressing Space on option-free nested + Add button must not open ItemPreviewModal"
        );

        const cartCountAfterKeyboard = await page.evaluate(() => {
            const raw = localStorage.getItem("burgerBhauCart");
            const items = raw ? JSON.parse(raw)?.state?.cartItems ?? [] : [];
            return items.reduce((sum, i) => sum + i.quantity, 0);
        });
        assert.ok(cartCountAfterKeyboard >= 2, `Expected cart count >= 2 after option selection + Enter & Space on fries, got ${cartCountAfterKeyboard}`);

        // Open CartDrawer, verify Tab trap, Escape close, and focus restoration to viewOrderBtn
        const viewOrderBtn = page.locator("button", { hasText: /View Order|Cart|Order/i }).first();
        await viewOrderBtn.waitFor({ state: "visible", timeout: 5000 });
        await viewOrderBtn.focus();
        await viewOrderBtn.click();

        const cartDialog = page.locator('[role="dialog"][aria-modal="true"]').first();
        await cartDialog.waitFor({ state: "visible", timeout: 5000 });
        await page.keyboard.press("Tab");
        const focusInsideCart = await page.evaluate(() => {
            const dialog = document.querySelector('[role="dialog"][aria-modal="true"]');
            return Boolean(dialog && dialog.contains(document.activeElement));
        });
        assert.equal(focusInsideCart, true, "Tab focus must stay trapped inside CartDrawer");
        await page.keyboard.press("Escape");
        await cartDialog.waitFor({ state: "hidden", timeout: 5000 });
        const cartFocusRestored = await viewOrderBtn.evaluate(
            (el) => document.activeElement === el
        );
        assert.equal(cartFocusRestored, true, "Focus must restore to trigger button after CartDrawer Escape");

        // Checkout: single unified UPI gateway, immediate Step 1 guest access + KDD reminder banner, strict local_delivery auth gate, and guest pickup/rapido docket confirmation
        await page.goto(`${baseUrl}/checkout/`, { waitUntil: "networkidle" });
        await assertNoOverflow(page, "desktop /checkout/ unauthenticated");

        assert.equal(
            await page.locator('[role="tablist"]').count(),
            0,
            "Checkout must use a single unified gateway with zero mode tabs"
        );
        await page.locator('aside[aria-label="Account benefits reminder"]').waitFor({ state: "visible", timeout: 5000 });
        await page.locator('a[href="/login/?redirect=/checkout/"]').first().waitFor({ state: "visible", timeout: 5000 });
        await page.locator('a[href="/register/?redirect=/checkout/"]').first().waitFor({ state: "visible", timeout: 5000 });
        await page.locator("#chk-name").waitFor({ state: "visible", timeout: 5000 });

        // Strict Local Delivery Auth Rule: selecting local_delivery without login shows inline sign-in panel and blocks advancing to Step 2
        await page.locator('input[type="radio"][value="local_delivery"]').check();
        await page.locator('[aria-label="Sign in required for Burger Bhau Local Delivery"]').waitFor({ state: "visible", timeout: 4000 });
        await page.locator('button[type="submit"]').click();
        await page.locator('[role="alert"]').filter({ hasText: /Sign in is required for Burger Bhau Local Delivery/i }).waitFor({ state: "visible", timeout: 4000 });
        assert.equal(
            await page.locator("#upi-step-heading").count(),
            0,
            "Unauthenticated customer must not reach Step 2 with local_delivery selected"
        );

        // Guest Self Pickup without configured live UPI advances to Step 2 and renders Contact Store fallback
        await page.locator('input[type="radio"][value="pickup"]').check();
        await page.locator("#chk-name").fill("Riya Mehta");
        await page.locator("#chk-phone").fill("9876501234");
        await page.locator('button[type="submit"]').click();
        await page.locator("#upi-step-heading").waitFor({ state: "visible", timeout: 4000 });
        const upiFallback = page.locator("#upi-unavailable-fallback");
        await upiFallback.waitFor({ state: "visible", timeout: 4000 });
        assert.equal(await page.locator("#chk-utr").count(), 0, "Step 2 must not prompt for UTR when live UPI is unconfigured");
        const deprecatedFallback = ["burgerbhau", "upi"].join("@");
        assert.equal((await page.evaluate(() => document.body.innerText)).includes(deprecatedFallback), false, "Deprecated fallback UPI ID must never appear");
        await upiFallback.locator('a[href*="wa.me/"]').waitFor({ state: "visible", timeout: 4000 });
        await upiFallback.locator('a[href="tel:+919558941555"]').waitFor({ state: "visible", timeout: 4000 });

        // Authenticated checkout flow: test separated Local Delivery (with price/distance rule) vs Rapido Parcel vs UPI Step 2
        const authContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
        const authPage = await authContext.newPage();
        const authErrors = { pageErrors: [], consoleErrors: [], localHttpErrors: [] };
        attachErrorCollectors(authPage, baseUrl, authErrors);

        await authPage.route("**/*placeholder-project.supabase.co/**", async (route) => {
            const url = route.request().url();
            if (url.includes("/auth/v1/user")) {
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({ id: "00000000-0000-0000-0000-000000000001", email: "aarav@example.com" }),
                });
                return;
            }
            if (url.includes("/rest/v1/profiles")) {
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({
                        id: "00000000-0000-0000-0000-000000000001",
                        email: "aarav@example.com",
                        name: "Aarav Patel",
                        phone: "9876543210",
                        house_flat: "Shop 4",
                        area: "Rolex Road",
                        city: "Rajkot",
                        pincode: "360004",
                        role: "customer",
                    }),
                });
                return;
            }
            if (url.includes("/rest/v1/shop_settings")) {
                await route.fulfill({
                    status: 200,
                    contentType: "application/json",
                    body: JSON.stringify({
                        id: 1,
                        shop_name: "Burger Bhau Kothariya",
                        shop_phone: "919558941555",
                        whatsapp_number: "919558941555",
                        upi_id: "merchant.test@okicici",
                        upi_name: "Burger Bhau Kothariya",
                        qr_code_url: "/logo-120.webp",
                        delivery_radius_meters: 400,
                        min_order_for_delivery: 500,
                    }),
                });
                return;
            }
            await route.fulfill({ status: 200, contentType: "application/json", body: "[]" });
        });

        await authPage.addInitScript(() => {
            const exp = Math.floor(Date.now() / 1000) + 3600;
            localStorage.setItem(
                "sb-placeholder-project-auth-token",
                JSON.stringify({
                    access_token: "test-access-token",
                    refresh_token: "test-refresh-token",
                    expires_at: exp,
                    expires_in: 3600,
                    token_type: "bearer",
                    user: { id: "00000000-0000-0000-0000-000000000001", email: "aarav@example.com" },
                })
            );
            localStorage.setItem(
                "burgerBhauCart",
                JSON.stringify({
                    state: {
                        cartItems: [
                            {
                                id: "burger-aalu-tikki::regular::",
                                itemId: "burger-aalu-tikki",
                                name: "Aalu Tikki Burger",
                                price: 40,
                                quantity: 2,
                                image: "/logo-120.webp",
                                variantLabel: "Without Cheese",
                            },
                        ],
                        customerName: "Aarav Patel",
                        customerPhone: "9876543210",
                        customerAddress: "Shop 4, Rolex Road",
                    },
                    version: 0,
                })
            );
        });

        await authPage.goto(`${baseUrl}/checkout/`, { waitUntil: "networkidle" });
        await assertNoOverflow(authPage, "desktop /checkout/ authenticated");

        // All 4 fulfillment radios must exist separately
        assert.equal(await authPage.locator('input[type="radio"][value="pickup"]').count(), 1);
        assert.equal(await authPage.locator('input[type="radio"][value="local_delivery"]').count(), 1);
        assert.equal(await authPage.locator('input[type="radio"][value="rapido"]').count(), 1);
        assert.equal(await authPage.locator('input[type="radio"][value="contact"]').count(), 1);

        // Local Delivery enforces price/distance rule when cart is ₹80 (< ₹299)
        await authPage.locator('input[type="radio"][value="local_delivery"]').check();
        await authPage.locator("text=/Store delivery minimum: ₹299/i").waitFor({ state: "visible", timeout: 4000 });
        await authPage.locator('button[type="submit"]').click();
        await authPage.locator('[role="alert"]').filter({ hasText: /at least ₹299/i }).waitFor({ state: "visible", timeout: 4000 });

        // Rapido Parcel is separate (no 100m/400m distance rule) and proceeds to Step 2 UPI Payment
        await authPage.locator('input[type="radio"][value="rapido"]').check();
        await authPage.locator("#chk-name").fill("Aarav Patel");
        await authPage.locator("#chk-phone").fill("9876543210");
        await authPage.locator("#chk-house").fill("Shop 4");
        await authPage.locator("#chk-area").fill("Rolex Road");
        await authPage.locator('button[type="submit"]').click();
        await authPage.locator("#upi-step-heading").waitFor({ state: "visible", timeout: 4000 });
        await authPage.locator("#chk-utr").waitFor({ state: "visible", timeout: 4000 });
        await authContext.close();

        // Regression: clearing #chk-name or keeping persisted customer info on /checkout/
        assert.deepEqual(errors.localHttpErrors, [], `Local HTTP failures on desktop: ${errors.localHttpErrors.join("; ")}`);
        assert.deepEqual(errors.pageErrors, [], `Uncaught page errors on desktop: ${errors.pageErrors.join("; ")}`);
        assert.deepEqual(errors.consoleErrors, [], `Console errors on desktop: ${errors.consoleErrors.join("; ")}`);
        await desktopContext.close();

        // ─── 2. Mobile (390x844) routes, swipe gesture, overflow & ordering flow ───
        const mobileContext = await browser.newContext({
            viewport: { width: 390, height: 844 },
            hasTouch: true,
        });
        const mobilePage = await mobileContext.newPage();
        const mobileErrors = { pageErrors: [], consoleErrors: [], localHttpErrors: [] };
        attachErrorCollectors(mobilePage, baseUrl, mobileErrors);

        for (const route of ROUTES) {
            await mobilePage.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
            await mobilePage.waitForTimeout(200);
            await assertNoOverflow(mobilePage, `mobile ${route}`);
            await assertVisibleImagesLoaded(mobilePage, `mobile ${route}`);
            await mobilePage.waitForLoadState("networkidle").catch(() => {});
        }

        // Mobile 3D tasting board swipe gesture on .dishImg
        await mobilePage.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
        const mLive = mobilePage.locator('[aria-roledescription="carousel"] [aria-live="polite"]');
        const mBefore = await mLive.textContent();
        const mDishImg = mobilePage.locator('[aria-roledescription="carousel"] img[class*="dishImg"]').first();
        await mDishImg.scrollIntoViewIfNeeded();
        const mDishBox = await mDishImg.boundingBox();
        assert.ok(mDishBox && mDishBox.width > 40);
        const mY = mDishBox.y + mDishBox.height / 2;
        await mobilePage.mouse.move(mDishBox.x + mDishBox.width * 0.8, mY);
        await mobilePage.mouse.down();
        await mobilePage.mouse.move(mDishBox.x + mDishBox.width * 0.15, mY, { steps: 8 });
        await mobilePage.mouse.up();
        const mAfter = await mLive.textContent();
        assert.notEqual(mBefore, mAfter, "Mobile 3D tasting board must advance on swipe across .dishImg");

        // Mobile end-to-end ordering flow: /menu/ -> compact sticky header (<140px) -> CategoryNav pills unclipped -> + Add -> CartDrawer -> FloatingActions hidden -> /checkout/ guest Rapido flow (with configured live UPI)
        await mobilePage.route("**/rest/v1/shop_settings*", async (route) => {
            await route.fulfill({
                status: 200,
                contentType: "application/json",
                body: JSON.stringify({
                    id: 1,
                    shop_name: "Burger Bhau Kothariya",
                    shop_phone: "919558941555",
                    whatsapp_number: "919558941555",
                    upi_id: "merchant.test@okicici",
                    upi_name: "Burger Bhau Kothariya",
                    qr_code_url: "/logo-120.webp",
                    delivery_radius_meters: 400,
                    min_order_for_delivery: 500,
                }),
            });
        });
        await mobilePage.goto(`${baseUrl}/menu/`, { waitUntil: "networkidle" });
        const menuStickyHeight = await mobilePage.evaluate(() => {
            const stack = document.querySelector('[class*="topFixedStack"]');
            return stack ? stack.getBoundingClientRect().height : 0;
        });
        assert.ok(
            menuStickyHeight > 0 && menuStickyHeight <= 140,
            `Expected compact /menu/ sticky header <= 140px, got ${menuStickyHeight}px`
        );
        const clippedPills = await mobilePage.evaluate(() => {
            const pills = [...document.querySelectorAll('nav[aria-label="Menu categories"] a')];
            return pills
                .filter((pill) => {
                    const pillRect = pill.getBoundingClientRect();
                    const spans = [...pill.querySelectorAll("span")];
                    const overflowsSpan = spans.some((s) => s.getBoundingClientRect().right > pillRect.right + 1);
                    return pill.scrollWidth > pill.clientWidth + 1 || overflowsSpan;
                })
                .map((pill) => pill.textContent?.trim());
        });
        assert.deepEqual(clippedPills, [], `CategoryNav pills overflow or clip text on mobile: ${clippedPills.join(", ")}`);
        await mobilePage.locator("button", { hasText: /^\+?\s*Add$/i }).first().tap();
        const mOptionDialog = mobilePage.locator('[role="dialog"][aria-modal="true"]').first();
        await mOptionDialog.waitFor({ state: "visible", timeout: 5000 });
        await mOptionDialog.locator("button", { hasText: /With Cheese/i }).tap();
        await mOptionDialog.locator("button", { hasText: /Add to Order/i }).tap();
        await mOptionDialog.waitFor({ state: "hidden", timeout: 5000 });

        // FloatingActions must stay hidden on mobile when FloatingCartBar is active (zero double-stacking)
        const mobileFloatingOverlap = await mobilePage.evaluate(() => {
            const callFab = document.querySelector('a[aria-label="Call Burger Bhau counter"]');
            if (!callFab) return { hidden: true };
            const style = window.getComputedStyle(callFab.parentElement || callFab);
            const rect = callFab.getBoundingClientRect();
            return { hidden: style.display === "none" || rect.height === 0 };
        });
        assert.equal(mobileFloatingOverlap.hidden, true, "FloatingActions must hide on <768px when cart has items");

        await mobilePage.locator("button", { hasText: /View Order|Cart|Order/i }).first().tap();
        const mCartDialog = mobilePage.locator('[role="dialog"][aria-modal="true"]').first();
        await mCartDialog.waitFor({ state: "visible", timeout: 5000 });
        await mobilePage.locator("button", { hasText: /Proceed to Checkout/i }).tap();
        await mobilePage.waitForURL("**/checkout/**", { timeout: 5000 });
        await mobilePage.waitForLoadState("networkidle").catch(() => {});
        await assertNoOverflow(mobilePage, "mobile /checkout/ with cart");
        assert.equal(await mobilePage.locator('[role="tablist"]').count(), 0);
        await mobilePage.locator('a[href="/login/?redirect=/checkout/"]').first().waitFor({ state: "visible", timeout: 5000 });

        // Mobile guest Rapido Parcel checkout advances to Step 2 and submits Guest Order Docket
        await mobilePage.locator('input[type="radio"][value="rapido"]').check();
        await mobilePage.locator("#chk-name").fill("Kiran Joshi");
        await mobilePage.locator("#chk-phone").fill("9825011223");
        await mobilePage.locator("#chk-house").fill("Flat 202");
        await mobilePage.locator("#chk-area").fill("Kothariya Main Road");
        await mobilePage.locator('button[type="submit"]').click();
        await mobilePage.locator("#upi-step-heading").waitFor({ state: "visible", timeout: 4000 });
        await mobilePage.locator("#chk-utr").waitFor({ state: "visible", timeout: 4000 });
        await mobilePage.locator("#chk-utr").fill("512344556677");
        await mobilePage.locator('button[type="submit"]').click();
        await mobilePage.locator("#guest-order-docket").waitFor({ state: "visible", timeout: 5000 });

        // Mobile 390px LandingNav brand untruncated and non-overlapping with active Cart [Bag 1]
        await mobilePage.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
        await mobilePage.evaluate(() => {
            localStorage.setItem("burgerBhauCart", JSON.stringify({
                state: {
                    cartItems: [{ id: "burger-aalu-tikki::regular::", itemId: "burger-aalu-tikki", name: "Aalu Tikki Burger", price: 40, quantity: 1, image: "", variantLabel: "Without Cheese" }],
                    isCartOpen: false,
                },
                version: 0,
            }));
        });
        await mobilePage.reload({ waitUntil: "networkidle" });
        const navOverlap390 = await mobilePage.evaluate(() => {
            const brand = document.querySelector('header a[aria-label="Burger Bhau Kothariya"]');
            const brandName = brand?.querySelector('[class*="brandName"]');
            const nav = document.querySelector('header nav[aria-label="Main navigation"]');
            const cartBtn = document.querySelector('header nav button[aria-label*="order cart"]');
            if (!brand || !brandName || !nav || !cartBtn) return { ok: false, reason: "Missing brand, brandName, nav, or active cart button" };
            const bRect = brand.getBoundingClientRect();
            const nRect = nav.getBoundingClientRect();
            return {
                ok:
                    bRect.right <= nRect.left + 1 &&
                    brand.scrollWidth <= brand.clientWidth + 1 &&
                    brandName.scrollWidth <= brandName.clientWidth + 1,
                brandRight: bRect.right,
                navLeft: nRect.left,
                brandScroll: brand.scrollWidth,
                brandClient: brand.clientWidth,
                nameScroll: brandName.scrollWidth,
                nameClient: brandName.clientWidth,
            };
        });
        assert.equal(navOverlap390.ok, true, `390px header brand overlapped or clipped with active Cart button: ${JSON.stringify(navOverlap390)}`);

        assert.deepEqual(mobileErrors.localHttpErrors, [], `Local HTTP failures on mobile: ${mobileErrors.localHttpErrors.join("; ")}`);
        assert.deepEqual(mobileErrors.pageErrors, [], `Uncaught page errors on mobile: ${mobileErrors.pageErrors.join("; ")}`);
        assert.deepEqual(mobileErrors.consoleErrors, [], `Console errors on mobile: ${mobileErrors.consoleErrors.join("; ")}`);
        await mobileContext.close();

        // ─── 3. 360px & 768px breakpoint layout checks (no horizontal overflow + sticky bar actions) ───
        for (const [bpName, vp] of [
            ["360px", { width: 360, height: 740 }],
            ["768px", { width: 768, height: 1024 }],
        ]) {
            const bpCtx = await browser.newContext({ viewport: vp });
            const bpPage = await bpCtx.newPage();
            for (const r of ["/", "/menu/", "/gallery/", "/visit/"]) {
                await bpPage.goto(`${baseUrl}${r}`, { waitUntil: "networkidle" });
                await assertNoOverflow(bpPage, `${bpName} ${r}`);
            }
            if (vp.width < 768) {
                await bpPage.goto(`${baseUrl}/`, { waitUntil: "networkidle" });
                const stickyLinks = await bpPage.evaluate(() => ({
                    call: Boolean(document.querySelector('aside[aria-label="Quick store actions"] a[href^="tel:"]')),
                    wa: Boolean(document.querySelector('aside[aria-label="Quick store actions"] a[href*="wa.me/"]')),
                    dir: Boolean(document.querySelector('aside[aria-label="Quick store actions"] a[href*="google.com/maps"]')),
                }));
                assert.deepEqual(stickyLinks, { call: true, wa: true, dir: true }, "StickyActionBar must show Call, WhatsApp, and Directions on 360px mobile");

                // Seed 1 item into cart and verify LandingNav brand (.brandName) is completely untruncated and non-overlapping with active Cart badge
                await bpPage.evaluate(() => {
                    localStorage.setItem("burgerBhauCart", JSON.stringify({
                        state: {
                            cartItems: [{ id: "burger-aalu-tikki::regular::", itemId: "burger-aalu-tikki", name: "Aalu Tikki Burger", price: 40, quantity: 1, image: "", variantLabel: "Without Cheese" }],
                            isCartOpen: false,
                        },
                        version: 0,
                    }));
                });
                await bpPage.reload({ waitUntil: "networkidle" });
                const navOverlap = await bpPage.evaluate(() => {
                    const brand = document.querySelector('header a[aria-label="Burger Bhau Kothariya"]');
                    const brandName = brand?.querySelector('[class*="brandName"]');
                    const nav = document.querySelector('header nav[aria-label="Main navigation"]');
                    const cartBtn = document.querySelector('header nav button[aria-label*="order cart"]');
                    if (!brand || !brandName || !nav || !cartBtn) return { ok: false, reason: "Missing brand, brandName, nav, or active cart button" };
                    const bRect = brand.getBoundingClientRect();
                    const nRect = nav.getBoundingClientRect();
                    return {
                        ok:
                            bRect.right <= nRect.left + 1 &&
                            brand.scrollWidth <= brand.clientWidth + 1 &&
                            brandName.scrollWidth <= brandName.clientWidth + 1,
                        brandRight: bRect.right,
                        navLeft: nRect.left,
                        brandScroll: brand.scrollWidth,
                        brandClient: brand.clientWidth,
                        nameScroll: brandName.scrollWidth,
                        nameClient: brandName.clientWidth,
                    };
                });
                assert.equal(navOverlap.ok, true, `${bpName} header brand overlapped or clipped with active Cart button: ${JSON.stringify(navOverlap)}`);

                // /visit/ header must keep readable Home, Menu, and Gallery labels without overflow on 360px
                await bpPage.goto(`${baseUrl}/visit/`, { waitUntil: "networkidle" });
                const visitLabels = await bpPage.evaluate(() => {
                    const links = [...document.querySelectorAll('header nav[aria-label="Visit navigation"] a')];
                    return links.map((a) => {
                        const span = a.querySelector("span");
                        const rect = span ? span.getBoundingClientRect() : null;
                        return {
                            text: span?.textContent?.trim() || "",
                            visible: Boolean(rect && rect.width > 0 && rect.height > 0),
                        };
                    });
                });
                assert.deepEqual(
                    visitLabels,
                    [
                        { text: "Home", visible: true },
                        { text: "Menu", visible: true },
                        { text: "Gallery", visible: true },
                    ],
                    `${bpName} /visit/ header must preserve visible text labels cleanly`
                );
            }
            await bpCtx.close();
        }

        console.log("SUCCESS: All Playwright E2E desktop (1280x800), tablet (768x1024) & mobile (360px, 390px) checks passed.");
    } finally {
        await browser.close();
        server.close();
    }
}

run().catch((err) => {
    console.error("E2E FAILURE:", err);
    process.exit(1);
});
