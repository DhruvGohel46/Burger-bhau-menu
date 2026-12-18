"use client";

import { useEffect, useRef, type RefObject } from "react";

const FOCUSABLE_SELECTOR = [
    "a[href]",
    "button:not([disabled])",
    "textarea:not([disabled])",
    'input:not([disabled]):not([type="hidden"])',
    "select:not([disabled])",
    '[tabindex]:not([tabindex="-1"])',
].join(", ");

function getFocusableElements(container: HTMLElement): HTMLElement[] {
    return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
        (el) => !el.hasAttribute("inert") && el.getClientRects().length > 0
    );
}

/**
 * Traps keyboard focus inside an open dialog/drawer, handles Escape to close,
 * and restores focus to the triggering element on close.
 */
export function useFocusTrap(
    isOpen: boolean,
    containerRef: RefObject<HTMLElement | null>,
    onClose: () => void
): void {
    const onCloseRef = useRef(onClose);
    onCloseRef.current = onClose;

    useEffect(() => {
        if (!isOpen) return;

        const container = containerRef.current;
        if (!container) return;

        const previouslyFocused =
            document.activeElement instanceof HTMLElement ? document.activeElement : null;

        if (!container.hasAttribute("tabindex")) {
            container.setAttribute("tabindex", "-1");
        }

        const focusInitial = () => {
            if (!containerRef.current) return;
            const focusables = getFocusableElements(containerRef.current);
            const target = focusables[0] ?? containerRef.current;
            if (!containerRef.current.contains(document.activeElement)) {
                target.focus({ preventScroll: true });
            }
        };

        focusInitial();

        const handleKeyDown = (event: KeyboardEvent) => {
            const activeContainer = containerRef.current;
            if (!activeContainer) return;

            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                onCloseRef.current();
                return;
            }

            if (event.key !== "Tab") return;

            const focusables = getFocusableElements(activeContainer);
            if (focusables.length === 0) {
                event.preventDefault();
                activeContainer.focus({ preventScroll: true });
                return;
            }

            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            const active = document.activeElement;

            if (event.shiftKey) {
                if (active === first || !activeContainer.contains(active)) {
                    event.preventDefault();
                    last.focus();
                }
            } else if (active === last || !activeContainer.contains(active)) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("keydown", handleKeyDown);
            if (previouslyFocused && previouslyFocused.isConnected) {
                previouslyFocused.focus({ preventScroll: true });
            }
        };
    }, [isOpen, containerRef]);
}
