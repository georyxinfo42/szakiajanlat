// The quote PDF document. Rendered in the browser (components/pdf-button.tsx) – react-pdf cannot run
// in the Cloudflare Worker – and in Node only by the tests. No server-only imports here.
import {
  Document,
  Font,
  Image,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import { lineTotals, quoteTotals, vatLabel } from "../calc";
import { formatDate, formatHuf, formatQty } from "../format";

export const PDF_FONT_FILES = {
  regular: "Roboto-Regular.ttf",
  bold: "Roboto-Bold.ttf",
} as const;

let fontsRegistered = false;
/** Registers Roboto (needed for ő/ű). `src`: URLs in the browser, file paths in Node. Idempotent. */
export function registerPdfFonts(src: { regular: string; bold: string }) {
  if (fontsRegistered) return;
  Font.register({
    family: "Roboto",
    fonts: [
      { src: src.regular, fontWeight: 400 },
      { src: src.bold, fontWeight: 700 },
    ],
  });
  // never split Hungarian words with hyphens
  Font.registerHyphenationCallback((word) => [word]);
  fontsRegistered = true;
}

/** Only our own logo URLs (/logo/…, absolute or relative) or PNG/JPEG data URLs are embedded. */
export function pdfLogoSource(src: string | null | undefined): string | null {
  if (!src) return null;
  if (/^data:image\/(png|jpe?g);base64,/.test(src)) return src;
  if (
    /^(https?:\/\/[^/\s]+)?\/logo\/[a-z0-9]+\/[A-Za-z0-9_-]+\.(png|jpg)$/.test(
      src,
    )
  )
    return src;
  return null;
}

export type PdfQuote = {
  number: string;
  title: string;
  createdAt: Date;
  validUntil: Date | null;
  notes: string;
  discountPercent: number;
  vatMode: string;
  vatRate: number;
  odometerKm: number | null;
  items: {
    name: string;
    unit: string;
    quantity: number;
    materialUnitPrice: number;
    laborUnitPrice: number;
  }[];
  customer: {
    name: string;
    phone: string;
    email: string;
    address: string;
  } | null;
  vehicle: {
    plate: string;
    make: string;
    model: string;
    year: number | null;
    inspectionExpiry: Date | null;
  } | null;
  seller: {
    name: string;
    companyName: string;
    taxNumber: string;
    address: string;
    phone: string;
    email: string;
    /** /logo/… URL (made absolute in the browser) or a data URL */
    logoUrl: string | null;
  };
};

const BRAND = "#c2410c";
const INK = "#1c2433";
const MUTED = "#6b7587";
const LINE = "#e2e8f0";

const s = StyleSheet.create({
  page: {
    fontFamily: "Roboto",
    fontSize: 9.5,
    color: INK,
    paddingTop: 36,
    paddingBottom: 56,
    paddingHorizontal: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 18,
  },
  logo: { width: 90, height: 60, objectFit: "contain" },
  // stands in for the logo when there is none
  wordmark: { maxWidth: 220, fontSize: 18, fontWeight: 700, color: BRAND },
  sellerBox: { alignItems: "flex-end", maxWidth: 260 },
  sellerName: { fontSize: 13, fontWeight: 700 },
  muted: { color: MUTED },
  titleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 2,
    borderBottomColor: BRAND,
    paddingBottom: 6,
    marginBottom: 12,
  },
  title: { fontSize: 22, fontWeight: 700, color: BRAND, letterSpacing: 1 },
  meta: { alignItems: "flex-end" },
  twoCol: { flexDirection: "row", gap: 16, marginBottom: 14 },
  box: {
    flex: 1,
    borderWidth: 1,
    borderColor: LINE,
    borderRadius: 4,
    padding: 8,
  },
  boxLabel: {
    fontSize: 8,
    color: MUTED,
    textTransform: "uppercase",
    marginBottom: 3,
    fontWeight: 700,
  },
  bold: { fontWeight: 700 },
  workTitle: { fontSize: 12, fontWeight: 700, marginBottom: 8 },
  th: {
    flexDirection: "row",
    backgroundColor: "#f1f5f9",
    paddingVertical: 5,
    paddingHorizontal: 4,
    fontWeight: 700,
    fontSize: 8.5,
  },
  tr: {
    flexDirection: "row",
    paddingVertical: 5,
    paddingHorizontal: 4,
    borderBottomWidth: 1,
    borderBottomColor: LINE,
  },
  cNo: { width: 18 },
  cName: { flex: 1, paddingRight: 6 },
  cQty: { width: 50, textAlign: "right" },
  cUnit: { width: 34, paddingLeft: 4 },
  cMat: { width: 66, textAlign: "right" },
  cLab: { width: 66, textAlign: "right" },
  cTot: { width: 74, textAlign: "right" },
  totals: { marginTop: 12, marginLeft: "auto", width: 250 },
  totRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 2.5,
  },
  grand: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 4,
    paddingTop: 6,
    borderTopWidth: 1.5,
    borderTopColor: INK,
  },
  grandText: { fontSize: 13, fontWeight: 700 },
  grandValue: { fontSize: 13, fontWeight: 700, color: BRAND },
  notes: {
    marginTop: 18,
    padding: 8,
    backgroundColor: "#f8fafc",
    borderRadius: 4,
  },
  signRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 40,
  },
  signLine: {
    width: 180,
    borderTopWidth: 1,
    borderTopColor: MUTED,
    paddingTop: 4,
    textAlign: "center",
    color: MUTED,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: MUTED,
  },
});

