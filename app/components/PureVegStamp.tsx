import type { CSSProperties } from "react";

export interface PureVegStampProps {
    variant?: "compact" | "seal";
    onBoard?: boolean;
    label?: string;
    className?: string;
}

/**
 * Vintage Mumbai / Irani Café bottle-green Pure Veg rubber-stamp seal.
 * Pair onBoard={true} when rendered over --surface-board (#1B3B2E).
 */
export default function PureVegStamp({
    variant = "compact",
    onBoard = false,
    label = "100% Pure Veg",
    className = "",
}: PureVegStampProps) {
    const inkColor = onBoard ? "var(--brass-on-board, #DFBA6B)" : "var(--cafe-green, #1E4D3B)";
    const textColor = onBoard ? "#FAF6E8" : "var(--cafe-green, #1E4D3B)";
    const borderColor = onBoard
        ? "rgba(223, 186, 107, 0.55)"
        : "rgba(30, 77, 59, 0.34)";
    const bgColor = onBoard
        ? "rgba(223, 186, 107, 0.10)"
        : "var(--cafe-green-soft, rgba(30, 77, 59, 0.08))";

    if (variant === "seal") {
        const sealStyle: CSSProperties = {
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            color: textColor,
        };

        return (
            <span className={className} style={sealStyle}>
                <svg
                    width="44"
                    height="44"
                    viewBox="0 0 44 44"
                    fill="none"
                    aria-hidden="true"
                >
                    <circle
                        cx="22"
                        cy="22"
                        r="20"
                        stroke={inkColor}
                        strokeWidth="1.5"
                    />
                    <circle
                        cx="22"
                        cy="22"
                        r="16.5"
                        stroke={inkColor}
                        strokeWidth="0.9"
                        strokeDasharray="2 2"
                    />
                    {/* Classic Indian Pure Veg square-dot emblem */}
                    <rect
                        x="14.5"
                        y="14.5"
                        width="15"
                        height="15"
                        rx="2.5"
                        stroke={inkColor}
                        strokeWidth="1.6"
                    />
                    <circle cx="22" cy="22" r="4.2" fill={inkColor} />
                </svg>
                <span
                    style={{
                        fontFamily: "var(--font-claude-serif, 'Lora', Georgia, serif)",
                        fontSize: "0.875rem",
                        fontWeight: 600,
                        lineHeight: 1.2,
                        color: textColor,
                        borderBottom: `1px solid ${borderColor}`,
                        paddingBottom: "2px",
                    }}
                >
                    {label}
                </span>
            </span>
        );
    }

    const compactStyle: CSSProperties = {
        display: "inline-flex",
        alignItems: "center",
        gap: "8px",
        padding: "4px 10px",
        borderRadius: "var(--radius-xs, 6px)",
        border: `1px solid ${borderColor}`,
        backgroundColor: bgColor,
        color: textColor,
        fontSize: "0.8125rem",
        fontWeight: 600,
        lineHeight: 1.25,
        whiteSpace: "nowrap",
    };

    return (
        <span className={className} style={compactStyle}>
            <svg
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                style={{ flexShrink: 0 }}
            >
                <rect
                    x="1.25"
                    y="1.25"
                    width="13.5"
                    height="13.5"
                    rx="2.25"
                    stroke={inkColor}
                    strokeWidth="1.4"
                />
                <circle cx="8" cy="8" r="3.6" fill={inkColor} />
            </svg>
            <span>{label}</span>
        </span>
    );
}
