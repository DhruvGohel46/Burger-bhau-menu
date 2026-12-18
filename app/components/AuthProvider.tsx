"use client";

import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import { useAuthStore } from "@/store/authStore";

export default function AuthProvider({ children }: { children: React.ReactNode }) {
    const initAuth = useAuthStore((s) => s.initAuth);

    useEffect(() => {
        initAuth();
    }, [initAuth]);

    return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
