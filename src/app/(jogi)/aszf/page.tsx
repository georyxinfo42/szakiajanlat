import type { Metadata } from "next";
import Link from "next/link";
import { LegalDoc, List, Section } from "@/components/legal";
import { PROVIDER } from "@/lib/legal";
import { TRIAL_DAYS } from "@/lib/subscription";
import { PLAN_IDS, PLANS, planGrossHuf } from "@/lib/plans";
import { formatHuf } from "@/lib/format";
import { SELLER } from "@/lib/seller";

// DRAFT, to be reviewed by a lawyer before the paid launch (see src/lib/legal.ts).

export const metadata: Metadata = { title: "Általános Szerződési Feltételek" };

export default function TermsPage() {
  return (
    <LegalDoc title="Általános Szerződési Feltételek">
      <Section n={1} title="A szolgáltató adatai">
        <List>
          <li>Név: {PROVIDER.name}</li>
          <li>Székhely: {PROVIDER.seat}</li>
          <li>Cégjegyzékszám vagy nyilvántartási szám: {PROVIDER.regNumber}</li>
          <li>Adószám: {PROVIDER.taxNumber}</li>
          <li>E-mail: {PROVIDER.email}</li>
          <li>Telefon: {PROVIDER.phone}</li>
          <li>
            Tárhelyszolgáltató: Cloudflare, Inc. (101 Townsend St, San
            Francisco, CA 94107, USA)
          </li>
        </List>
        <p>
          A továbbiakban: Szolgáltató. A szerződés nyelve magyar. A szerződés
          elektronikus úton jön létre, írásbeli szerződésnek minősül, a
          Szolgáltató iktatja, és a felhasználó a fiókjában eléri a hozzá
          tartozó adatokat.
        </p>
      </Section>

      <Section n={2} title="A szolgáltatás">
        <p>
          A SzakiAjánlat egy interneten elérhető program (a továbbiakban:
          Szolgáltatás), amellyel szakemberek a saját árlistájukból tételes
          árajánlatot készíthetnek, azt PDF-ben és linken elküldhetik az
          ügyfelüknek, az ügyfél pedig a linken elfogadhatja vagy elutasíthatja
          az ajánlatot.
        </p>
        <p>
          A Kalkulátor csomagban a Felhasználó nyilvános árkalkulátor linket is
          kap. Ezen a Felhasználó ügyfelei a Felhasználó árai alapján
          tájékoztató ársávot látnak, és visszahívást kérhetnek. Az ársáv nem
          ajánlat; a pontos árat a Felhasználó adja meg.
        </p>
        <p>
          A Szolgáltatás vállalkozásoknak, egyéni vállalkozóknak és más,
          gazdasági tevékenységük körében eljáró személyeknek szól (a
          továbbiakban: Felhasználó). A Szolgáltatást fogyasztóként, saját
          magáncélra nem lehet igénybe venni. A Felhasználó a regisztrációval
          kijelenti, hogy a gazdasági tevékenysége körében jár el.
        </p>
      </Section>

      <Section n={3} title="Regisztráció és fiók">
        <p>
          A Szolgáltatás regisztrációval vehető igénybe. A szerződés akkor jön
          létre, amikor a Felhasználó a regisztrációs űrlapot elküldi, és
          elfogadja ezt az ÁSZF-et és az Adatkezelési tájékoztatót. A
          Felhasználó felel azért, hogy a megadott adatai valósak, és hogy a
          jelszavát senkinek nem adja ki. A fiókjával végzett műveletekért a
          Felhasználó felel.
        </p>
      </Section>

      <Section n={4} title="Béta időszak, díjak">
        <p>
          A Szolgáltatás jelenleg béta (próba) időszakban működik. A béta
          időszak alatt a Szolgáltatás díjmentes, és a Felhasználónak semmilyen
          fizetési kötelezettsége nincs. A béta időszak alatt egyes funkciók
          változhatnak, bekerülhetnek vagy megszűnhetnek, és előfordulhat, hogy
          a Szolgáltatás átmenetileg nem érhető el.
        </p>
        <p>
          A béta időszak végét a Szolgáltató legalább 30 nappal előre, e-mailben
          és a Szolgáltatásban jelzi. Utána új felhasználóknak {TRIAL_DAYS}{" "}
          napos ingyenes próbaidő jár, majd a következő havi díjak érvényesek:
        </p>
        <List>
          {PLAN_IDS.map((p) => (
            <li key={p}>
              {PLANS[p].name} csomag: {formatHuf(PLANS[p].netHuf)} + áfa, azaz{" "}
              {formatHuf(planGrossHuf(p))} havonta{SELLER.vat === "AAM" ? " (alanyi adómentes)" : ""}
            </li>
          ))}
        </List>
        <p>
          Díjköteles előfizetés csak a Felhasználó kifejezett megrendelésével
          jön létre: ha a Felhasználó nem fizet elő, a fiókja díjjal nem
          terheli, de új ajánlatot nem tud készíteni.
        </p>
      </Section>

      <Section n={5} title="Előfizetés, fizetés, számla">
        <p>
          Az előfizetést a Felhasználó a Szolgáltatás Előfizetés oldalán, a
          számlázási adatai és adószáma megadásával és ennek az ÁSZF-nek az
          elfogadásával rendeli meg. A díjat bankkártyával, a Stripe fizetési
          szolgáltatón keresztül, havonta előre kell megfizetni. Az előfizetés a
          Felhasználó lemondásáig havonta, ugyanazon a napon megújul, és a
          Stripe a díjat automatikusan levonja.
        </p>
        <p>
          A Szolgáltatás a díj sikeres levonása után érhető el a megfizetett
          időszakra. Ha a levonás nem sikerül, a Stripe néhány napon belül
          újrapróbálja; ha ez sem sikerül, az előfizetés megszűnik, és a
          Szolgáltatás a megfizetett időszak végéig használható.
        </p>
        <p>
          Csomagváltás: magasabb csomagra váltáskor az új csomag azonnal
          használható, a magasabb díjat a következő fordulónaptól kell fizetni;
          alacsonyabb csomagra váltáskor a váltás a következő fordulónapon lép
          életbe. Részarányos díj vagy visszatérítés egyik esetben sincs.
        </p>
        <p>
          A lemondás a folyó időszak végén lép hatályba, a már kifizetett
          időszakra a Szolgáltatás tovább használható, a díj nem jár vissza.
          Lemondani és bankkártyát cserélni az Előfizetés oldalon lehet.
        </p>
        <p>
          A Szolgáltató minden levont díjról számlát állít ki a Számlázz.hu
          rendszerében, amelyet a Felhasználó e-mailben kap meg. A díjak
          változását a Szolgáltató legalább 30 nappal előre jelzi; ha a
          Felhasználó ezt nem fogadja el, az előfizetését a változás előtt
          lemondhatja.
        </p>
      </Section>

      <Section
        n={6}
        title="A Felhasználó felelőssége az áraiért és az ajánlataiért"
      >
        <p>
          Az árlistában szereplő alapárak csak tájékoztató jellegű
          kiindulópontok, nem piaci ajánlások. A Felhasználó maga határozza meg
          az árait, maga állítja össze és küldi el az árajánlatait, és kizárólag
          ő felel azok tartalmáért: az árakért, a mennyiségekért, az áfa helyes
          kezeléséért, a számításokért, a vállalt határidőkért és a munka
          elvégzéséért.
        </p>
        <p>
          Az árajánlat és az ügyfél elfogadása a Felhasználó és az ügyfele
          között jön létre. A Szolgáltató ebben nem szerződő fél, nem közvetítő,
          és nem felel a Felhasználó és az ügyfele közötti jogviszonyért. A
          diktálásból vagy szövegből automatikusan felismert tételeket a
          Felhasználónak elküldés előtt ellenőriznie kell.
        </p>
        <p>
          A Felhasználó felel azért, hogy az ügyfelei adatait jogszerűen kezeli.
          Ezekre az adatokra az{" "}
          <Link href="/adatfeldolgozas" className="underline">
            Adatfeldolgozási feltételek
          </Link>{" "}
          vonatkoznak, amelyek ennek az ÁSZF-nek az 1. mellékletét képezik. Ez
          vonatkozik a kalkulátorban visszahívást kérő érdeklődők adataira is:
          ezeknek az adatkezelője a Felhasználó, a Szolgáltató az
          adatfeldolgozó.
        </p>
      </Section>

      <Section n={7} title="Tiltott használat">
        <List>
          <li>
            a Szolgáltatás jogellenes célra, megtévesztő vagy jogsértő tartalom
            küldésére való használata;
          </li>
          <li>más személy adatainak jogalap nélküli feltöltése;</li>
          <li>
            a Szolgáltatás működésének zavarása, feltörése, automatizált tömeges
            lekérdezése;
          </li>
          <li>a fiók átadása vagy továbbértékesítése.</li>
        </List>
        <p>
          Ilyen esetben a Szolgáltató a fiókot előzetes értesítés nélkül
          felfüggesztheti vagy megszüntetheti.
        </p>
      </Section>

      <Section n={8} title="A Szolgáltató felelőssége">
        <p>
          A Szolgáltató a Szolgáltatást a tőle elvárható gondossággal
          üzemelteti, de nem vállalja, hogy az hibátlanul és megszakítás nélkül
          működik, különösen a béta időszakban. A Szolgáltató nem felel a
          Felhasználó elmaradt hasznáért, elmaradt megrendeléséért, az
          ügyfeleivel szembeni igényekért, és azokért a károkért, amelyek a
          Felhasználó által megadott hibás adatokból vagy árakból származnak.
        </p>
        <p>
          A Szolgáltató felelőssége, amennyire jogszabály ezt lehetővé teszi, a
          béta időszakban a közvetlen károkra és legfeljebb 50 000 Ft összegre,
          díjköteles előfizetésnél a kárt megelőző 12 hónapban kifizetett
          előfizetési díj összegére korlátozódik. Ez a korlátozás nem vonatkozik
          a szándékosan, súlyos gondatlansággal okozott, valamint az életet,
          testi épséget vagy egészséget megkárosító szerződésszegésért való
          felelősségre.
        </p>
        <p>
          A Felhasználó maga felel azért, hogy a számára fontos ajánlatokat
          (például PDF-ben) a saját eszközén is megőrizze.
        </p>
      </Section>

      <Section n={9} title="A szerződés megszűnése">
        <p>
          A Felhasználó a szerződést bármikor, indoklás nélkül felmondhatja:
          ehhez írjon a {PROVIDER.email} címre a fiókja e-mail címéről. A
          Szolgáltató a fiókot és a hozzá tartozó adatokat az{" "}
          <Link href="/adatkezeles" className="underline">
            Adatkezelési tájékoztató
          </Link>{" "}
          szerint törli.
        </p>
        <p>
          A Szolgáltató a szerződést 30 napos határidővel, e-mailben
          felmondhatja, a 7. pontban írt esetekben pedig azonnali hatállyal. Ha
          a Szolgáltató a Szolgáltatást megszünteti, a Felhasználónak legalább
          30 napot ad az adatai lementésére.
        </p>
      </Section>

      <Section n={10} title="Szellemi tulajdon">
        <p>
          A Szolgáltatás programja, kinézete és szövegei a Szolgáltató
          tulajdonában állnak. A Felhasználó által feltöltött adatok (árlista,
          ügyfelek, ajánlatok, logó) a Felhasználóé maradnak; a Szolgáltató
          ezeket csak a Szolgáltatás nyújtásához használja.
        </p>
      </Section>

      <Section n={11} title="Az ÁSZF módosítása">
        <p>
          A Szolgáltató az ÁSZF-et módosíthatja. A módosítást legalább 15 nappal
          a hatálybalépése előtt e-mailben vagy a Szolgáltatásban közli. Ha a
          Felhasználó a módosítást nem fogadja el, a szerződést a
          hatálybalépésig felmondhatja; ha a Szolgáltatást azután is használja,
          a módosítást elfogadottnak kell tekinteni.
        </p>
      </Section>

      <Section n={12} title="Panaszok, kapcsolat">
        <p>
          Kérdést, panaszt a {PROVIDER.email} címre lehet küldeni. A Szolgáltató
          15 napon belül válaszol.
        </p>
      </Section>

      <Section n={13} title="Irányadó jog, jogviták">
        <p>
          A szerződésre a magyar jog, különösen a Polgári Törvénykönyvről szóló
          2013. évi V. törvény és az elektronikus kereskedelmi szolgáltatásokról
          szóló 2001. évi CVIII. törvény az irányadó. A felek a vitáikat
          elsősorban egyeztetéssel rendezik. Ha ez nem vezet eredményre, a
          jogvitára a Szolgáltató székhelye szerint illetékes magyar bíróság
          dönt, ha jogszabály ettől eltérően nem rendelkezik.
        </p>
      </Section>
      <Section n={14} title="Mellékletek">
        <p>
          1. melléklet:{" "}
          <Link href="/adatfeldolgozas" className="underline">
            Adatfeldolgozási feltételek (adatfeldolgozói megállapodás)
          </Link>
        </p>
      </Section>
    </LegalDoc>
  );
}
