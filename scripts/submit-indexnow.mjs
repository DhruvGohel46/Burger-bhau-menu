#!/usr/bin/env node
/**
 * Post-deploy IndexNow submission for Burger Bhau Kothariya.
 * Only submits on production builds/deploys (CONTEXT === "production" or --force).
 * Failures are logged gracefully so builds never fail when offline.
 */

import fs from "node:fs";
import path from "node:path";

const HOST = "burgerbhaukothariya.in";
const INDEXNOW_KEY = "b677f9c9523428901a8f124645e77126";
const SITEMAP_PATH = path.resolve("public/sitemap.xml");
const KEY_LOCATION = `https://${HOST}/${INDEXNOW_KEY}.txt`;

async function submitIndexNow() {
    const isProductionDeploy =
        process.env.CONTEXT === "production" || process.argv.includes("--force");

    if (!isProductionDeploy) {
        console.log("IndexNow: Skipping submission (runs only when CONTEXT=production).");
        return;
    }

    if (!fs.existsSync(SITEMAP_PATH)) {
        console.warn("IndexNow: public/sitemap.xml not found, skipping.");
        return;
    }

    const xml = fs.readFileSync(SITEMAP_PATH, "utf8");
    const urlMatches = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
    const urlList = Array.from(new Set(urlMatches)).filter((u) => u.startsWith(`https://${HOST}`));

    if (urlList.length === 0) {
        console.warn("IndexNow: No URLs found in sitemap.xml.");
        return;
    }

    try {
        const res = await fetch("https://api.indexnow.org/indexnow", {
            method: "POST",
            headers: { "Content-Type": "application/json; charset=utf-8" },
            body: JSON.stringify({
                host: HOST,
                key: INDEXNOW_KEY,
                keyLocation: KEY_LOCATION,
                urlList,
            }),
        });

        console.log(`IndexNow response: HTTP ${res.status} (${urlList.length} URLs submitted).`);
    } catch (err) {
        console.warn("IndexNow submission skipped due to network error:", err?.message || err);
    }
}

submitIndexNow();
