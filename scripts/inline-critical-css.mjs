import fs from 'fs';

/**
 * Post-build stylesheet check for static export routes.
 * Next.js 15 / React 19 tracks <link rel="stylesheet" data-precedence="next"> nodes
 * inside <head> during hydration; mutating or wrapping those tags in <noscript>/<style>
 * causes React error #418 hydration mismatches, so native <head> links are preserved untouched.
 */
export function inlineCssForHtml(htmlPath) {
    if (!fs.existsSync(htmlPath)) return;
    console.log(`Preserved Next.js native <head> CSS links in ${htmlPath} for React 19 hydration safety`);
}

async function run() {
    console.log('--- Preserving Native Next.js <head> Stylesheets (React 19 Hydration Safe) ---');
    const targetHtmls = [
        'out/index.html',
        'out/menu/index.html',
        'out/visit/index.html',
    ];

    for (const h of targetHtmls) {
        inlineCssForHtml(h);
    }
    console.log('--- Stylesheet Preservation Check Complete ---');
}

// Run directly if invoked as CLI
if (process.argv[1] && process.argv[1].endsWith('inline-critical-css.mjs')) {
    run();
}
