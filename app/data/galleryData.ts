import { supabase } from "@/lib/supabase";
import { GalleryImage } from "@/lib/types";

// Real food and storefront photography uploaded to Burger Bhau Supabase Storage
export const fallbackGalleryImages: GalleryImage[] = [
    {
        id: "gallery-cheese-corn-pizza",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785755845724-9qfj409dup6.webp",
        category: "food",
        title: "Cheese Corn Pizza",
        alt_text: "Cheese Corn Pizza baked on a crisp crust with sweet corn and melted cheese at Burger Bhau Kothariya",
        caption: "Cheese, sweet corn, and crispy crust prepared fresh on order",
        display_order: 1,
        is_featured: true,
    },
    {
        id: "gallery-7-cheese-pizza",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764071092-o7zja35rh2c.webp",
        category: "food",
        title: "7 Cheese Pizza",
        alt_text: "7 cheese pizza with extra cheese dollops and crispy crust at Burger Bhau Kothariya",
        caption: "Seven-cheese blend with rich cheese dollops on a crisp 7-inch base",
        display_order: 2,
        is_featured: true,
    },
    {
        id: "gallery-veg-burger",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764166217-rue0h2n1hb.webp",
        category: "food",
        title: "Signature Veg Burger",
        alt_text: "Crispy veg burger with creamy sauce and fresh vegetables at Burger Bhau Kothariya",
        caption: "Crispy veg patty layered with fresh vegetables and house sauce",
        display_order: 3,
        is_featured: true,
    },
    {
        id: "gallery-veg-loaded-garlic-bread",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764284462-6ff832o0uis.webp",
        category: "food",
        title: "Veg Loaded Garlic Bread",
        alt_text: "Veg loaded garlic bread topped with cheese, corn and olives at Burger Bhau",
        caption: "Toasted garlic bread loaded with sweet corn, olives, and cheese",
        display_order: 4,
        is_featured: true,
    },
    {
        id: "gallery-veg-pizza",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764343201-n3ze7da4uq.webp",
        category: "food",
        title: "Veg Pizza",
        alt_text: "Loaded veg pizza topped with mayo drizzle, chili flakes and corn at Burger Bhau Kothariya",
        caption: "Loaded veg pizza finished with house drizzle, corn, and herbs",
        display_order: 5,
        is_featured: false,
    },
    {
        id: "gallery-cheese-garlic-bread",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764524698-hjvupc4xpbl.webp",
        category: "food",
        title: "Cheese Garlic Bread",
        alt_text: "Toasted cheese garlic bread slices served with tangy red dip at Burger Bhau Kothariya",
        caption: "Golden toasted garlic bread slices served with house red dip",
        display_order: 6,
        is_featured: false,
    },
    {
        id: "gallery-loaded-fries",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785764909473-gk6tv8a9hj9.webp",
        category: "food",
        title: "Loaded French Fries",
        alt_text: "Crispy loaded French fries drizzled with mayonnaise and cheese sauce at Burger Bhau Rajkot",
        caption: "Crispy crinkle fries layered with cheese sauce and creamy dressing",
        display_order: 7,
        is_featured: true,
    },
    {
        id: "gallery-storefront",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774033553-4kyddaezbtk.webp",
        category: "shop",
        title: "Burger Bhau Outlet Storefront",
        alt_text: "Front view of Burger Bhau fast food shop in Kothariya Rajkot",
        caption: "Burger Bhau outlet counter on Rolex Road, Kothariya, Rajkot",
        display_order: 8,
        is_featured: true,
    },
    {
        id: "gallery-building-exterior",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774219743-x08gd3x8gm.webp",
        category: "shop",
        title: "Surbhi Possible 3 Exterior View",
        alt_text: "Exterior commercial view of Burger Bhau outlet located near Axis Bank on Rolex Road Rajkot",
        caption: "Located besides Axis Bank at Surbhi Possible 3, Rolex Road",
        display_order: 9,
        is_featured: false,
    },
    {
        id: "gallery-opening-crowd",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785773932224-kwyr2wthj9s.webp",
        category: "event",
        title: "Grand Opening Crowd at Kothariya",
        alt_text: "Crowds gathering at the grand opening of Burger Bhau fast food outlet in Kothariya Rajkot",
        caption: "Neighborhood turnout during the opening evening in Kothariya",
        display_order: 10,
        is_featured: false,
    },
    {
        id: "gallery-opening-celebration",
        public_url: "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/gallery/1785774125952-sn4m6jq0doc.webp",
        category: "event",
        title: "Opening Day Service",
        alt_text: "Customers enjoying fast food during opening day at Burger Bhau Kothariya Rajkot",
        caption: "Fresh orders served hot across the counter on opening day",
        display_order: 11,
        is_featured: false,
    },
    {
        id: "gallery-hero-burger",
        public_url: "/counter-burger.webp",
        category: "food",
        title: "Fresh Counter Burger",
        alt_text: "Freshly toasted vegetarian burger prepared at Burger Bhau Kothariya",
        caption: "Freshly assembled pure vegetarian burger made on order",
        display_order: 12,
        is_featured: false,
    },
];

export async function getDynamicGalleryImages(): Promise<GalleryImage[]> {
    try {
        const { data } = await supabase
            .from("gallery_images")
            .select("*")
            .order("display_order", { ascending: true });

        if (data && data.length > 0) {
            return data as GalleryImage[];
        }
    } catch (err) {
        console.error("Error fetching dynamic gallery images:", err);
    }
    return fallbackGalleryImages;
}
