import "server-only";
import { logoUrl } from "./logo";
// via the alias, never "./storage-runtime": the Worker build swaps the module by this exact name
import { getStorage } from "@/lib/storage-runtime";

/**
 * Public logo URL, or null when the logo cannot be served: no logo, or no file storage
 * (Worker without an R2 bucket, as in the beta). Then quotes and PDFs show the company name.
 */
export function shownLogoUrl(key: string | null | undefined): string | null {
  return getStorage() ? logoUrl(key) : null;
}
