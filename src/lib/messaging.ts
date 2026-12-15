import "server-only";

/**
 * Outgoing email/SMS behind an interface.
 * - E-mail: Resend (https://resend.com/docs/api-reference/emails/send-email) when RESEND_API_KEY and
 *   EMAIL_FROM are both set, a plain fetch call (no SDK, keeps the Worker small).
 * - Without them (and for SMS, which has no provider) the console transport just logs, so the app
 *   works locally without any account. In production without a key the app does not promise e-mails:
 *   see `emailConfigured()` (no "forgot password" link, in-app notifications only).
 */
export type OutgoingMessage =
  | { channel: "email"; to: string; subject: string; text: string; idempotencyKey?: string }
  | { channel: "sms"; to: string; text: string };

export type SendResult = { ok: boolean; id?: string; error?: string };

export interface MessageTransport {
  send(msg: OutgoingMessage): Promise<SendResult>;
}

type Env = Record<string, string | undefined>;

export class ConsoleTransport implements MessageTransport {
  async send(msg: OutgoingMessage): Promise<SendResult> {
    console.log(`[messaging:${msg.channel}] to=${msg.to}\n${"subject" in msg ? `subject: ${msg.subject}\n` : ""}${msg.text}`);
    return { ok: true, id: `console-${Date.now()}` };
  }
}

const RESEND_URL = "https://api.resend.com/emails";

export class ResendTransport implements MessageTransport {
  constructor(
    private apiKey: string,
    private from: string,
    private fetchFn: typeof fetch = fetch,
    private fallback: MessageTransport = new ConsoleTransport(),
  ) {}

  async send(msg: OutgoingMessage): Promise<SendResult> {
    if (msg.channel !== "email") return this.fallback.send(msg);
    try {
      const res = await this.fetchFn(RESEND_URL, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          ...(msg.idempotencyKey ? { "Idempotency-Key": msg.idempotencyKey.slice(0, 256) } : {}),
        },
        body: JSON.stringify({ from: this.from, to: [msg.to], subject: msg.subject, text: msg.text }),
      });
      const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string; name?: string };
      if (!res.ok || !data.id) return { ok: false, error: `resend ${res.status}: ${data.name ?? ""} ${data.message ?? ""}`.trim() };
      return { ok: true, id: data.id };
    } catch (e) {
      return { ok: false, error: `resend: ${e instanceof Error ? e.message : String(e)}` };
    }
  }
}

/** Real e-mail is configured (both the key and the sender address). */
export function emailConfigured(env: Env = process.env): boolean {
  return !!(env.RESEND_API_KEY && env.EMAIL_FROM);
}

/** Whether the app may offer features that rely on e-mail: always locally, in production only with a key. */
export function emailAvailable(env: Env = process.env): boolean {
  return emailConfigured(env) || env.NODE_ENV !== "production";
}

let override: MessageTransport | null = null;

export function getTransport(env: Env = process.env): MessageTransport {
  if (override) return override;
  return emailConfigured(env) ? new ResendTransport(env.RESEND_API_KEY!, env.EMAIL_FROM!) : new ConsoleTransport();
}

/** For tests. `null` restores the environment-based choice. */
export function setTransport(t: MessageTransport | null) {
  override = t;
}

export async function sendMessage(msg: OutgoingMessage) {
  return getTransport().send(msg);
}
