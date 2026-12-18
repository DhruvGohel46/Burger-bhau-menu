import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, "../..");
const OUT_DIR = path.join(REPO_ROOT, "out");
const APP_DIR = path.join(REPO_ROOT, "app");
const PUBLIC_DIR = path.join(REPO_ROOT, "public");

const CUSTOMER_HTML_FILES = [
    "index.html",
    "menu/index.html",
    "checkout/index.html",
    "gallery/index.html",
    "visit/index.html",
    "login/index.html",
    "register/index.html",
    "profile/index.html",
    "orders/index.html",
    "404.html",
];

const CRITICAL_CSS_HTML_FILES = [
    "index.html",
    "menu/index.html",
    "visit/index.html",
];

function stripScriptsStylesAndSvgs(html) {
    return html
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
        .replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, " ");
}

function stripScriptsOnly(html) {
    return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ");
}

function findDisallowedEmoji(text) {
    for (const ch of text) {
        if (/\p{Extended_Pictographic}/u.test(ch) && !/^[©®™]$/.test(ch)) {
            return ch;
        }
    }
    return null;
}

function walkCustomerFiles(dir, predicate, results = []) {
    if (!fs.existsSync(dir)) return results;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        const rel = path.relative(REPO_ROOT, full).replace(/\\/g, "/");
        if (rel === "app/admin" || rel.startsWith("app/admin/")) {
            continue;
        }
        if (entry.isDirectory()) {
            walkCustomerFiles(full, predicate, results);
        } else if (entry.isFile() && predicate(rel)) {
            results.push({ full, rel });
        }
    }
    return results;
}

