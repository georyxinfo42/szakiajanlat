"use client";

import { useEffect, useRef } from "react";

const MESSAGE = "Az ajánlat nincs elmentve. Biztosan elhagyod az oldalt? A módosítások elvesznek.";

/**
 * Warns before leaving a page with unsaved changes: closing/reloading the tab (beforeunload)
 * and clicking in-app links (a capture listener runs before Next's <Link> handler).
 * Returns `allowLeave()` to call right before an intentional navigation (e.g. after saving).
 */
export function useUnsavedGuard(dirty: boolean) {
  const allowed = useRef(false);

  useEffect(() => {
    if (!dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (allowed.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    const onClick = (e: MouseEvent) => {
      if (allowed.current || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]");
      if (!(a instanceof HTMLAnchorElement) || a.target === "_blank" || a.hasAttribute("download")) return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return;
      // tel:/sms:/mailto: have a different origin, so they are never blocked
      if (!window.confirm(MESSAGE)) {
        e.preventDefault();
        e.stopPropagation();
      } else {
        allowed.current = true;
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [dirty]);

  return {
    allowLeave() {
      allowed.current = true;
    },
  };
}
