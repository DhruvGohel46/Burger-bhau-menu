import type { Metadata } from "next";
import { getDynamicCategories, getDynamicMenuItems } from "@/app/data/menu";
import { getDynamicGalleryImages } from "@/app/data/galleryData";
import { buildRestaurantJsonLd, buildFaqJsonLd, buildWebSiteJsonLd } from "@/lib/restaurantSchema";
import storedReviews from "@/public/data/reviews.json";
import { GoogleReviewsData } from "@/lib/types";
import LandingNav from "@/app/components/landing/LandingNav";
import HeroSection from "@/app/components/landing/HeroSection";
import BhauNiKahani from "@/app/components/landing/BhauNiKahani";
import InstagramSection from "@/app/components/landing/InstagramSection";
import FoodShowcaseSections from "@/app/components/landing/FoodShowcaseSections";
import ReviewsSection from "@/app/components/landing/ReviewsSection";
import FindUsSection from "@/app/components/landing/FindUsSection";
import FaqSection from "@/app/components/landing/FaqSection";
import LandingFooter from "@/app/components/landing/LandingFooter";
import StickyActionBar from "@/app/components/StickyActionBar";
import FloatingCartBar from "@/app/components/FloatingCartBar";
import CartDrawer from "@/app/components/CartDrawer";
import GlobalItemPreview from "@/app/components/GlobalItemPreview";

export const metadata: Metadata = {
    title: {
        absolute: "Burger Bhau Kothariya | Pure Veg Burgers, Pizza in Rajkot",
    },
    description:
        "100% pure veg burgers, 7-inch pizzas, loaded fries & sandwiches in Kothariya, Rajkot. Open daily 11 AM to 11 PM. Order on WhatsApp, call or pick up.",
    alternates: {
        canonical: "https://burgerbhaukothariya.in/",
    },
    openGraph: {
        title: "Burger Bhau Kothariya | Pure Veg Burgers, Pizza in Rajkot",
        description:
            "100% pure veg burgers, 7-inch pizzas, loaded fries & sandwiches in Kothariya, Rajkot. Open daily 11 AM to 11 PM. Order on WhatsApp, call or pick up.",
        url: "https://burgerbhaukothariya.in/",
        type: "website",
        locale: "en_IN",
        images: [
            {
                url: "/og-image.jpg",
                width: 1200,
                height: 630,
                alt: "Burger Bhau Kothariya | Pure Veg Burgers, Pizza in Rajkot",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Burger Bhau Kothariya | Pure Veg Burgers, Pizza in Rajkot",
        description:
            "100% pure veg burgers, 7-inch pizzas, loaded fries & sandwiches in Kothariya, Rajkot. Open daily 11 AM to 11 PM. Order on WhatsApp, call or pick up.",
        images: ["/og-image.jpg"],
    },
};

export default async function HomePage() {
    const [categories, items, galleryImages] = await Promise.all([
        getDynamicCategories(),
        getDynamicMenuItems(),
        getDynamicGalleryImages(),
    ]);
    const restaurantJsonLd = buildRestaurantJsonLd(categories, items);
    const webSiteJsonLd = buildWebSiteJsonLd();
    const faqJsonLd = buildFaqJsonLd();

    return (
        <>
            <link
                rel="preload"
                as="image"
                type="image/webp"
                imageSrcSet="/hero-400.webp 400w, /hero-600.webp 600w, /hero-800.webp 800w, /hero-1200.webp 1200w"
                imageSizes="(max-width: 768px) 86vw, 460px"
                fetchPriority="high"
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
            />
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
            />
            <LandingNav />
            <main>
                <HeroSection />
                <FoodShowcaseSections items={items} />
                <BhauNiKahani items={items} />
                <InstagramSection galleryImages={galleryImages} />
                <ReviewsSection initialData={storedReviews as unknown as GoogleReviewsData} />
                <FindUsSection />
                <FaqSection />
            </main>
            <LandingFooter />
            <StickyActionBar />
            <FloatingCartBar />
            <CartDrawer />
            <GlobalItemPreview />
        </>
    );
}
