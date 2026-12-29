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
import OrderWaysSection from "@/app/components/OrderWaysSection";
import GujaratiIntroSection from "@/app/components/landing/GujaratiIntroSection";
import FaqSection from "@/app/components/landing/FaqSection";
import LandingFooter from "@/app/components/landing/LandingFooter";
import StickyActionBar from "@/app/components/StickyActionBar";
import FloatingCartBar from "@/app/components/FloatingCartBar";
import CartDrawer from "@/app/components/CartDrawer";
import GlobalItemPreview from "@/app/components/GlobalItemPreview";

export const metadata: Metadata = {
    title: {
        absolute: "Burger Bhau Kothariya | Pure Veg, Rolex Road, Rajkot",
    },
    description:
        "100% Pure Veg burgers, 7-inch pizzas & fast food on Rolex Road, Kothariya, Rajkot. Open daily 11 AM–11 PM. Pickup, Swiggy & 3 km delivery.",
    alternates: {
        canonical: "https://burgerbhaukothariya.in/",
    },
    openGraph: {
        title: "Burger Bhau Kothariya | Pure Veg, Rolex Road, Rajkot",
        description:
            "100% Pure Veg burgers, 7-inch pizzas & fast food on Rolex Road, Kothariya, Rajkot. Open daily 11 AM–11 PM. Pickup, Swiggy & 3 km delivery.",
        url: "https://burgerbhaukothariya.in/",
        type: "website",
        locale: "en_IN",
        images: [
            {
                url: "/og-image.jpg",
                width: 1200,
                height: 630,
                alt: "Burger Bhau Kothariya | Pure Veg, Rolex Road, Rajkot",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Burger Bhau Kothariya | Pure Veg, Rolex Road, Rajkot",
        description:
            "100% Pure Veg burgers, 7-inch pizzas & fast food on Rolex Road, Kothariya, Rajkot. Open daily 11 AM–11 PM. Pickup, Swiggy & 3 km delivery.",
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
    const faqJsonLd = buildFaqJsonLd(items);

    return (
        <>
            <link
                rel="preload"
                as="image"
                type="image/webp"
                media="(min-width: 768px)"
                href="/shop-hero-desktop.webp"
                fetchPriority="high"
            />
            <link
                rel="preload"
                as="image"
                type="image/webp"
                media="(max-width: 767px)"
                href="/shop-hero-mobile.webp"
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
                <GujaratiIntroSection />
                <FindUsSection itemCount={items.length} />
                <OrderWaysSection compact />
                <FaqSection items={items} />
            </main>
            <LandingFooter />
            <StickyActionBar />
            <FloatingCartBar />
            <CartDrawer />
            <GlobalItemPreview />
        </>
    );
}
