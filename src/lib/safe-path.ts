/**
 * Only same-origin paths inside the app are allowed as redirect targets
 * (blocks "//evil.com", "/app\\..", "https://..", "javascript:" and the like).
 */
export function safeAppPath(link: string, fallback = "/app"): string {
  return /^\/app(?:\/[\w\-/.%]*)?(?:\?[\w\-=&%.]*)?$/.test(link) && !link.includes("..") ? link : fallback;
}
