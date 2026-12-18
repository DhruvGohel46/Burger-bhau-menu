"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { useAuthStore } from "@/store/authStore";

export default function AdminLoginPage() {
    const router = useRouter();
    const fetchProfile = useAuthStore((s) => s.fetchProfile);

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMsg, setErrorMsg] = useState("");
    const [loading, setLoading] = useState(false);

    const handleAdminLogin = async (e: React.FormEvent) => {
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
                const userProfile = await fetchProfile(data.user.id, data.user.email);
                if (userProfile?.role === "admin") {
                    router.push("/admin");
                } else {
                    setErrorMsg("Access Denied: You do not have admin permissions.");
                    setLoading(false);
                }
            }
        } catch (err: any) {
            setErrorMsg(err?.message || "Login failed.");
            setLoading(false);
        }
    };

    return (
        <div style={{
            minHeight: "100vh",
            backgroundColor: "var(--admin-bg)",
            color: "var(--admin-ink)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            padding: "20px",
            fontFamily: "var(--font-claude-sans), Inter, sans-serif",
        }}>
            <div style={{
                width: "100%",
                maxWidth: "420px",
                backgroundColor: "var(--admin-card)",
                border: "1px solid var(--admin-card-border)",
                borderRadius: "var(--radius-lg)",
                padding: "36px 28px",
                boxShadow: "var(--shadow-lg)",
            }}>
                <div style={{ textAlign: "center", marginBottom: "28px" }}>
                    <div style={{
                        display: "inline-block",
                        padding: "6px 14px",
                        backgroundColor: "var(--admin-accent-soft)",
                        border: "1px solid var(--admin-accent-border)",
                        borderRadius: "var(--radius-full)",
                        fontSize: "11px",
                        fontWeight: 700,
                        letterSpacing: "0.06em",
                        color: "var(--admin-accent)",
                        marginBottom: "14px",
                    }}>
                        ADMINISTRATOR PORTAL
                    </div>
                    <h1 style={{
                        fontSize: "26px",
                        fontWeight: 700,
                        fontFamily: "var(--font-claude-serif), Georgia, serif",
                        color: "var(--admin-ink)",
                        margin: 0,
                        letterSpacing: "-0.01em",
                    }}>
                        Burger Bhau Admin
                    </h1>
                    <p style={{ fontSize: "13px", color: "var(--admin-ink-subtle)", marginTop: "6px", marginBottom: 0 }}>
                        Sign in to manage orders, menu, and store settings.
                    </p>
                </div>

                {errorMsg && (
                    <div style={{
                        backgroundColor: "var(--danger-soft)",
                        border: "1px solid var(--danger)",
                        color: "var(--danger)",
                        padding: "12px",
                        borderRadius: "var(--radius-sm)",
                        fontSize: "13px",
                        fontWeight: 500,
                        marginBottom: "20px",
                    }}>
                        {errorMsg}
                    </div>
                )}

                <form onSubmit={handleAdminLogin} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
                    <div>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px", color: "var(--admin-ink-muted)" }}>
                            Admin Email
                        </label>
                        <input
                            type="email"
                            required
                            placeholder="admin@burgerbhau.com"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "12px",
                                backgroundColor: "var(--admin-input-bg)",
                                border: "1px solid var(--admin-input-border)",
                                borderRadius: "var(--radius-sm)",
                                color: "var(--admin-ink)",
                                fontSize: "14px",
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                            }}
                        />
                    </div>

                    <div>
                        <label style={{ display: "block", fontSize: "12px", fontWeight: 700, marginBottom: "6px", color: "var(--admin-ink-muted)" }}>
                            Password
                        </label>
                        <input
                            type="password"
                            required
                            placeholder="Enter password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            style={{
                                width: "100%",
                                padding: "12px",
                                backgroundColor: "var(--admin-input-bg)",
                                border: "1px solid var(--admin-input-border)",
                                borderRadius: "var(--radius-sm)",
                                color: "var(--admin-ink)",
                                fontSize: "14px",
                                fontFamily: "inherit",
                                outline: "none",
                                boxSizing: "border-box",
                            }}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        style={{
                            width: "100%",
                            padding: "13px",
                            backgroundColor: "var(--admin-accent)",
                            color: "var(--admin-accent-text)",
                            border: "none",
                            borderRadius: "var(--radius-sm)",
                            fontSize: "15px",
                            fontWeight: 700,
                            fontFamily: "inherit",
                            cursor: loading ? "not-allowed" : "pointer",
                            marginTop: "8px",
                            opacity: loading ? 0.7 : 1,
                            boxShadow: "var(--shadow-sm)",
                        }}
                    >
                        {loading ? "Authenticating..." : "Login to Admin Console"}
                    </button>
                </form>
            </div>
        </div>
    );
}
