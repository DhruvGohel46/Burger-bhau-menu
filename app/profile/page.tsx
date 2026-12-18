"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
    faArrowLeft,
    faBoxOpen,
    faRightFromBracket,
    faShieldHalved,
    faUtensils,
} from "@fortawesome/free-solid-svg-icons";
import { useAuthStore } from "@/store/authStore";
import { supabase } from "@/lib/supabase";
import LandingFooter from "@/app/components/landing/LandingFooter";
import styles from "@/app/components/AuthCard.module.css";

export default function ProfilePage() {
    const router = useRouter();
    const { user, profile, isLoading, signOut, setProfile } = useAuthStore();

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");

    const [houseFlat, setHouseFlat] = useState("");
    const [area, setArea] = useState("");
    const [landmark, setLandmark] = useState("");
    const [city, setCity] = useState("Rajkot");
    const [pincode, setPincode] = useState("360004");

    const [saving, setSaving] = useState(false);
    const [msg, setMsg] = useState<{ type: "success" | "error"; text: string } | null>(null);

    useEffect(() => {
        if (!isLoading && !user) {
            router.push("/login");
        } else if (profile) {
            setName(profile.name || "");
            setPhone(profile.phone || "");
            setHouseFlat(profile.house_flat || "");
            setArea(profile.area || "");
            setLandmark(profile.landmark || "");
            setCity(profile.city || "Rajkot");
            setPincode(profile.pincode || "360004");
        }
    }, [user, profile, isLoading, router]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        setSaving(true);
        setMsg(null);

        const fullAddress = `${houseFlat}, ${area}, ${landmark ? landmark + ", " : ""}${city} - ${pincode}`;

        try {
            const { error } = await supabase
                .from("profiles")
                .upsert({
                    id: user.id,
                    email: user.email,
                    name,
                    phone,
                    address: fullAddress,
                    house_flat: houseFlat,
                    area,
                    landmark,
                    city,
                    pincode,
                    role: profile?.role || "customer",
                    updated_at: new Date().toISOString(),
                });

            if (error) {
                setMsg({ type: "error", text: error.message });
            } else {
                if (profile) {
                    setProfile({
                        ...profile,
                        name,
                        phone,
                        address: fullAddress,
                        house_flat: houseFlat,
                        area,
                        landmark,
                        city,
                        pincode,
                    });
                }
                setMsg({ type: "success", text: "Profile and delivery address updated." });
            }
        } catch (err: any) {
            setMsg({ type: "error", text: err?.message || "Failed to update profile." });
        } finally {
            setSaving(false);
        }
    };

    if (isLoading || !user) {
        return (
            <main className={styles.loadingState}>
                <div className={styles.card}>
                    <h1 className={styles.cardTitle}>Loading Account Profile</h1>
                    <p className={styles.loadingText}>
                        Checking your account session at Burger Bhau.
                    </p>
                </div>
            </main>
        );
    }

    const msgId = msg ? "profile-feedback-msg" : undefined;

    return (
        <div className={styles.page}>
            <header className={styles.topBar}>
                <div className={styles.topBarInner}>
                    <Link href="/" className={styles.brandLink}>
                        <img
                            src="/BURGER-BHAU-logo.webp"
                            alt="Burger Bhau Kothariya"
                            width={32}
                            height={32}
                            className={styles.brandImg}
                        />
                        <span className={styles.brandText}>
                            Burger <span className={styles.brandAccent}>Bhau</span>
                        </span>
                    </Link>

                    <nav className={styles.topNavLinks} aria-label="Account navigation">
                        <Link href="/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faArrowLeft} width={14} height={14} />
                            <span>Home</span>
                        </Link>
                        <Link href="/menu/" className={styles.navLink}>
                            <FontAwesomeIcon icon={faUtensils} width={14} height={14} />
                            <span>Menu</span>
                        </Link>
                    </nav>
                </div>
            </header>

            <main className={styles.profileMain}>
                <div className={styles.pageHeader}>
                    <div>
                        <h1 className={styles.pageTitle}>My Account Profile</h1>
                        <p className={styles.pageSub}>
                            Manage personal details and default delivery address
                        </p>
                    </div>
                </div>

                <div className={styles.quickLinksRow}>
                    <Link href="/orders/" className={styles.quickLinkCard}>
                        <FontAwesomeIcon icon={faBoxOpen} width={16} height={16} />
                        <span>View My Orders</span>
                    </Link>
                    {profile?.role === "admin" && (
                        <Link href="/admin/" className={styles.quickLinkCard}>
                            <FontAwesomeIcon icon={faShieldHalved} width={16} height={16} />
                            <span>Admin Dashboard</span>
                        </Link>
                    )}
                </div>

                <div className={styles.cardWide}>
                    <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />
                    {msg && (
                        <div
                            id="profile-feedback-msg"
                            role={msg.type === "error" ? "alert" : "status"}
                            className={msg.type === "success" ? styles.alertSuccess : styles.alertError}
                        >
                            {msg.text}
                        </div>
                    )}

                    <form onSubmit={handleSave} className={styles.form}>
                        <div className={styles.fieldGroup}>
                            <label htmlFor="profile-email" className={styles.labelMuted}>
                                Email Address (read-only)
                            </label>
                            <input
                                id="profile-email"
                                type="email"
                                disabled
                                value={user.email || ""}
                                className={`${styles.input} ${styles.inputDisabled}`}
                            />
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="profile-name" className={styles.label}>
                                Full Name
                            </label>
                            <input
                                id="profile-name"
                                type="text"
                                required
                                autoComplete="name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                aria-describedby={msgId}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="profile-phone" className={styles.label}>
                                Phone Number
                            </label>
                            <input
                                id="profile-phone"
                                type="tel"
                                required
                                autoComplete="tel"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                aria-describedby={msgId}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.sectionDivider}>
                            <h2 className={styles.sectionHeading}>Default Delivery Address</h2>

                            <div className={styles.form}>
                                <div className={styles.fieldGroup}>
                                    <label htmlFor="profile-house" className={styles.label}>
                                        House, Flat or Building Number
                                    </label>
                                    <input
                                        id="profile-house"
                                        type="text"
                                        required
                                        placeholder="e.g. Flat 302, Surbhi Heights"
                                        value={houseFlat}
                                        onChange={(e) => setHouseFlat(e.target.value)}
                                        className={styles.input}
                                    />
                                </div>

                                <div className={styles.fieldGroup}>
                                    <label htmlFor="profile-area" className={styles.label}>
                                        Area, Street or Society
                                    </label>
                                    <input
                                        id="profile-area"
                                        type="text"
                                        required
                                        placeholder="e.g. Rolex Road, Kothariya"
                                        value={area}
                                        onChange={(e) => setArea(e.target.value)}
                                        className={styles.input}
                                    />
                                </div>

                                <div className={styles.gridTwo}>
                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="profile-landmark" className={styles.label}>
                                            Landmark (Optional)
                                        </label>
                                        <input
                                            id="profile-landmark"
                                            type="text"
                                            placeholder="e.g. Near Axis Bank"
                                            value={landmark}
                                            onChange={(e) => setLandmark(e.target.value)}
                                            className={styles.input}
                                        />
                                    </div>

                                    <div className={styles.fieldGroup}>
                                        <label htmlFor="profile-city" className={styles.label}>
                                            City and Pincode
                                        </label>
                                        <div className={styles.cityPinRow}>
                                            <input
                                                id="profile-city"
                                                type="text"
                                                required
                                                aria-label="City"
                                                value={city}
                                                onChange={(e) => setCity(e.target.value)}
                                                className={`${styles.input} ${styles.cityInput}`}
                                            />
                                            <input
                                                id="profile-pincode"
                                                type="text"
                                                required
                                                aria-label="Pincode"
                                                value={pincode}
                                                onChange={(e) => setPincode(e.target.value)}
                                                className={`${styles.input} ${styles.pinInput}`}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <button
                            type="submit"
                            disabled={saving}
                            className={styles.primaryBtn}
                        >
                            {saving ? "Saving Changes..." : "Save Profile Details"}
                        </button>
                    </form>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        signOut();
                        router.push("/");
                    }}
                    className={styles.dangerBtn}
                >
                    <FontAwesomeIcon icon={faRightFromBracket} width={16} height={16} />
                    <span>Sign Out</span>
                </button>
            </main>
            <LandingFooter />
        </div>
    );
}
