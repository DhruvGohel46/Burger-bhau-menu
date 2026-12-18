"use client";

import { useEffect, useState } from "react";

/**
 * Returns false during SSR and the initial client hydration pass,
 * then true immediately after mount. Prevents React 19 hydration mismatches
 * when reading persisted localStorage, live IST clocks, or window state.
 */
export function useHasMounted(): boolean {
    const [hasMounted, setHasMounted] = useState(false);

    useEffect(() => {
        setHasMounted(true);
    }, []);

    return hasMounted;
}