export function QuotePdf({ q }: { q: PdfQuote }) {
  const vatRate = q.vatMode === "AAM" ? 0 : q.vatRate;
  const t = quoteTotals(q.items, q.discountPercent, vatRate);
  const sellerTitle = q.seller.companyName || q.seller.name;
  const logo = pdfLogoSource(q.seller.logoUrl);

  return (
    <Document
      title={`Árajánlat ${q.number}`}
      author={sellerTitle}
      language="hu"
    >
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          {logo ? (
            // eslint-disable-next-line jsx-a11y/alt-text
            <Image src={logo} style={s.logo} />
          ) : (
            <Text style={s.wordmark}>{sellerTitle}</Text>
          )}
          <View style={s.sellerBox}>
            <Text style={s.sellerName}>{sellerTitle}</Text>
            {q.seller.companyName && q.seller.name ? (
              <Text>{q.seller.name}</Text>
            ) : null}
            {q.seller.address ? <Text>{q.seller.address}</Text> : null}
            {q.seller.taxNumber ? (
              <Text>Adószám: {q.seller.taxNumber}</Text>
            ) : null}
            {q.seller.phone ? <Text>Tel.: {q.seller.phone}</Text> : null}
            {q.seller.email ? <Text>{q.seller.email}</Text> : null}
          </View>
        </View>

        <View style={s.titleRow}>
          <Text style={s.title}>ÁRAJÁNLAT</Text>
          <View style={s.meta}>
            <Text style={s.bold}>Szám: {q.number}</Text>
            <Text>Kelt: {formatDate(q.createdAt)}</Text>
            {q.validUntil ? (
              <Text>Érvényes: {formatDate(q.validUntil)}</Text>
            ) : null}
          </View>
        </View>

        <View style={s.twoCol}>
          <View style={s.box}>
            <Text style={s.boxLabel}>Megrendelő</Text>
            {q.customer ? (
              <>
                <Text style={s.bold}>{q.customer.name}</Text>
                {q.customer.address ? <Text>{q.customer.address}</Text> : null}
                {q.customer.phone ? <Text>{q.customer.phone}</Text> : null}
                {q.customer.email ? <Text>{q.customer.email}</Text> : null}
              </>
            ) : (
              <Text style={s.muted}>Nincs megadva</Text>
            )}
          </View>
          {q.vehicle ? (
            <View style={s.box}>
              <Text style={s.boxLabel}>Jármű</Text>
              <Text style={s.bold}>{q.vehicle.plate}</Text>
              {q.vehicle.make || q.vehicle.model ? (
                <Text>
                  {[q.vehicle.make, q.vehicle.model].filter(Boolean).join(" ")}
                  {q.vehicle.year ? ` (${q.vehicle.year})` : ""}
                </Text>
              ) : null}
              {q.odometerKm != null ? (
                <Text>Km-óra állás: {formatQty(q.odometerKm)} km</Text>
              ) : null}
              {q.vehicle.inspectionExpiry ? (
                <Text>
                  Műszaki vizsga: {formatDate(q.vehicle.inspectionExpiry)}
                </Text>
              ) : null}
            </View>
          ) : null}
        </View>

        {q.title ? <Text style={s.workTitle}>{q.title}</Text> : null}

        <View style={s.th} fixed>
          <Text style={s.cNo}>#</Text>
          <Text style={s.cName}>Megnevezés</Text>
          <Text style={s.cQty}>Menny.</Text>
          <Text style={s.cUnit}>Egys.</Text>
          <Text style={s.cMat}>Anyag/egys.</Text>
          <Text style={s.cLab}>Munka/egys.</Text>
          <Text style={s.cTot}>Összesen</Text>
        </View>
        {q.items.map((it, i) => (
          <View key={i} style={s.tr} wrap={false}>
            <Text style={s.cNo}>{i + 1}.</Text>
            <Text style={s.cName}>{it.name}</Text>
            <Text style={s.cQty}>{formatQty(it.quantity)}</Text>
            <Text style={s.cUnit}>{it.unit}</Text>
            <Text style={s.cMat}>
              {it.materialUnitPrice ? formatHuf(it.materialUnitPrice) : "-"}
            </Text>
            <Text style={s.cLab}>
              {it.laborUnitPrice ? formatHuf(it.laborUnitPrice) : "-"}
            </Text>
            <Text style={s.cTot}>{formatHuf(lineTotals(it).total)}</Text>
          </View>
        ))}

        <View style={s.totals} wrap={false}>
          <View style={s.totRow}>
            <Text>Anyagköltség</Text>
            <Text>{formatHuf(t.materialTotal)}</Text>
          </View>
          <View style={s.totRow}>
            <Text>Munkadíj</Text>
            <Text>{formatHuf(t.laborTotal)}</Text>
          </View>
          {t.discount > 0 ? (
            <View style={s.totRow}>
              <Text>
                Kedvezmény ({String(t.discountPercent).replace(".", ",")}%)
              </Text>
              <Text>−{formatHuf(t.discount)}</Text>
            </View>
          ) : null}
          <View style={s.totRow}>
            <Text style={s.bold}>Nettó összesen</Text>
            <Text style={s.bold}>{formatHuf(t.net)}</Text>
          </View>
          <View style={s.totRow}>
            <Text>
              {q.vatMode === "AAM" ? "ÁFA" : vatLabel(q.vatMode, vatRate)}
            </Text>
            <Text>{q.vatMode === "AAM" ? "nincs" : formatHuf(t.vat)}</Text>
          </View>
          <View style={s.grand}>
            <Text style={s.grandText}>Fizetendő</Text>
            <Text style={s.grandValue}>{formatHuf(t.gross)}</Text>
          </View>
          {q.vatMode === "AAM" ? (
            <Text style={[s.muted, { marginTop: 4, fontSize: 8 }]}>
              Alanyi adómentes, az ár ÁFÁ-t nem tartalmaz.
            </Text>
          ) : null}
        </View>

        {q.notes ? (
          <View style={s.notes} wrap={false}>
            <Text style={s.boxLabel}>Megjegyzés</Text>
            <Text>{q.notes}</Text>
          </View>
        ) : null}

        <View style={s.signRow} wrap={false}>
          <Text style={s.signLine}>Ajánlattevő</Text>
          <Text style={s.signLine}>Megrendelő</Text>
        </View>

        <View style={s.footer} fixed>
          <Text>
            {sellerTitle} · Árajánlat {q.number}
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `${pageNumber} / ${totalPages} oldal`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
