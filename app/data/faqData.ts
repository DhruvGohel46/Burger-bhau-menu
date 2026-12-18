export interface FaqEntry {
    id: string;
    question: string;
    answer: string;
    menuLinkLabel?: string;
}

export const FAQ_ITEMS: FaqEntry[] = [
    {
        id: "pure-veg",
        question: "Is Burger Bhau Kothariya 100% pure vegetarian?",
        answer: "Yes, Burger Bhau Kothariya operates a 100% pure vegetarian kitchen with zero meat, poultry, or eggs across every burger, 7-inch pizza, loaded fries portion, sandwich, and garlic bread. Regular vegetarian recipes are prepared fresh to order, and a separate kitchen-wide Jain option is not available.",
    },
    {
        id: "location",
        question: "Where is Burger Bhau Kothariya located in Rajkot?",
        answer: "Burger Bhau Kothariya is located Besides Axis Bank, Surbhi Possible 3, Rolex Road, Kothariya, Rajkot, Gujarat 360004, with plenty of parking space available outside for visitors. Use the Get Directions link on our website to open turn-by-turn navigation directly to our store pin on Google Maps.",
    },
    {
        id: "hours",
        question: "What are your daily opening hours?",
        answer: "Burger Bhau Kothariya is open all 7 days a week from 11:00 AM to 11:00 PM IST. On festivals and special days the store stays open late at night, including until 2:00 AM during Navratri and 1:00 AM during Diwali, extending later depending on customer presence.",
    },
    {
        id: "sundays-holidays",
        question: "Is Burger Bhau Kothariya open on Sundays and holidays?",
        answer: "Yes, our Kothariya store is open every Sunday and on major festivals all 7 days a week. Regular daily hours are 11:00 AM to 11:00 PM IST, while special festival schedules stay open till 2:00 AM on Navratri nights, 1:00 AM on Diwali nights, and later when customers are present.",
    },
    {
        id: "menu-prices",
        question: "Is there a menu with prices?",
        answer: "Yes, our complete menu with item descriptions and live pricing is published online at https://burgerbhaukothariya.in/menu/. Lowest item prices start from ₹30 for Cheese Chilli Sandwich and ₹40 for classic veg burgers, up to ₹160 for Cheese Burst Pizza (7 inch).",
        menuLinkLabel: "View full menu and prices",
    },
    {
        id: "popular-items",
        question: "What are the most recommended dishes at Burger Bhau Kothariya?",
        answer: "Customer favorites include Bhau Special Open Burger (₹100), Tandoori Tadka Burger (₹50 without cheese, ₹60 with cheese), Korean Burger (₹50/₹60), African Peri Peri Burger (₹50/₹60), Loaded Fries (₹100), Cheese Burst Pizza (₹150/₹160), Indori Jumbo Sandwich (₹80), and Cheesy-7 Garlic Bread (₹100).",
    },
    {
        id: "ordering",
        question: "How can I order from Burger Bhau Kothariya?",
        answer: "You can order on our website for Self Pickup, Rapido Parcel, or local delivery, order online on Swiggy, call +91 95589 41555, or message our WhatsApp order line at +91 95589 41555. All prices use ₹, and if online UPI is unavailable on checkout, contact the store directly.",
    },
];
