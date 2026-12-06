import type { Metadata } from 'next';
import { SITE_URL } from "@/lib/siteConfig";
import { getDynamicGalleryImages } from "@/app/data/galleryData";
import { buildCompactLocalBusinessJsonLd } from "@/lib/restaurantSchema";
import GalleryClient from "@/app/components/GalleryClient";

export const metadata: Metadata = {
    title: {
        absolute: "Photo Gallery | Burger Bhau Kothariya, Rajkot",
    },
    description: "Browse real photos of our storefront counter, pure veg burgers, 7-inch pizzas, loaded fries & garlic bread at Burger Bhau Kothariya in Rajkot.",
    alternates: {
        canonical: `${SITE_URL}/gallery/`,
    },
    openGraph: {
        title: "Photo Gallery | Burger Bhau Kothariya, Rajkot",
        description: "Browse real storefront and pure veg food photography from Burger Bhau Kothariya on Rolex Road, Rajkot.",
        url: `${SITE_URL}/gallery/`,
        type: "website",
        locale: "en_IN",
        images: [
            {
                url: "/hero.webp",
                width: 900,
                height: 1040,
                alt: "Burger Bhau Kothariya storefront and gallery",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Photo Gallery | Burger Bhau Kothariya, Rajkot",
        description: "Browse real storefront and pure veg food photography from Burger Bhau Kothariya, Rajkot.",
        images: ["/hero.webp"],
    },
};

export default async function GalleryPage() {
    const images = await getDynamicGalleryImages();
    const localBusinessJsonLd = buildCompactLocalBusinessJsonLd();

    const imageListJsonLd = images.map((img) => ({
        "@context": "https://schema.org",
        "@type": "ImageObject",
        "contentUrl": img.public_url.startsWith("http") ? img.public_url : `${SITE_URL}${img.public_url}`,
        "name": img.title,
        "description": img.alt_text || img.caption || img.title,
        "representativeOfPage": false,
    }));

    return (
        <>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(localBusinessJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(imageListJsonLd) }}
            />
            <GalleryClient initialImages={images} />
        </>
    );
}
