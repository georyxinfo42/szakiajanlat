import "server-only";
import { sendMessage } from "../messaging";
import { SELLER } from "../seller";

/** Something the operator must look at (failed invoice, refund, duplicate subscription). */
export async function alertSeller(subject: string, text: string) {
  console.error(`[billing:alert] ${subject}\n${text}`);
  if (!SELLER.email) return;
  const res = await sendMessage({ channel: "email", to: SELLER.email, subject: `SzakiAjánlat: ${subject}`, text });
  if (!res.ok) console.error(`[billing:alert] e-mail not sent: ${res.error}`);
}
