// Számlázz.hu Számla Agent XML (https://docs.szamlazz.hu/agent/generating_invoice/xml).
// The element order is fixed by the XSD; do not reorder. Pure functions, unit tested.

export type InvoiceInput = {
  /** Stripe invoice id: szamlaKulsoAzon and rendelesSzam */
  externalId: string;
  buyer: { name: string; postalCode: string; city: string; address: string; taxNumber: string; email: string };
  description: string;
  vatRate: "27" | "AAM";
  netHuf: number;
  vatHuf: number;
  grossHuf: number;
  /** what the card was actually charged */
  chargedHuf: number;
  paidAt: Date;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&apos;");

/** YYYY-MM-DD in Hungarian time. */
export function budapestDate(d: Date): string {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Budapest" }).format(d);
}

/**
 * The amounts are ours, the check is too: whole forints, net + VAT = gross, VAT matches the rate
 * (Számlázz.hu rejects a VAT more than rounding off, error 260/263), and gross = the amount charged.
 */
export function checkAmounts(i: Pick<InvoiceInput, "vatRate" | "netHuf" | "vatHuf" | "grossHuf" | "chargedHuf">): string | null {
  const { netHuf, vatHuf, grossHuf, chargedHuf } = i;
  if (![netHuf, vatHuf, grossHuf, chargedHuf].every(Number.isInteger)) return "nem egész forint";
  if (netHuf + vatHuf !== grossHuf) return "nettó + áfa nem egyenlő a bruttóval";
  if (grossHuf !== chargedHuf) return `a bruttó (${grossHuf}) nem egyezik a levont összeggel (${chargedHuf})`;
  const expectedVat = i.vatRate === "AAM" ? 0 : (netHuf * 27) / 100;
  if (Math.abs(vatHuf - expectedVat) >= 1) return `az áfa (${vatHuf}) nem felel meg a kulcsnak`;
  if (grossHuf <= 0) return "0 Ft-ról nem kell számla";
  return null;
}

export function checkBuyer(b: InvoiceInput["buyer"]): string | null {
  if (!b.name || !b.postalCode || !b.city || !b.address) return "hiányos vevőadat";
  if (!/^\d{8}-\d-\d{2}$/.test(b.taxNumber)) return "hiányzó vagy hibás adószám";
  return null;
}

export function buildInvoiceXml(i: InvoiceInput, o: { agentKey: string; eInvoice: boolean }): string {
  const day = budapestDate(i.paidAt);
  return `<?xml version="1.0" encoding="UTF-8"?>
<xmlszamla xmlns="http://www.szamlazz.hu/xmlszamla" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.szamlazz.hu/xmlszamla https://www.szamlazz.hu/szamla/docs/xsds/agent/xmlszamla.xsd">
  <beallitasok>
    <szamlaagentkulcs>${esc(o.agentKey)}</szamlaagentkulcs>
    <eszamla>${o.eInvoice}</eszamla>
    <szamlaLetoltes>false</szamlaLetoltes>
    <valaszVerzio>1</valaszVerzio>
    <szamlaKulsoAzon>${esc(i.externalId)}</szamlaKulsoAzon>
  </beallitasok>
  <fejlec>
    <keltDatum>${day}</keltDatum>
    <teljesitesDatum>${day}</teljesitesDatum>
    <fizetesiHataridoDatum>${day}</fizetesiHataridoDatum>
    <fizmod>Bankkártya</fizmod>
    <penznem>HUF</penznem>
    <szamlaNyelve>hu</szamlaNyelve>
    <megjegyzes></megjegyzes>
    <rendelesSzam>${esc(i.externalId)}</rendelesSzam>
    <fizetve>true</fizetve>
  </fejlec>
  <elado></elado>
  <vevo>
    <nev>${esc(i.buyer.name)}</nev>
    <irsz>${esc(i.buyer.postalCode)}</irsz>
    <telepules>${esc(i.buyer.city)}</telepules>
    <cim>${esc(i.buyer.address)}</cim>
    <email>${esc(i.buyer.email)}</email>
    <sendEmail>true</sendEmail>
    <adoalany>1</adoalany>
    <adoszam>${esc(i.buyer.taxNumber)}</adoszam>
  </vevo>
  <tetelek>
    <tetel>
      <megnevezes>${esc(i.description)}</megnevezes>
      <mennyiseg>1</mennyiseg>
      <mennyisegiEgyseg>hó</mennyisegiEgyseg>
      <nettoEgysegar>${i.netHuf}</nettoEgysegar>
      <afakulcs>${i.vatRate}</afakulcs>
      <nettoErtek>${i.netHuf}</nettoErtek>
      <afaErtek>${i.vatHuf}</afaErtek>
      <bruttoErtek>${i.grossHuf}</bruttoErtek>
    </tetel>
  </tetelek>
</xmlszamla>
`;
}

/** Query by external id (https://docs.szamlazz.hu/agent/querying_xml/request). */
export function buildQueryXml(externalId: string, agentKey: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>
<xmlszamlaxml xmlns="http://www.szamlazz.hu/xmlszamlaxml" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.szamlazz.hu/xmlszamlaxml https://www.szamlazz.hu/szamla/docs/xsds/agentxml/xmlszamlaxml.xsd">
  <szamlaagentkulcs>${esc(agentKey)}</szamlaagentkulcs>
  <szamlaKulsoAzon>${esc(externalId)}</szamlaKulsoAzon>
</xmlszamlaxml>
`;
}

export type AgentResult = { ok: true; invoiceNumber: string; grossHuf: number | null } | { ok: false; code: string; error: string };

/**
 * Reads an invoice-generation response. HTTP 200 can still be an error: the szlahu_error* headers
 * (or an [ERR] body) decide. szlahu_szamlaszam and szlahu_error are URL-encoded.
 */
export function parseIssueResponse(status: number, headers: Headers, body: string): AgentResult {
  const code = headers.get("szlahu_error_code");
  if (code) return { ok: false, code, error: safeDecode(headers.get("szlahu_error") ?? "") };
  if (body.startsWith("[ERR]") || status >= 400) return { ok: false, code: String(status), error: body.replace(/^\[ERR\]/, "").split("------------")[0].trim().slice(0, 300) };
  const number = headers.get("szlahu_szamlaszam");
  if (!number) return { ok: false, code: "no-number", error: "a válaszban nincs számlaszám" };
  const gross = headers.get("szlahu_bruttovegosszeg");
  return { ok: true, invoiceNumber: safeDecode(number), grossHuf: gross ? Math.round(Number(gross)) : null };
}

/** Query response: the invoice number if the invoice exists, null for "unknown" (error 7). */
export function parseQueryResponse(headers: Headers, body: string): { found: string | null } | { error: string } {
  const code = headers.get("szlahu_error_code") ?? /<hibakod>(\d+)<\/hibakod>/.exec(body)?.[1];
  if (code === "7") return { found: null };
  if (code) return { error: `${code}: ${safeDecode(headers.get("szlahu_error") ?? "") || /<hibauzenet>([^<]*)</.exec(body)?.[1] || ""}` };
  const n = /<szamlaszam>([^<]+)<\/szamlaszam>/.exec(body)?.[1];
  return n ? { found: n } : { error: "ismeretlen válasz" };
}

function safeDecode(s: string) {
  try {
    return decodeURIComponent(s.replace(/\+/g, " "));
  } catch {
    return s;
  }
}
