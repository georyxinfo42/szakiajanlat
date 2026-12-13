import "server-only";

/**
 * Outgoing email/SMS behind an interface. No external provider is wired in:
 * the console transport just logs, so the app works without any account.
 * To go live, implement MessageTransport for e.g. an SMTP server or SMS gateway
 * and return it from getTransport().
 */
export type OutgoingMessage =
  | { channel: "email"; to: string; subject: string; text: string }
  | { channel: "sms"; to: string; text: string };

export interface MessageTransport {
  send(msg: OutgoingMessage): Promise<{ ok: boolean; id?: string; error?: string }>;
}

class ConsoleTransport implements MessageTransport {
  async send(msg: OutgoingMessage) {
    console.log(`[messaging:${msg.channel}] to=${msg.to}\n${"subject" in msg ? `subject: ${msg.subject}\n` : ""}${msg.text}`);
    return { ok: true, id: `console-${Date.now()}` };
  }
}

let transport: MessageTransport = new ConsoleTransport();

export function getTransport(): MessageTransport {
  return transport;
}

/** For tests or a future provider. */
export function setTransport(t: MessageTransport) {
  transport = t;
}

export async function sendMessage(msg: OutgoingMessage) {
  return getTransport().send(msg);
}
