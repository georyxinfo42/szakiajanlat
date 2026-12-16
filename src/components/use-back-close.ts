"use client";

import { useEffect, useId, useRef } from "react";

/**
 * Makes the phone's back button close a layer (a sheet or a picker) instead of leaving the page:
 * while `open`, the layer has its own history entry. The back button pops it and calls `onBack`;
 * if `onBack` returns false the layer stays (the entry is put back). Closing the layer any other
 * way removes the entry again. Layers stack: only the topmost one reacts.
 */
export function useBackClose(open: boolean, onBack: () => boolean | void) {
  const id = useId();
  const cb = useRef(onBack);
  const pending = useRef<number | undefined>(undefined);
  useEffect(() => {
    cb.current = onBack;
  });
  useEffect(() => {
    if (!open) return;
    // a remount right after an unmount (React's dev double run) keeps the same entry
    window.clearTimeout(pending.current);
    if (window.history.state?.layer !== id) window.history.pushState({ layer: id }, "");
    const onPop = () => {
      const top = window.history.state?.layer;
      // a layer above this one was popped; this one is still on top now
      if (top === id) return;
      if (cb.current() === false) window.history.pushState({ layer: id }, "");
    };
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("popstate", onPop);
      pending.current = window.setTimeout(() => {
        if (window.history.state?.layer === id) window.history.back();
      });
    };
  }, [open, id]);
}
