import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, List, Section } from "@/components/legal";
import { PROVIDER } from "@/lib/legal";

export const metadata: Metadata = { title: "Adatfeldolgozási feltételek" };

export default function DataProcessingPage() {
  return (
    <LegalDoc title="Adatfeldolgozási feltételek">
      <p>
        Ezek a feltételek az{" "}
        <Link href="/aszf" className="underline">
          Általános Szerződési Feltételek
        </Link>{" "}
        részét képezik, és a GDPR 28. cikke szerinti adatfeldolgozási
        szerződésnek minősülnek. Akkor jönnek létre, amikor a szakember a
        regisztrációkor elfogadja az ÁSZF-et.
      </p>

      <Section n={1} title="A felek és a szerepek">
        <p>
          A SzakiAjánlatban a szakember (a továbbiakban: Adatkezelő) rögzíti a
          saját ügyfelei adatait. Ezeknek az adatoknak az Adatkezelő az
          adatkezelője: ő dönt arról, kinek az adatait, milyen célból és meddig
          rögzíti. A Szolgáltató ({PROVIDER.name}, {PROVIDER.seat}, a
          továbbiakban: Adatfeldolgozó) ezeket az adatokat kizárólag az
          Adatkezelő megbízásából, a Szolgáltatás nyújtása érdekében kezeli.
        </p>
        <p>
          A szakember saját fiókadatainak (név, e-mail, profil) a Szolgáltató az
          adatkezelője; ezekre az{" "}
          <Link href="/adatkezeles" className="underline">
            Adatkezelési tájékoztató
          </Link>{" "}
          vonatkozik.
        </p>
      </Section>

      <Section n={2} title="Az adatfeldolgozás tárgya, jellege és célja">
        <List>
          <li>
            Érintettek köre: az Adatkezelő ügyfelei és az ügyfelek
            kapcsolattartói, akiknek az Adatkezelő árajánlatot készít, valamint
            akik az Adatkezelő árkalkulátorában visszahívást kérnek
            (érdeklődők).
          </li>
          <li>
            Adatok köre: név, telefonszám, e-mail cím, cím, megjegyzés, jármű
            adatai (rendszám, gyártmány, típus, évjárat, kilométeróra állás,
            műszaki vizsga lejárata), az ajánlatok tartalma, az ajánlat
            megnyitásának és elfogadásának ideje, az ügyfél megjegyzése;
            érdeklődőknél a név, telefonszám, település, e-mail cím,
            megjegyzés és a kalkulátorban adott válaszok.
          </li>
          <li>
            Műveletek: tárolás, megjelenítés az Adatkezelő számára, árajánlat
            (PDF és link) készítése, az ügyfél válaszának rögzítése, értesítés
            küldése az Adatkezelőnek, törlés.
          </li>
          <li>
            Cél: az Adatkezelő árajánlatainak elkészítése, elküldése és nyomon
            követése.
          </li>
          <li>
            Időtartam: a szerződés fennállása, utána a 8. pont szerinti
            törlésig. Az érdeklődők személyes adatait az Adatfeldolgozó 12
            hónap után automatikusan törli.
          </li>
        </List>
        <p>
          Különleges adatot (például egészségügyi adatot) a Szolgáltatásban nem
          szabad rögzíteni. Az Adatkezelő felel azért, hogy az ügyfelei adatait
          jogszerűen, megfelelő jogalappal rögzíti, és hogy az ügyfeleit az
          adatkezelésről tájékoztatja.
        </p>
      </Section>

      <Section n={3} title="Utasítások">
        <p>
          Az Adatfeldolgozó az adatokat csak az Adatkezelő utasításai szerint
          kezeli. Az utasításokat az Adatkezelő a Szolgáltatás használatával (az
          adatok rögzítésével, módosításával, törlésével, az ajánlat
          elküldésével) és írásban adja. Ha az Adatfeldolgozó szerint egy
          utasítás jogszabályba ütközik, erről az Adatkezelőt haladéktalanul
          tájékoztatja. Az Adatfeldolgozó az adatokat saját célra nem használja
          fel, nem adja el, és harmadik félnek nem adja ki, kivéve ha jogszabály
          kötelezi; ilyenkor erről az Adatkezelőt előre tájékoztatja, ha ezt
          jogszabály nem tiltja.
        </p>
      </Section>

      <Section n={4} title="Titoktartás és biztonság">
        <p>
          Az adatokhoz csak azok a személyek férhetnek hozzá, akiknek erre a
          Szolgáltatás üzemeltetéséhez szükségük van, és akik titoktartást
          vállaltak. Az Adatfeldolgozó a GDPR 32. cikke szerinti megfelelő
          technikai és szervezési intézkedéseket alkalmaz, különösen:
        </p>
        <List>
          <li>titkosított (HTTPS) adattovábbítás;</li>
          <li>
            az Adatkezelők adatainak elkülönítése: minden szakember csak a saját
            adatait éri el;
          </li>
          <li>jelszavak visszafejthetetlen tárolása, munkamenetek lejárata;</li>
          <li>
            az ügyfél csak a neki szóló ajánlatot látja, egy hosszú,
            kitalálhatatlan linken;
          </li>
          <li>
            a visszaélések korlátozása (például a próbálkozások számának
            korlátozása);
          </li>
          <li>rendszeres biztonsági mentés.</li>
        </List>
      </Section>

      <Section n={5} title="További adatfeldolgozók">
        <p>
          Az Adatkezelő általános felhatalmazást ad arra, hogy az Adatfeldolgozó
          további adatfeldolgozót vegyen igénybe. A jelenlegi további
          adatfeldolgozók: Cloudflare, Inc. (101 Townsend St, San Francisco, CA
          94107, USA), tárhely, adatbázis és robotellenőrzés (Turnstile);
          Resend, Inc. (USA), e-mail értesítések, ha be van kapcsolva;
          Anthropic (USA), szöveges tételfelismerés, csak ha be van kapcsolva.
          Az Európai Unión kívülre történő adattovábbítás az EU és az USA közötti
          adatvédelmi keretrendszer (Data Privacy Framework) és az Európai
          Bizottság általános szerződési feltételei alapján történik.
        </p>
        <p>
          Új további adatfeldolgozó bevonásáról az Adatfeldolgozó legalább 15
          nappal előre e-mailben értesíti az Adatkezelőt. Az Adatkezelő ez ellen
          tiltakozhat, és ha a felek nem jutnak megegyezésre, a szerződést
          felmondhatja. Az Adatfeldolgozó a további adatfeldolgozóval legalább
          ugyanilyen adatvédelmi kötelezettségeket köt ki, és felel azok
          teljesítéséért.
        </p>
      </Section>

      <Section n={6} title="Az érintettek jogai és az együttműködés">
        <p>
          Ha egy érintett (az Adatkezelő ügyfele) közvetlenül az
          Adatfeldolgozóhoz fordul, az Adatfeldolgozó a kérést haladéktalanul
          továbbítja az Adatkezelőnek, és maga nem válaszol rá érdemben. Az
          Adatkezelő a legtöbb kérést (betekintés, javítás, törlés) maga is
          teljesítheti a Szolgáltatásban. Ha ehhez segítség kell, az
          Adatfeldolgozó észszerű mértékben segít, ahogy a GDPR 32-36. cikke
          szerinti kötelezettségek (biztonság, incidensek kezelése,
          hatásvizsgálat, előzetes konzultáció) teljesítésében is.
        </p>
      </Section>

      <Section n={7} title="Adatvédelmi incidens">
        <p>
          Ha az Adatfeldolgozó az Adatkezelő adatait érintő adatvédelmi
          incidensről tudomást szerez, erről az Adatkezelőt indokolatlan
          késedelem nélkül, lehetőség szerint 48 órán belül, e-mailben értesíti.
          Az értesítés tartalmazza az incidens jellegét, az érintett adatok és
          érintettek körét (ha ismert), a valószínű következményeket és a
          megtett intézkedéseket, hogy az Adatkezelő eleget tudjon tenni a
          bejelentési kötelezettségének.
        </p>
      </Section>

      <Section n={8} title="Az adatok törlése a szerződés végén">
        <p>
          A szerződés megszűnése előtt az Adatkezelő lementheti az ajánlatait
          (például PDF-ben). A szerződés megszűnése után az Adatfeldolgozó az
          Adatkezelő adatait 30 napon belül törli, a biztonsági mentésekből
          pedig további legfeljebb 30 nap alatt törlődnek, kivéve ha jogszabály
          a megőrzésüket írja elő. Az Adatkezelő által a Szolgáltatásban törölt
          adatokra ugyanez vonatkozik.
        </p>
      </Section>

      <Section n={9} title="Ellenőrzés">
        <p>
          Az Adatfeldolgozó az Adatkezelő írásbeli kérésére rendelkezésre
          bocsátja azokat az információkat, amelyek ezeknek a feltételeknek a
          betartását igazolják. Helyszíni ellenőrzésre előzetes egyeztetés után,
          észszerű időpontban, az Adatkezelő költségére kerülhet sor.
        </p>
      </Section>

      <Section n={10} title="Egyéb">
        <p>
          A felelősségre az ÁSZF szabályai irányadók, a GDPR 82. cikkében
          foglaltak sérelme nélkül. Ezekre a feltételekre a magyar jog és a GDPR
          az irányadó. Kapcsolat: {PROVIDER.email}.
        </p>
      </Section>
    </LegalDoc>
  );
}
