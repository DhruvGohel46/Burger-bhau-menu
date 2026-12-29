const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

// Load environment variables from .env.local if present locally
const envPath = path.join(__dirname, '..', '.env.local');
if (fs.existsSync(envPath)) {
    const envConfig = fs.readFileSync(envPath, 'utf8');
    envConfig.split('\n').forEach((line) => {
        const [key, ...valueParts] = line.split('=');
        if (key && valueParts.length > 0) {
            const val = valueParts.join('=').trim().replace(/^["']|["']$/g, '');
            if (!process.env[key.trim()]) {
                process.env[key.trim()] = val;
            }
        }
    });
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://burgerbhaukothariya.in').replace(/\/+$/, '');

function escapeXml(unsafe) {
    if (!unsafe) return '';
    return unsafe
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

async function generateDynamicSitemap() {
    console.log('Generating dynamic Google Image Sitemap...');
    let galleryImages = [];

    if (SUPABASE_URL && SUPABASE_ANON_KEY) {
        try {
            const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
            const { data, error } = await supabase
                .from('gallery_images')
                .select('*')
                .order('display_order', { ascending: true });

            if (!error && data) {
                galleryImages = data;
            }
        } catch (err) {
            console.error('Sitemap fetch error:', err);
        }
    }

    if (galleryImages.length === 0) {
        galleryImages = [
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785755845724-9qfj409dup6.webp',
                title: 'Cheese Corn Pizza',
                alt_text: 'Cheese Corn Pizza baked on a crisp crust at Burger Bhau Kothariya',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764071092-o7zja35rh2c.webp',
                title: '7 Cheese Pizza',
                alt_text: '7 cheese pizza with extra cheese dollops and crispy crust at Burger Bhau Kothariya',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764166217-rue0h2n1hb.webp',
                title: 'Burger',
                alt_text: 'Crispy veg burger with creamy sauce and fresh vegetables at Burger Bhau Kothariya',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764284462-6ff832o0uis.webp',
                title: 'Veg Loaded Garlic Bread',
                alt_text: 'Veg loaded garlic bread topped with cheese corn and olives at Burger Bhau',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764343201-n3ze7da4uq.webp',
                title: 'Veg Pizza',
                alt_text: 'Loaded veg pizza topped with mayo drizzle chili flakes and corn at Burger Bhau Kothariya',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764524698-hjvupc4xpbl.webp',
                title: 'Cheese Garlic Bread',
                alt_text: 'Toasted cheese garlic bread slices served with tangy red dip at Burger Bhau Kothariya',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764909473-gk6tv8a9hj9.webp',
                title: 'Loaded French Fries',
                alt_text: 'Crispy loaded French fries drizzled with mayonnaise and cheese sauce at Burger Bhau Rajkot',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785773932224-kwyr2wthj9s.webp',
                title: 'Grand Opening Crowd at Burger Bhau Kothariya',
                alt_text: 'Excited crowd gathering at the grand opening of Burger Bhau fast food outlet in Kothariya Rajkot',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774033553-4kyddaezbtk.webp',
                title: 'Burger Bhau Outlet Storefront',
                alt_text: 'Front view of Burger Bhau fast food shop in Kothariya Rajkot',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774125952-sn4m6jq0doc.webp',
                title: 'Burger Bhau Grand Opening Celebration',
                alt_text: 'Customers enjoying fast food during opening day at Burger Bhau Kothariya Rajkot',
            },
            {
                public_url: 'https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774219743-x08gd3x8gm.webp',
                title: 'Bhau Building Exterior View',
                alt_text: 'Exterior commercial view of Burger Bhau outlet located near Axis Bank on Rolex Road Rajkot',
            },
        ];
    }

    const imageBlocks = galleryImages.map((img) => {
        const fullUrl = img.public_url.startsWith('http')
            ? img.public_url
            : `${SITE_URL}${img.public_url}`;

        return `    <image:image>
      <image:loc>${escapeXml(fullUrl)}</image:loc>
      <image:title>${escapeXml(img.title)}</image:title>
      <image:caption>${escapeXml(img.alt_text || img.caption || img.title)}</image:caption>
    </image:image>`;
    }).join('\n');

    const buildDate = new Date().toISOString().split('T')[0];

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
  <url>
    <loc>${SITE_URL}/</loc>
    <lastmod>${buildDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>1.0</priority>
    <image:image>
      <image:loc>${SITE_URL}/hero.webp</image:loc>
      <image:title>Burger Bhau Outlet Storefront in Kothariya, Rajkot</image:title>
      <image:caption>Burger Bhau storefront and freshly prepared handcrafted food in Kothariya, Rajkot</image:caption>
    </image:image>
    <image:image>
      <image:loc>${SITE_URL}/og-image.jpg</image:loc>
      <image:title>Burger Bhau Kothariya Official Card</image:title>
      <image:caption>Burger Bhau pure vegetarian fast food restaurant in Kothariya, Rajkot</image:caption>
    </image:image>
    <image:image>
      <image:loc>${SITE_URL}/logo-square.png</image:loc>
      <image:title>Burger Bhau Official Logo</image:title>
      <image:caption>Burger Bhau brand logo</image:caption>
    </image:image>
  </url>
  <url>
    <loc>${SITE_URL}/menu/</loc>
    <lastmod>${buildDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/burgers-in-rajkot/</loc>
    <lastmod>${buildDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/pizza-in-rajkot/</loc>
    <lastmod>${buildDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/pure-veg-fast-food-rajkot/</loc>
    <lastmod>${buildDate}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.9</priority>
  </url>
  <url>
    <loc>${SITE_URL}/visit/</loc>
    <lastmod>${buildDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.8</priority>
  </url>
  <url>
    <loc>${SITE_URL}/gallery/</loc>
    <lastmod>${buildDate}</lastmod>
    <changefreq>daily</changefreq>
    <priority>0.9</priority>
${imageBlocks ? imageBlocks + '\n' : ''}  </url>
</urlset>
`;

    const outputPath = path.join(__dirname, '..', 'public', 'sitemap.xml');
    fs.writeFileSync(outputPath, xml, 'utf8');
    console.log(`Dynamic Google Image Sitemap generated successfully at public/sitemap.xml (${galleryImages.length} images).`);
}

generateDynamicSitemap().catch(console.error);
