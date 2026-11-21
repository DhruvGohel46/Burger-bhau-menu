import fs from 'fs';
import path from 'path';
import sharp from 'sharp';

// Directory to store original master files outside of deployed public/
const ORIGINALS_DIR = path.resolve('src-assets');
if (!fs.existsSync(ORIGINALS_DIR)) {
    fs.mkdirSync(ORIGINALS_DIR, { recursive: true });
}

async function optimizeAll() {
    console.log('--- Starting Image Optimization Pipeline ---');
    let originalTotalSize = 0;
    let newTotalSize = 0;

    // 1. Preserve original hero if not already saved
    const origHeroJpg = path.join(ORIGINALS_DIR, 'hero-master.jpg');
    if (!fs.existsSync(origHeroJpg) && fs.existsSync('public/hero.jpg')) {
        fs.copyFileSync('public/hero.jpg', origHeroJpg);
    }
    const heroSource = fs.existsSync(origHeroJpg) ? origHeroJpg : 'public/hero.jpg';

    // 2. Preserve original logo if not already saved
    const origLogo = path.join(ORIGINALS_DIR, 'logo-master.webp');
    if (!fs.existsSync(origLogo) && fs.existsSync('public/BURGER-BHAU-logo.webp')) {
        fs.copyFileSync('public/BURGER-BHAU-logo.webp', origLogo);
    }
    const logoSource = fs.existsSync(origLogo) ? origLogo : 'public/BURGER-BHAU-logo.webp';

    // 3. Generate Hero Responsive Variants
    console.log('Generating Hero responsive images (AVIF + WebP + JPEG)...');
    const heroSizes = [
        { width: 400, suffix: '-400' },
        { width: 600, suffix: '-600' },
        { width: 800, suffix: '-800' },
        { width: 1200, suffix: '-1200' },
    ];

    for (const size of heroSizes) {
        // WebP
        await sharp(heroSource)
            .resize({ width: size.width, withoutEnlargement: true })
            .webp({ quality: 80, effort: 6 })
            .toFile(`public/hero${size.suffix}.webp`);

        // AVIF
        await sharp(heroSource)
            .resize({ width: size.width, withoutEnlargement: true })
            .avif({ quality: 75, effort: 6 })
            .toFile(`public/hero${size.suffix}.avif`);
    }

    // Default hero.webp (1200px max)
    await sharp(heroSource)
        .resize({ width: 1200, withoutEnlargement: true })
        .webp({ quality: 80, effort: 6 })
        .toFile('public/hero.webp');

    // Default hero.jpg (optimized progressive JPEG fallback, ~40KB instead of 1.67MB PNG!)
    await sharp(heroSource)
        .resize({ width: 1200, withoutEnlargement: true })
        .jpeg({ quality: 78, progressive: true, mozjpeg: true })
        .toFile('public/hero.jpg');

    // 4. Generate Logo Responsive Variants
    console.log('Generating Logo responsive images...');
    const logoSizes = [
        { width: 72, name: 'logo-36' },   // 2x for 36x36
        { width: 96, name: 'logo-48' },   // 2x for 48x48
        { width: 240, name: 'logo-120' }, // 2x for 120px fallback
    ];

    for (const s of logoSizes) {
        await sharp(logoSource)
            .resize({ width: s.width, withoutEnlargement: true })
            .webp({ quality: 80, effort: 6 })
            .toFile(`public/${s.name}.webp`);

        await sharp(logoSource)
            .resize({ width: s.width, withoutEnlargement: true })
            .avif({ quality: 75, effort: 6 })
            .toFile(`public/${s.name}.avif`);
    }

    // Recompress default BURGER-BHAU-logo.webp at quality 80
    await sharp(logoSource)
        .webp({ quality: 80, effort: 6 })
        .toFile('public/BURGER-BHAU-logo.webp');

    // 5. Optimize Icons and PNGs
    console.log('Optimizing PNG icons...');
    const pngIcons = [
        'apple-touch-icon.png',
        'icon-48x48.png',
        'icon-96x96.png',
        'icon-144x144.png',
        'icon-192x192.png',
        'icon-512x512.png',
        'logo-square.png'
    ];

    for (const icon of pngIcons) {
        const filePath = `public/${icon}`;
        if (fs.existsSync(filePath)) {
            const tempOut = `public/_temp_${icon}`;
            await sharp(filePath)
                .png({ compressionLevel: 9, palette: true })
                .toFile(tempOut);
            fs.renameSync(tempOut, filePath);
        }
    }

    // Also create WebP version of logo-square
    if (fs.existsSync('public/logo-square.png')) {
        await sharp('public/logo-square.png')
            .webp({ quality: 80 })
            .toFile('public/logo-square.webp');
    }

    // 6. Optimize og-image.jpg
    if (fs.existsSync('public/og-image.jpg')) {
        const tempOg = 'public/_temp_og.jpg';
        await sharp('public/og-image.jpg')
            .jpeg({ quality: 80, progressive: true, mozjpeg: true })
            .toFile(tempOg);
        fs.renameSync(tempOg, 'public/og-image.jpg');
    }

    // 7. Optimize Product Images (Downloads remote Supabase images at build time into responsive local WebP/AVIF)
    await optimizeProductImages();

    console.log('--- Image Optimization Finished ---');
}