describe("Static HTML/CSS/Asset Anti-Slop Audit (Customer Routes Only)", () => {
    it("all expected customer static HTML exports exist in out/", () => {
        for (const rel of CUSTOMER_HTML_FILES) {
            const full = path.join(OUT_DIR, rel);
            assert.ok(fs.existsSync(full), `Missing static export HTML: out/${rel}`);
        }
    });

    it("contains zero raw emojis in rendered customer HTML", () => {
        for (const rel of CUSTOMER_HTML_FILES) {
            const html = fs.readFileSync(path.join(OUT_DIR, rel), "utf8");
            const visibleHtml = stripScriptsStylesAndSvgs(html);
            const visibleText = visibleHtml.replace(/<[^>]+>/g, " ");
            const emojiInText = findDisallowedEmoji(visibleText);
            assert.equal(
                emojiInText,
                null,
                `Found raw emoji "${emojiInText}" in rendered text of out/${rel}`
            );

            const emojiInMarkup = findDisallowedEmoji(visibleHtml);
            assert.equal(
                emojiInMarkup,
                null,
                `Found raw emoji "${emojiInMarkup}" in HTML attributes/markup of out/${rel}`
            );
        }
    });

    it("has zero backdrop-filter, transition: all, dark-glass hexes, or legacy admin aliases in customer CSS/TSX/critical CSS", () => {
        const customerCssModules = walkCustomerFiles(APP_DIR, (rel) => rel.endsWith(".module.css"));
        assert.ok(customerCssModules.length > 0, "Expected customer CSS modules under app/");

        const forbiddenHexRe = /#(?:0c0a09|ff9f1c|ff8c00|25d366)\b/i;
        const legacyAliasRe = /--(?:accent-glow|font-playfair|font-jakarta)\b/;

        for (const { full, rel } of customerCssModules) {
            const css = fs.readFileSync(full, "utf8");
            assert.equal(/backdrop-filter\s*:/i.test(css), false, `Forbidden backdrop-filter in ${rel}`);
            assert.equal(/transition\s*:\s*all\b/i.test(css), false, `Forbidden transition: all in ${rel}`);
            assert.equal(forbiddenHexRe.test(css), false, `Forbidden dark-glass/neon hex in ${rel}`);
            assert.equal(legacyAliasRe.test(css), false, `Forbidden legacy admin alias in ${rel}`);
        }

        const customerTsx = walkCustomerFiles(APP_DIR, (rel) => rel.endsWith(".tsx"));
        for (const { full, rel } of customerTsx) {
            const tsx = fs.readFileSync(full, "utf8");
            assert.equal(forbiddenHexRe.test(tsx), false, `Forbidden dark-glass/neon hex in ${rel}`);
            assert.equal(legacyAliasRe.test(tsx), false, `Forbidden legacy admin alias in ${rel}`);
            assert.equal(/backdropFilter\s*:/i.test(tsx), false, `Forbidden inline backdropFilter in ${rel}`);
        }

        for (const rel of CRITICAL_CSS_HTML_FILES) {
            const html = fs.readFileSync(path.join(OUT_DIR, rel), "utf8");
            const cssPayloads = [];

            const critMatch = html.match(/<style\s+id="__bb_critical_css"[^>]*>([\s\S]*?)<\/style>/i);
            if (critMatch) {
                cssPayloads.push(critMatch[1]);
            }

            const linkMatches = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/gi)];
            for (const m of linkMatches) {
                const href = m[1];
                if (!href.startsWith("/")) continue;
                const cssPath = path.join(OUT_DIR, href.split(/[?#]/)[0].slice(1));
                assert.ok(fs.existsSync(cssPath), `Missing linked stylesheet ${href} in out/${rel}`);
                cssPayloads.push(fs.readFileSync(cssPath, "utf8"));
            }

            assert.ok(cssPayloads.length > 0, `Expected stylesheet links or inlined CSS in out/${rel}`);
            const combinedCss = cssPayloads.join("\n");
            assert.equal(/backdrop-filter\s*:/i.test(combinedCss), false, `Forbidden backdrop-filter in linked/inlined CSS of out/${rel}`);
            assert.equal(/transition\s*:\s*all\b/i.test(combinedCss), false, `Forbidden transition: all in linked/inlined CSS of out/${rel}`);
            assert.equal(forbiddenHexRe.test(combinedCss), false, `Forbidden hex in linked/inlined CSS of out/${rel}`);
            assert.equal(/var\(--(?:accent-glow|font-playfair|font-jakarta)\b/.test(combinedCss), false, `Forbidden legacy admin alias usage in linked/inlined CSS of out/${rel}`);
        }

        for (const rel of CUSTOMER_HTML_FILES) {
            const html = fs.readFileSync(path.join(OUT_DIR, rel), "utf8");
            const noScripts = stripScriptsOnly(html);
            assert.equal(forbiddenHexRe.test(noScripts), false, `Forbidden dark-glass/neon hex in out/${rel}`);
        }
    });

    it("defines Vintage Irani Cafe tokens and removes .dark block in app/globals.css", () => {
        const globalsCss = fs.readFileSync(path.join(APP_DIR, "globals.css"), "utf8");
        assert.equal(/(^|\n)\s*\.dark\s*\{/.test(globalsCss), false, "app/globals.css must not contain a .dark override block");
        for (const token of [
            "--bg:",
            "--card:",
            "--accent:",
            "--accent-ink:",
            "--brass-on-board:",
            "--cafe-green:",
            "--muted-2:",
        ]) {
            assert.ok(globalsCss.includes(token), `Missing token ${token} in app/globals.css`);
        }
    });

    it("resolves every local <img src='/...'> in customer out/ HTML to an asset under 150KB", () => {
        for (const rel of CUSTOMER_HTML_FILES) {
            const html = stripScriptsStylesAndSvgs(fs.readFileSync(path.join(OUT_DIR, rel), "utf8"));
            const imgTags = [...html.matchAll(/<img\b[^>]*>/gi)];

            for (const match of imgTags) {
                const tag = match[0];
                const srcMatch = tag.match(/\bsrc=["']([^"']+)["']/i);
                if (!srcMatch) continue;
                const src = srcMatch[1];
                if (!src.startsWith("/") || src.startsWith("//")) continue;

                const cleanPath = src.split(/[?#]/)[0].slice(1);
                const outAsset = path.join(OUT_DIR, cleanPath);
                const publicAsset = path.join(PUBLIC_DIR, cleanPath);
                const resolved = fs.existsSync(outAsset)
                    ? outAsset
                    : fs.existsSync(publicAsset)
                        ? publicAsset
                        : null;

                assert.ok(resolved, `Broken local <img src="${src}"> in out/${rel}`);
                const size = fs.statSync(resolved).size;
                assert.ok(
                    size < 150 * 1024,
                    `Image ${src} referenced in out/${rel} exceeds 150KB (${(size / 1024).toFixed(1)}KB)`
                );
            }
        }
    });

    it("enforces sequential heading hierarchy (single h1, no skipped levels) on customer out/ HTML", () => {
        for (const rel of CUSTOMER_HTML_FILES) {
            const html = stripScriptsStylesAndSvgs(fs.readFileSync(path.join(OUT_DIR, rel), "utf8"));
            const headings = [...html.matchAll(/<h([1-6])\b[^>]*>/gi)].map((m) => Number(m[1]));

            assert.ok(headings.length > 0, `No headings found in out/${rel}`);
            const h1Count = headings.filter((lvl) => lvl === 1).length;
            assert.equal(h1Count, 1, `Expected exactly 1 <h1> in out/${rel}, found ${h1Count} (levels: ${headings.join(",")})`);
            assert.equal(headings[0], 1, `First heading in out/${rel} must be <h1>, got <h${headings[0]}>`);

            for (let i = 1; i < headings.length; i++) {
                const prev = headings[i - 1];
                const curr = headings[i];
                assert.ok(
                    curr <= prev + 1,
                    `Skipped heading level in out/${rel}: <h${prev}> followed by <h${curr}> (sequence: ${headings.join(" -> ")})`
                );
            }
        }
    });
});
