"use client";

import { useEffect } from "react";
import { markOpened } from "../actions";

/** Records the first open from a real browser (link-preview bots don't run JS). */
export function OpenTracker({ token }: { token: string }) {
  useEffect(() => {
    void markOpened(token).catch(() => {});
  }, [token]);
  return null;
}
