import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, List, Section } from "@/components/legal";
import { PROVIDER } from "@/lib/legal";

export const metadata: Metadata = { title: "Adatkezelési tájékoztató" };

export default function PrivacyPage() {
  return (
    <LegalDoc title="Adatkezelési tájékoztató">
      <p>
        Ez a tájékoztató leírja, milyen személyes adatokat kezelünk a
        SzakiAjánlat használata során, milyen célból és meddig, és milyen jogaid
        vannak. A tájékoztató az Európai Parlament és a Tanács (EU) 2016/679
        rendelete (GDPR) és az információs önrendelkezési jogról és az
        információszabadságról szóló 2011. évi CXII. törvény (Infotv.) alapján
        készült.
      </p>

      <Section n={1} title="Az adatkezelő">
        <List>
          <li>Név: {PROVIDER.name}</li>
          <li>Székhely: {PROVIDER.seat}</li>
          <li>Adószám: {PROVIDER.taxNumber}</li>
          <li>E-mail: {PROVIDER.email}</li>
        </List>
        <p>
          A szakemberek által feltöltött ügyféladatok (az ügyfelek neve,
          elérhetősége, járműve, az ajánlatok) esetében nem mi vagyunk az
          adatkezelők, hanem a szakember, mi az ő megbízásából
          adatfeldolgozóként járunk el. Erről az{" "}
          <Link href="/adatfeldolgozas" className="underline">
            Adatfeldolgozási feltételek
          </Link>{" "}
          szólnak, és ebben az esetben a szakember tájékoztatja az ügyfeleit. Ha
          ügyfélként kaptál ajánlatot, a kérdéseiddel elsősorban a szakemberhez
          fordulj.
        </p>
        <p>
          Ugyanez érvényes, ha egy szakember árkalkulátorában visszahívást
          kértél: a megadott nevedet, telefonszámodat, településedet, e-mail
          címedet, megjegyzésedet és a válaszaidat a szakember kezeli, mi az ő
          megbízásából tároljuk. Ezeket 12 hónap után automatikusan töröljük. A
          visszaélések kiszűrésére az IP-címedből képzett, vissza nem fejthető
          kódot legfeljebb 24 óráig tároljuk.
        </p>
      </Section>

      <Section
        n={2}
        title="Milyen adatokat kezelünk, milyen célból és jogalapon"
      >
        <p>
          <strong>Fiók és profil.</strong> Név, e-mail cím, jelszó (csak
          titkosított, visszafejthetetlen formában), szakma, valamint amit a
          profilodban megadsz: cégnév, adószám, cím, telefonszám, logó, áfa
          beállítás. Cél: a fiók létrehozása, belépés, és hogy ezek az adatok
          megjelenjenek az ajánlataidon. Jogalap: a szerződés teljesítése (GDPR
          6. cikk (1) b) pont).
        </p>
        <p>
          <strong>Árlista és ajánlatok.</strong> Az árlistád tételei, az
          ajánlataid tartalma, állapota (elküldve, megnyitva, elfogadva), az
          ügyfél megjegyzése. Cél: a Szolgáltatás nyújtása. Jogalap: a szerződés
          teljesítése.
        </p>
        <p>
          <strong>Az ÁSZF elfogadása.</strong> Az elfogadás időpontja és a
          dokumentum változata. Cél: annak igazolása, hogy a feltételeket
          elfogadtad. Jogalap: jogos érdek (GDPR 6. cikk (1) f) pont).
        </p>
        <p>
          <strong>Belépési munkamenet.</strong> Egy véletlen azonosító a
          böngésződben (süti) és annak titkosított változata nálunk, a lejárati
          idővel. Cél: hogy bejelentkezve maradj. Jogalap: a szerződés
          teljesítése.
        </p>
        <p>
          <strong>Biztonsági és technikai adatok.</strong> IP-cím, böngésző
          típusa, a kérések ideje és a hibák. Cél: a visszaélések (például
          jelszópróbálgatás) kiszűrése és a hibák javítása. Jogalap: jogos érdek
          (a Szolgáltatás biztonsága).
        </p>
        <p>
          <strong>Kapcsolattartás.</strong> Ha írsz nekünk, az e-mail címed és a
          leveled tartalma. Cél: a kérdésed megválaszolása. Jogalap: jogos
          érdek, illetve a szerződés teljesítése.
        </p>
        <p>
          <strong>Elfelejtett jelszó.</strong> Ha új jelszót kérsz, egy egyszer
          használható, 1 óráig érvényes link titkosított változatát tároljuk, és
          a linket e-mailben elküldjük. Cél: a fiókod visszaszerzése. Jogalap: a
          szerződés teljesítése.
        </p>
        <p>
          <strong>Előfizetés és számlázás (díjköteles előfizetés esetén).</strong>{" "}
          Számlázási név, cím, adószám, e-mail cím, a választott csomag, az
          előfizetés állapota, a fizetések azonosítója és összege, valamint az
          ÁSZF elfogadásának ideje és változata. Cél: az előfizetés kezelése és a
          számla kiállítása. Jogalap: a szerződés teljesítése, a számlánál jogi
          kötelezettség (GDPR 6. cikk (1) c) pont, a számvitelről szóló 2000.
          évi C. törvény és az általános forgalmi adóról szóló 2007. évi CXXVII.
          törvény). Bankkártyaadatot nem tárolunk: a kártyát a Stripe kezeli. A
          béta időszakban nincs díjfizetés.
        </p>
        <p>
          Hirdetési vagy elemző célra nem használjuk az adataidat, nem adjuk el
          őket, és automatizált döntéshozatalt vagy profilalkotást nem végzünk.
        </p>
      </Section>

      <Section n={3} title="Meddig tároljuk az adatokat">
        <List>
          <li>
            Fiók, profil, árlista, ajánlatok: a fiók megszűnéséig, utána 30
            napon belül töröljük.
          </li>
          <li>
            Biztonsági mentések: a törlés után legfeljebb 30 napig maradhatnak
            meg, utána automatikusan törlődnek.
          </li>
          <li>
            Belépési munkamenet: legfeljebb 30 napig, illetve kijelentkezésig.
          </li>
          <li>Biztonsági és technikai naplók: legfeljebb 30 napig.</li>
          <li>
            Az ÁSZF elfogadásának adatai: a fiók megszűnése után 5 évig (az
            elévülési időig).
          </li>
          <li>Levelezés: a kérdés lezárása után legfeljebb 1 évig.</li>
          <li>Számlák és a számlázáshoz szükséges adatok: a számviteli törvény szerint 8 évig, a fiók törlése után is.</li>
          <li>Új jelszó linkje: 1 óráig érvényes, használat után érvénytelen.</li>
          <li>Kalkulátoros visszahívási kérések: 12 hónapig.</li>
        </List>
      </Section>

      <Section n={4} title="Kik férnek hozzá az adatokhoz (adatfeldolgozók)">
        <p>
          Az adatokhoz csak mi és azok a szolgáltatók férnek hozzá, akik a
          működtetésben segítenek, és csak annyira, amennyire ehhez szükséges:
        </p>
        <List>
          <li>
            <strong>Cloudflare, Inc.</strong> (101 Townsend St, San Francisco,
            CA 94107, USA): tárhely, adatbázis, a weboldal kiszolgálása és
            védelme. Az adatbázis európai adatközpontban van, a kérések
            kiszolgálása a Cloudflare világméretű hálózatán történik. Az Európai
            Unión kívülre történő adattovábbítás az EU és az USA közötti
            adatvédelmi keretrendszer (Data Privacy Framework), amelyhez a
            Cloudflare csatlakozott, valamint az Európai Bizottság általános
            szerződési feltételei alapján történik.
          </li>
          <li>
            <strong>Cloudflare Turnstile</strong> (a Cloudflare, Inc.
            szolgáltatása): robotellenőrzés a nyilvános űrlapokon (árkalkulátor,
            elfelejtett jelszó), ha be van kapcsolva. A böngésző technikai
            jellemzőit vizsgálja.
          </li>
          <li>
            <strong>Stripe Payments Europe, Limited</strong> (Írország):
            bankkártyás fizetés és az előfizetés megújítása, díjköteles
            előfizetés esetén. A Stripe a fizetéshez szükséges adatokat a saját
            adatkezelési tájékoztatója szerint is kezeli.
          </li>
          <li>
            <strong>KBOSS.hu Kft.</strong> (Számlázz.hu, Magyarország): a
            számlák kiállítása és e-mailben küldése, díjköteles előfizetés
            esetén.
          </li>
          <li>
            <strong>Resend, Inc.</strong> (USA): e-mailek küldése (például új
            jelszó linkje, értesítések), ha be van kapcsolva. Az adattovábbítás
            az Európai Bizottság általános szerződési feltételei alapján
            történik.
          </li>
          <li>
            <strong>Anthropic</strong> (USA): csak ha a szöveges tételfelismerés
            be van kapcsolva, a beírt vagy diktált szöveget dolgozza fel, hogy
            árlistatételeket ismerjen fel benne. Az adattovábbítás az Európai
            Bizottság általános szerződési feltételei alapján történik.
          </li>
        </List>
        <p>
          Ha új szolgáltatót veszünk igénybe, ezt a tájékoztatót előre
          frissítjük.
        </p>
        <p>
          A diktálás funkció a böngésződ beépített beszédfelismerését használja.
          Ezt a böngésző gyártója (például a Google vagy az Apple) végzi a saját
          feltételei szerint; a hangot mi nem kapjuk meg, csak a felismert
          szöveget.
        </p>
        <p>
          Hatóságnak csak jogszabályban előírt esetben, a hatóság kötelező
          megkeresésére adunk ki adatot.
        </p>
      </Section>

      <Section n={5} title="Az adatok biztonsága">
        <p>
          Az adatokat titkosított (HTTPS) kapcsolaton továbbítjuk, a jelszavakat
          visszafejthetetlen formában tároljuk, és minden szakember csak a saját
          adatait látja. Az ajánlat linkje egy hosszú, kitalálhatatlan
          azonosítót tartalmaz. Adatvédelmi incidens esetén a GDPR szerint
          járunk el, és ha az incidens valószínűleg magas kockázattal jár, téged
          is értesítünk.
        </p>
      </Section>

      <Section n={6} title="A jogaid">
        <List>
          <li>
            Tájékoztatást kérhetsz arról, milyen adatot kezelünk rólad, és
            másolatot kérhetsz róla (hozzáférés).
          </li>
          <li>
            Kérheted a hibás adatok javítását. A legtöbb adatot a Profil oldalon
            magad is javíthatod.
          </li>
          <li>
            Kérheted az adataid törlését, illetve a fiókod megszüntetését.
          </li>
          <li>Kérheted az adatkezelés korlátozását.</li>
          <li>Tiltakozhatsz a jogos érdeken alapuló adatkezelés ellen.</li>
          <li>
            Kérheted, hogy az általad megadott adatokat géppel olvasható
            formában kiadjuk (adathordozhatóság).
          </li>
        </List>
        <p>
          A kérésedet a {PROVIDER.email} címre küldd, lehetőleg a fiókod e-mail
          címéről, hogy azonosítani tudjunk. Legkésőbb egy hónapon belül
          válaszolunk; ez indokolt esetben további két hónappal
          meghosszabbodhat, erről értesítünk.
        </p>
      </Section>

      <Section n={7} title="Jogorvoslat">
        <p>
          Ha úgy érzed, hogy megsértettük a jogaidat, kérjük, először írj
          nekünk. Panaszt tehetsz a Nemzeti Adatvédelmi és Információszabadság
          Hatóságnál (NAIH, 1055 Budapest, Falk Miksa utca 9-11., postacím: 1363
          Budapest, Pf. 9., ugyfelszolgalat@naih.hu, www.naih.hu), és bírósághoz
          is fordulhatsz. A per a lakóhelyed vagy tartózkodási helyed szerinti
          törvényszék előtt is megindítható.
        </p>
      </Section>

      <Section n={8} title="Sütik">
        <p>
          Csak a működéshez feltétlenül szükséges sütit használunk. Részletek a{" "}
          <Link href="/sutik" className="underline">
            Sütik
          </Link>{" "}
          oldalon.
        </p>
      </Section>

      <Section n={9} title="A tájékoztató módosítása">
        <p>
          Ha a tájékoztató lényegesen változik, a változás előtt e-mailben vagy
          a Szolgáltatásban értesítünk. A mindenkori változat ezen az oldalon
          olvasható.
        </p>
      </Section>
    </LegalDoc>
  );
}