async function optimizeProductImages() {
    console.log('Optimizing product images for fast local delivery...');
    const productsDir = 'public/products';
    const cacheDir = 'src-assets/products';
    if (!fs.existsSync(productsDir)) fs.mkdirSync(productsDir, { recursive: true });
    if (!fs.existsSync(cacheDir)) fs.mkdirSync(cacheDir, { recursive: true });

    let products = [];
    try {
        let envFile = '';
        if (fs.existsSync('.env.local')) envFile = fs.readFileSync('.env.local', 'utf8');
        else if (fs.existsSync('.env')) envFile = fs.readFileSync('.env', 'utf8');

        const urlMatch = envFile.match(/NEXT_PUBLIC_SUPABASE_URL=(.*)/);
        const keyMatch = envFile.match(/NEXT_PUBLIC_SUPABASE_ANON_KEY=(.*)/);

        if (urlMatch && keyMatch) {
            const { createClient } = await import('@supabase/supabase-js');
            const supabase = createClient(urlMatch[1].trim(), keyMatch[1].trim());
            const { data } = await supabase.from('products').select('id, name, image');
            if (data && data.length > 0) {
                products = data.filter(p => p.image && typeof p.image === 'string' && p.image.startsWith('http'));
            }
        }
    } catch (e) {
        console.warn('Could not query Supabase for product images:', e.message);
    }

    if (products.length === 0) {
        products = [
            { id: 'pizza-cheese-burst', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1794996325331-9p51041j5wu.webp' },
            { id: 'sandwich-indori-jumbo', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793974167351-f0togtempm.webp' },
            { id: 'burger-tandoori-tadka', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793519641142-48m37u1zne.webp' },
            { id: 'fries-loaded', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793885146495-s75ug7bdjvd.webp' },
            { id: 'burger-bhau-special', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793884310915-cipnf0t1t5.webp' },
            { id: 'burger-korean', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793870552155-5xqcpvterl3.webp' },
            { id: 'burger-african-peri-peri', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1793882911843-i2bhyb1bdec.webp' },
            { id: 'burger-aalu-tikki', image: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/products/1792924466025-jfucb38vq7d.webp' },
        ];
    }

    let optimizedCount = 0;
    for (const p of products) {
        const cachedPath = path.join(cacheDir, `${p.id}.webp`);
        let buffer;
        if (fs.existsSync(cachedPath)) {
            buffer = fs.readFileSync(cachedPath);
        } else {
            try {
                const res = await fetch(p.image);
                if (res.ok) {
                    const arr = await res.arrayBuffer();
                    buffer = Buffer.from(arr);
                    fs.writeFileSync(cachedPath, buffer);
                }
            } catch (err) {
                console.warn(`Failed to download ${p.name || p.id}:`, err.message);
                continue;
            }
        }

        if (buffer) {
            try {
                // Generate 400x300 (card size on mobile / tablet)
                await sharp(buffer)
                    .resize(400, 300, { fit: 'cover' })
                    .webp({ quality: 78, effort: 6 })
                    .toFile(path.join(productsDir, `${p.id}-400.webp`));

                await sharp(buffer)
                    .resize(400, 300, { fit: 'cover' })
                    .avif({ quality: 72, effort: 6 })
                    .toFile(path.join(productsDir, `${p.id}-400.avif`));

                // Generate 600x450 (high-res retina size)
                await sharp(buffer)
                    .resize(600, 450, { fit: 'cover' })
                    .webp({ quality: 78, effort: 6 })
                    .toFile(path.join(productsDir, `${p.id}-600.webp`));

                await sharp(buffer)
                    .resize(600, 450, { fit: 'cover' })
                    .avif({ quality: 72, effort: 6 })
                    .toFile(path.join(productsDir, `${p.id}-600.avif`));

                optimizedCount++;
            } catch (sharpErr) {
                console.warn(`Failed to process ${p.id}:`, sharpErr.message);
            }
        }
    }
    console.log(`Optimized ${optimizedCount} product images into public/products/`);
}

optimizeAll().catch(err => {
    console.error('Image optimization failed:', err);
    process.exit(1);
});
