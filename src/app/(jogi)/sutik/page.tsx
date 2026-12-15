import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, Section } from "@/components/legal";
import { SESSION_COOKIE_NAME, SESSION_DAYS } from "@/lib/session-config";

export const metadata: Metadata = { title: "Sütik" };

export default function CookiesPage() {
  return (
    <LegalDoc title="Sütik (cookie-k)">
      <p>
        A süti egy kis szöveges fájl, amelyet a weboldal a böngésződben tárol. A
        SzakiAjánlat csak a működéshez feltétlenül szükséges sütit használ.
        Hirdetési, követő vagy statisztikai sütit nem használunk, és a weboldal
        nem tartalmaz harmadik féltől származó követőkódot. Ezért nem kérünk
        külön hozzájárulást a sütikhez: a feltétlenül szükséges sütikhez a
        jogszabály nem ír elő hozzájárulást (az elektronikus hírközlésről szóló
        2003. évi C. törvény 155. § (4) bekezdése).
      </p>

      <Section n={1} title="Az általunk használt sütik">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[32rem] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-300">
                <th className="py-2 pr-3 font-semibold">Név</th>
                <th className="py-2 pr-3 font-semibold">Cél</th>
                <th className="py-2 pr-3 font-semibold">Lejárat</th>
                <th className="py-2 font-semibold">Típus</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-slate-200 align-top">
                <td className="py-2 pr-3 font-mono">{SESSION_COOKIE_NAME}</td>
                <td className="py-2 pr-3">
                  Bejelentkezve tart: egy véletlen azonosítót tárol, amelyből a
                  szerver felismeri a fiókodat. Csak a bejelentkezés után jön
                  létre.
                </td>
                <td className="py-2 pr-3">
                  {SESSION_DAYS} nap, vagy kijelentkezésig
                </td>
                <td className="py-2">Feltétlenül szükséges, saját</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Ha ügyfélként egy ajánlat linkjét nyitod meg, nem helyezünk el sütit a
          böngésződben.
        </p>
        <p>
          A tárhelyszolgáltatónk (Cloudflare) a weboldal védelme érdekében,
          támadás gyanúja esetén elhelyezhet egy feltétlenül szükséges
          biztonsági sütit (például __cf_bm vagy cf_clearance), amely legfeljebb
          néhány óráig marad meg, és nem követ téged más weboldalakon.
        </p>
        <p>
          Az árkalkulátor és az elfelejtett jelszó űrlapján, ha be van
          kapcsolva, a Cloudflare Turnstile robotellenőrzése fut. Ez a böngésző
          technikai jellemzőit vizsgálja, hogy kiszűrje a gépi kitöltést. Az
          űrlap védelméhez feltétlenül szükséges, hirdetésre vagy követésre nem
          használjuk.
        </p>
      </Section>

      <Section n={2} title="Hogyan tudod törölni a sütiket">
        <p>
          A sütiket a böngésződ beállításaiban bármikor törölheted vagy
          letilthatod. Ha a bejelentkezési sütit letiltod, nem tudsz belépni a
          fiókodba.
        </p>
      </Section>

      <Section n={3} title="További információ">
        <p>
          Az adataid kezeléséről az{" "}
          <Link href="/adatkezeles" className="underline">
            Adatkezelési tájékoztató
          </Link>{" "}
          szól.
        </p>
      </Section>
    </LegalDoc>
  );
}
