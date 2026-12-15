import type { Metadata } from "next";
import { LegalDoc, List, Section } from "@/components/legal";
import { PROVIDER } from "@/lib/legal";

export const metadata: Metadata = { title: "Impresszum" };

export default function ImprintPage() {
  return (
    <LegalDoc title="Impresszum">
      <Section n={1} title="Üzemeltető">
        <List>
          <li>Név: {PROVIDER.name}</li>
          <li>Székhely: {PROVIDER.seat}</li>
          <li>Cégjegyzékszám vagy nyilvántartási szám: {PROVIDER.regNumber}</li>
          <li>Adószám: {PROVIDER.taxNumber}</li>
          <li>E-mail: {PROVIDER.email}</li>
          <li>Telefon: {PROVIDER.phone}</li>
        </List>
      </Section>
      <Section n={2} title="Tárhelyszolgáltató">
        <List>
          <li>Cloudflare, Inc., 101 Townsend St, San Francisco, CA 94107, USA</li>
          <li>Web: cloudflare.com</li>
        </List>
      </Section>
    </LegalDoc>
  );
}
