// Burger Bhau - Dynamic Menu Data Service (Supabase Powered)

import { supabase } from "@/lib/supabase";
import menuData from "./menu.json";

export type MenuVariant = {
    id: string;
    label: string;
    price: number;
};

export type MenuExtra = {
    id: string;
    name: string;
    price: number;
};

export type MenuItem = {
    id: string;
    name: string;
    category: string;
    description: string;
    image: string;
    price?: number;
    variants?: MenuVariant[];
    is_veg?: boolean;
    is_popular?: boolean;
    is_bestseller?: boolean;
    is_recommended?: boolean;
    is_new?: boolean;
    rating?: number;
};

export type MenuCategory = {
    id: string;
    name: string;
    icon: string;
};

function slugifyCategory(name: string) {
    return name
        .trim()
        .toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
}

// Fallback initial categories
export const categories: MenuCategory[] = menuData.categories.map((name) => ({
    id: slugifyCategory(name),
    name,
    icon: slugifyCategory(name),
}));

const SUPABASE_BUCKET_PUBLIC_BASE =
    "https://hblsadtgtrdtbqresppg.supabase.co/storage/v1/object/public/burger-bhau-assets/";

function normalizeMenuName(name?: string | null): string {
    return typeof name === "string"
        ? name.trim().toLowerCase().replace(/[-_]+/g, " ").replace(/\s+/g, " ")
        : "";
}

const MENU_NAME_ALIASES = new Map<string, string>([
    ["aloo tikki burger", "burger-aalu-tikki"],
    ["veggie lovers burger", "burger-veg-lovers"],
    ["cremy garlic burger", "burger-cheesy-garlic"],
    ["shai hydrabadi", "burger-shahi-hydrabadi"],
    ["shahi hydrabadi", "burger-shahi-hydrabadi"],
]);

const MENU_IMAGE_BY_ID = new Map<string, string>(
    (menuData.items as MenuItem[])
        .filter((item) => Boolean(item.id && item.image))
        .map((item) => [item.id, item.image])
);

const MENU_IMAGE_BY_NAME = new Map<string, string>(
    (menuData.items as MenuItem[])
        .filter((item) => Boolean(item.name && item.image))
        .map((item) => [normalizeMenuName(item.name), item.image])
);

export function resolveMenuImage(id: string, rawImage?: string | null, name?: string | null): string {
    const trimmed = typeof rawImage === "string" ? rawImage.trim() : "";
    const isPlaceholder =
        trimmed === "" ||
        trimmed.startsWith("/productimage/") ||
        trimmed.startsWith("/logo-") ||
        trimmed === "/BURGER-BHAU-logo.webp";
    if (!isPlaceholder) {
        if (trimmed.startsWith("//")) {
            return `https:${trimmed}`;
        }
        const barePath = trimmed.replace(/^\/+/, "");
        if (
            !trimmed.startsWith("http://") &&
            !trimmed.startsWith("https://") &&
            (barePath.startsWith("products/") || barePath.startsWith("gallery/"))
        ) {
            return `${SUPABASE_BUCKET_PUBLIC_BASE}${barePath}`;
        }
        return trimmed;
    }
    const byId = MENU_IMAGE_BY_ID.get(id);
    if (byId) return byId;
    const normName = normalizeMenuName(name);
    if (normName && MENU_IMAGE_BY_NAME.has(normName)) {
        return MENU_IMAGE_BY_NAME.get(normName)!;
    }
    const aliasId = normName ? MENU_NAME_ALIASES.get(normName) : undefined;
    if (aliasId && MENU_IMAGE_BY_ID.has(aliasId)) {
        return MENU_IMAGE_BY_ID.get(aliasId)!;
    }
    return "";
}

// Fallback initial menu items
export const menuItems: MenuItem[] = (menuData.items as MenuItem[]).map((item) => ({
    ...item,
    image: resolveMenuImage(item.id, item.image, item.name),
}));

// Export extras
export const extras: MenuExtra[] = ((menuData as unknown as { extras?: MenuExtra[] }).extras ?? []);

// Fetch categories from Supabase
export async function getDynamicCategories(): Promise<MenuCategory[]> {
    try {
        const { data, error } = await supabase.from("categories").select("*").order("sort_order", { ascending: true });
        if (data && data.length > 0) {
            return data.map((c) => ({
                id: c.id || slugifyCategory(c.name),
                name: c.name,
                icon: c.icon || slugifyCategory(c.name),
            }));
        }
    } catch (err) {
        console.error("Error fetching dynamic categories:", err);
    }
    return categories;
}

// Fetch items from Supabase
export async function getDynamicMenuItems(): Promise<MenuItem[]> {
    try {
        const { data, error } = await supabase.from("products").select("*");
        if (data && data.length > 0) {
            return data.map((p) => ({
                id: p.id,
                name: p.name,
                category: p.category,
                description: p.description || "",
                image: resolveMenuImage(p.id, p.image ?? p.image_url, p.name),
                price: Number(p.price) || 0,
                variants: Array.isArray(p.variants) ? p.variants : [],
                is_veg: p.is_veg ?? true,
                is_popular: p.is_popular ?? false,
                is_bestseller: p.is_bestseller ?? false,
                is_recommended: p.is_recommended ?? false,
                is_new: p.is_new ?? false,
                rating: p.rating || 4.8,
            }));
        }
    } catch (err) {
        console.error("Error fetching dynamic menu items:", err);
    }
    return menuItems;
}
