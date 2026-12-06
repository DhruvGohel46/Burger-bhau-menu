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

export default function LoginPage() {
    const router = useRouter();
    const fetchProfile = useAuthStore((s) => s.fetchProfile);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [loading, setLoading] = useState(false);
    const [redirectTarget, setRedirectTarget] = useState<string | null>(null);

    useEffect(() => {
        setRedirectTarget(getSafeRedirectPath());
    }, []);

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg("");
        setLoading(true);

        try {
            const { data, error } = await supabase.auth.signInWithPassword({
                email,
                password,
            });

            if (error) {
                setErrorMsg(error.message);
                setLoading(false);
                return;
            }

            if (data.user) {
                const profile = await fetchProfile(data.user.id, data.user.email);
                if (profile?.role === "admin") {
                    router.push("/admin");
                } else if (redirectTarget) {
                    router.push(redirectTarget);
                } else {
                    router.push("/profile");
                }
            }
        } catch (err: unknown) {
            setErrorMsg(err instanceof Error ? err.message : "Login failed. Please try again.");
            setLoading(false);
        }
    };

    const errorId = errorMsg ? "login-error-msg" : undefined;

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
                        <h1 className={styles.cardTitle}>Customer Sign In</h1>
                        <p className={styles.cardSubtitle}>
                            Sign in to view your kitchen orders and saved delivery address
                        </p>
                    </div>

                    {errorMsg && (
                        <div id="login-error-msg" role="alert" className={styles.alertError}>
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleLogin} className={styles.form}>
                        <div className={styles.fieldGroup}>
                            <label htmlFor="login-email" className={styles.label}>
                                Email Address
                            </label>
                            <input
                                id="login-email"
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
                            <label htmlFor="login-password" className={styles.label}>
                                Password
                            </label>
                            <input
                                id="login-password"
                                type="password"
                                required
                                autoComplete="current-password"
                                placeholder="Enter your password"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                aria-describedby={errorId}
                                className={styles.input}
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading}
                            className={styles.primaryBtn}
                        >
                            {loading ? "Signing In..." : "Sign In"}
                        </button>
                    </form>

                    <div className={styles.cardFooter}>
                        <p>
                            New to Burger Bhau?{" "}
                            <Link
                                href={redirectTarget ? `/register/?redirect=${encodeURIComponent(redirectTarget)}` : "/register/"}
                                className={styles.inlineLink}
                            >
                                Create an account
                            </Link>
                        </p>
                        <Link href="/menu/" className={styles.mutedLink}>
                            Continue browsing menu without signing in
                        </Link>
                    </div>
                </div>
            </main>
            <LandingFooter />
        </div>
    );
}
