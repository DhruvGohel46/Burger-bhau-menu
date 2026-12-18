"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft, faUtensils } from "@fortawesome/free-solid-svg-icons";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";
import PureVegStamp from "@/app/components/PureVegStamp";
import LandingFooter from "@/app/components/landing/LandingFooter";
import styles from "@/app/components/AuthCard.module.css";

function getSafeRedirectPath(): string | null {
    if (typeof window === "undefined") return null;
    const target = new URLSearchParams(window.location.search).get("redirect");
    if (target && target.startsWith("/") && !target.startsWith("//")) {
        return target;
    }
    return null;
}

export default function RegisterPage() {
    const router = useRouter();
    const fetchProfile = useAuthStore((s) => s.fetchProfile);

    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [address, setAddress] = useState("");
    const [password, setPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [loading, setLoading] = useState(false);
    const [redirectTarget, setRedirectTarget] = useState<string | null>(null);

    useEffect(() => {
        setRedirectTarget(getSafeRedirectPath());
    }, []);

    const handleRegister = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");
        setLoading(true);

        try {
            const { data, error } = await supabase.auth.signUp({
                email,
                password,
                options: {
                    data: {
                        name,
                        phone,
                        address,
                    },
                },
            });

            if (error) {
                setErrorMsg(error.message);
                setLoading(false);
                return;
            }

            if (data.user) {
                try {
                    await supabase.from("profiles").upsert({
                        id: data.user.id,
                        email,
                        name,
                        phone,
                        address,
                        role: "customer",
                    });
                } catch {
                    // Trigger automatically handles creation in DB
                }

                await fetchProfile(data.user.id, email);
                router.push(redirectTarget || "/profile");
            }
        } catch (err: unknown) {
            setErrorMsg(err instanceof Error ? err.message : "Registration failed. Please try again.");
            setLoading(false);
        }
    };

    const errorId = errorMsg ? "register-error-msg" : undefined;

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

                    <nav className={styles.topNavLinks} aria-label="Customer navigation">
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

            <main className={styles.centerMain}>
                <div className={styles.card}>
                    <span className={`${styles.cornerTick} ${styles.cornerTL}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerTR}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerBL}`} aria-hidden="true" />
                    <span className={`${styles.cornerTick} ${styles.cornerBR}`} aria-hidden="true" />
                    <div className={styles.cardFrame}>
                        <div className={styles.stampWrap}>
                            <PureVegStamp variant="compact" />
                        </div>
                        <h1 className={styles.cardTitle}>Create Account</h1>
                        <p className={styles.cardSubtitle}>
                            Save your delivery address and track kitchen orders at Burger Bhau
                        </p>
                    </div>

                    {errorMsg && (
                        <div id="register-error-msg" role="alert" className={styles.alertError}>
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleRegister} className={styles.form}>
                        <div className={styles.fieldGroup}>
                            <label htmlFor="reg-name" className={styles.label}>
                                Full Name
                            </label>
                            <input
                                id="reg-name"
                                type="text"
                                required
                                autoComplete="name"
                                placeholder="Your full name"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                aria-describedby={errorId}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="reg-phone" className={styles.label}>
                                Phone Number
                            </label>
                            <input
                                id="reg-phone"
                                type="tel"
                                required
                                autoComplete="tel"
                                placeholder="+91 98765 43210"
                                value={phone}
                                onChange={(e) => setPhone(e.target.value)}
                                aria-describedby={errorId}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="reg-email" className={styles.label}>
                                Email Address
                            </label>
                            <input
                                id="reg-email"
                                type="email"
                                required
                                autoComplete="email"
                                placeholder="name@example.com"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                aria-describedby={errorId}
                                className={styles.input}
                            />
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="reg-address" className={styles.label}>
                                Delivery Address
                            </label>
                            <textarea
                                id="reg-address"
                                required
                                rows={2}
                                autoComplete="street-address"
                                placeholder="House number, street, landmark in Rajkot"
                                value={address}
                                onChange={(e) => setAddress(e.target.value)}
                                aria-describedby={errorId}
                                className={styles.textarea}
                            />
                        </div>

                        <div className={styles.fieldGroup}>
                            <label htmlFor="reg-password" className={styles.label}>
                                Password
                            </label>
                            <input
                                id="reg-password"
                                type="password"
                                required
                                minLength={6}
                                autoComplete="new-password"
                                placeholder="Minimum 6 characters"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                aria-describedby={errorId ? `${errorId} reg-password-hint` : "reg-password-hint"}
                                className={styles.input}
                            />
                            <span id="reg-password-hint" className={styles.labelMuted}>
                                Use at least 6 characters
                            </span>
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className={styles.primaryBtn}
                        >
                            {loading ? "Creating Account..." : "Create Account"}
                        </button>
                    </form>

                    <div className={styles.cardFooter}>
                        <p>
                            Already have an account?{" "}
                            <Link
                                href={redirectTarget ? `/login/?redirect=${encodeURIComponent(redirectTarget)}` : "/login/"}
                                rel="nofollow"
                                className={styles.inlineLink}
                            >
                                Sign in
                            </Link>
                        </p>
                        <Link href="/menu/" className={styles.mutedLink}>
                            Browse menu without registering
                        </Link>
                    </div>
                </div>
            </main>
            <LandingFooter />
        </div>
    );
}
