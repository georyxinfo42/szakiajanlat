// Client-safe logo limits, shared by the browser resize (logo-resize.ts) and the server check (logo.ts).
/** The browser resizes logos to at most this many pixels on the longer side. */
export const MAX_LOGO_SIDE = 400;
/** ...and under this size; the server refuses anything bigger. */
export const MAX_LOGO_BYTES = 100 * 1024;
