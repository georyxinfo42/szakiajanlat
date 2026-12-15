# DIZAJN ÉS SZÖVEG: a SzakiAjánlat ne nézzen ki AI-sablonnak

A gazda visszajelzése: a szövegek AI-szagúak és helyenként túl hosszúak, a dizájn sablonos. **A letisztultság viszont tetszik neki, az maradjon.** A feladat: kevesebb szöveg, saját arculat, ugyanaz a működés.

## 0. Mikor és hogyan

- Ha a `FELADAT.md` még fut: fejezd be az éppen futó fázist, commitold, **csináld meg ezt a fájlt, és utána folytasd** a következő fázissal. Onnantól minden új képernyő ezek szerint készüljön. Ahol a `FELADAT.md` mást mond a kinézetről vagy a kezdőlap szövegéről, ott ez az érvényes. Minden más szabálya marad (külön ág, nincs push a `master`-re, nincs `--remote`).
- Ugyanazon az ágon dolgozz, külön commitokban: (1) alapok, (2) kezdőlap és belépés, (3) app képernyők, (4) ügyféloldalak, (5) szövegek átnézése.
- Működést, adatbázist, számítást ne változtass. Teszt csak ott módosulhat, ahol a szöveg változott; ellenőrzést ne gyengíts.
- A fájl végén egy kész HTML-minta van. **Ez az irányadó kép.** Mentsd ki ideiglenesen a projekten kívülre, nyisd meg böngészőben 1200 és 390 px szélesen, és ahhoz igazíts. Ne másold be nyersen, a meglévő komponensekbe és Tailwind-tokenekbe építsd át.
- Előtte és utána készíts képernyőképet ugyanazokról az oldalakról. Ha az `impeccable` skill elérhető, a végén azzal nézesd át.

## 1. Mitől sablonos most

- A kezdőlap kb. 470 szó. A „béta” nyolcszor, az „ingyenes” hatszor szerepel benne.
- Minden kezdőlap-kellék megvan: címke a főcím fölött, kétszínű főcím, telefonkeret, „Ismerős?” három kártyával, három számozott kör, kilenc zöld pipa, szakma-buborékok, árkártya újabb pipákkal, záró narancs sáv. Ugyanazt mondja el négyszer.
- Az appban minden ugyanabban a lekerekített, árnyékos, keretes kártyában ül, ezért semmi nem fontosabb a többinél. Az állapotokat pasztell sárga, zöld és piros dobozok jelzik.
- Szinte minden képernyő magyarázó bekezdéssel nyit.

## 2. Arculat

**Ötlet:** az app maga az árajánlatlap. Vonalazott sorok, jobbra zárt összegek, vastag vonal a végösszeg fölött. A legnagyobb betű mindig az ár.

| Elem | Érték |
|---|---|
| Háttér | fehér `#ffffff`, másodlagos mező `#f3f3f1` |
| Szöveg | `#161616`, halvány `#666666` |
| Vonal | `#dcdcdc`, hangsúlyos vonal 3 px `#161616` |
| Jelzőnarancs | `#ff6a13`, rajta **fekete** szöveg, soha nem fehér |
| Narancs szövegként | csak `#b23c00` |
| Siker / hiba | `#0b6b3a` / `#b3261e`, színes szövegként, doboz nélkül |
| Betű | Archivo (`next/font/google`, `latin` + `latin-ext`, `wdth` tengellyel), címek 750 súly, 108% szélesség |
| Számok | mindenhol `tabular-nums` |
| Sarok | gomb és mező 8 px, árajánlatlap 4 px |
| Árnyék | csak a kezdőlapi árajánlatlapon |

- Képernyőnként **egy** narancs gomb: a fő teendő. A többi vonalas vagy aláhúzott szöveg.
- Lista = vonallal elválasztott sorok, nem kártyák. A `card` osztályt vezesd ki; keret csak beviteli mezőn, választógombon és az árajánlatlapon marad.
- Választható lehetőségek: egybefüggő, vonallal osztott sáv, a kijelölt fekete alapon fehér (lásd a kalkulátort a mintában).
- Állapot = színes szó a sorban, nem buborék.
- Telefonon a fő gomb alul, hüvelykujjnyira. Érintőfelület legalább 44 px, fókuszkeret látszik, a szöveg kontrasztja legalább 4,5:1.
- A PDF kinézetéhez most ne nyúlj.

**Ne legyen:** színátmenet, üveghatás, buborékcímke főcím fölött, kétszínű főcím, számozott kör, pipás lista, ikon minden sor előtt, telefonkeret, emoji, csupa nagybetűs feliratocska, pasztell doboz, görgetésre beúszó elem.

## 3. Szövegszabályok

1. Egy gondolat egyszer szerepeljen. A béta ingyenessége a kezdőlapon kétszer: a gomb alatt és az árnál.
2. Magyarázó szöveg képernyőnként legfeljebb egy rövid mondat, és csak ha nélküle elakadna valaki. Ha a gomb felirata elmondja, a mondat törlendő.
3. Úgy írj, ahogy egy szaki telefonon mondaná. Tegezd a szakit, magázd az ügyfelét.
4. Gomb = az, ami történik: „Link küldése”, „Mentés”. Nem „Próbáld ki most ingyen”.
5. Tiltott: profi, modern, hatékony, egyszerűen és gyorsan, pár kattintás, gyötrés, „Ismerős?”, „Nincs több…”, „nem csak… hanem”, költői kérdés, hármas felsorolás díszből, felkiáltójel, gondolatjel mondat közben.
6. Ne ígérj olyat, ami nincs kész. Az „Árkalkulátor” sor csak akkor kerüljön a kezdőlapra, ha a nyilvános oldala és az érdeklődők listája működik.
7. Fejlesztői szöveg felhasználónak soha nem látszhat (`npm run…`, `PaymentProvider`).
8. Jogi oldalaknál csak a tördelés és a betű változzon, a tartalom nem.

## 4. Új szövegek

**Kezdőlap:** négy rész, a minta szerint: narancs nyitó az árajánlatlappal, „Amit tud”, ár, három kérdés. Legfeljebb 180 szó. A szövegeket vedd át a mintából szó szerint. A szakmaváltó ott is működjön. A „Regisztráció” és a „Demó” a meglévő oldalakra vigyen. Oldalcím: „SzakiAjánlat: árajánlat szakiknak”.

| Hol | Most | Legyen |
|---|---|---|
| Regisztráció cím | Ingyenes regisztráció + „A béta alatt ingyenes, bankkártya nélkül.” | Regisztráció (alcím nélkül) |
| Belépés, demó | Csak körülnéznél? Próbáld ki a demót / Kitalált szereplők és adatok… | Demó, kitalált adatokkal |
| Belépés, demó hiba | A demó fiókok nincsenek betöltve. Futtasd: npm run db:seed | A demó most nem elérhető. |
| Főoldal | Szia, [név]! + öt statisztikakártya | Cégnév a fejlécben. „Válaszra vár” és az összeg nagyban, alatta a várakozó ajánlatok soronként. Lent az időszak: „Elfogadva, 4 ajánlat” és az összeg. Az időszakváltó marad. |
| Főoldal, emlékeztető | Küldj emlékeztetőt (külön blokk) | A várakozó sorban: „4 napja küldted”, narancs szöveggel |
| Főoldal, üres | Még nincs ajánlatod. Kezdd az elsővel: diktáld be a munkát… | Itt lesznek az ajánlataid. + gomb |
| Új ajánlat, üres | Még nincs tétel. Diktáld be a munkát, vagy válassz az árlistádból. | Diktáld be, vagy válassz az árlistából. |
| Diktálás után | Javasolt tételek. Ellenőrizd, és add hozzá őket: | Ezt értettem: |
| Árlista | Állítsd be a saját áraidat, az ajánlatok ezekből készülnek. Minden ár nettó. + sárga doboz | Nettó árak. Írd át a sajátodra. |
| Profil | Ezek az adatok jelennek meg az árajánlataidon. | (törlendő) |
| Ajánlat küldése | Az ügyfél a linken megnézi az ajánlatot, és egy gombnyomással elfogadja vagy elutasítja. | (törlendő) |
| Kalkulátor alcím | Saját link, ahol az ügyfél pár kérdés után ársávot lát a te áraidból, és visszahívást kérhet… | Egy link, ahol az ügyfél a te áraidból kap ársávot. |
| Kalkulátor beállítása | A kalkulátor N tételt használ az árlistádból… (3 mondat) | Amíg jóvá nem hagyod az árakat, az ügyfél semmit nem lát. |
| Kalkulátor állapotok | 1–2 mondatos dobozok | Működik / Kikapcsolva / Hagyd jóvá az árakat / Hiányzik egy tétel / Kalkulátor csomag kell hozzá |
| Kalkulátor, árak | 1. Nézd át az árakat + 3 mondat | Áraid (nettó, az árlistádat is átírja) |
| Kalkulátor, megosztás | 2. Oszd meg a linket + négypontos lista | Link. Alatta egy sor: Facebookra, Google-cégprofilba, SMS-be. |
| Előfizetés, béta | A nyilvános béta alatt minden funkció ingyenes… (2 mondat) | A béta ingyenes. Szólunk, mielőtt fizetős lesz. |

A többi képernyőn ugyanezekkel a szabályokkal menj végig: hibaüzenetek, üres állapotok, értesítések, SMS- és e-mail-szövegek, `/a/[token]`, `/k/[slug]`. Ahol a hossza jogi vagy pénzügyi ok miatt kell (tájékoztató ár, áfa, fizetés), maradjon a lényeg.

## 5. Kész, ha

- `npm run lint`, `npm test`, `npm run build` zöld, és 360, 390, 768 és 1200 px-en semmi nem lóg ki.
- A kezdőlap legfeljebb 180 szó (írd le a mért számot előtte és utána).
- A forrásban nincs `shadow-sm`, `rounded-2xl`, `rounded-3xl`, `bg-amber-50`, `bg-green-50`, `bg-red-50`, `bg-brand-50`, és a 3. pont tiltott szavai sem szerepelnek a felületen.
- A hosszú magyar nevek és a milliós összegek telefonon sem törnek szét.
- A `PROGRESS.md`-ben ott van, mi változott, és a végén adsz egy listát: melyik oldalt milyen címen nézheti meg a gazda.

## 6. A minta (irányadó kép, nem bemásolandó kód)

```html
<!DOCTYPE html>
<html lang="hu">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>SzakiAjánlat új arculat</title>
<meta name="claude:search" content="Dizájnminta a SzakiAjánlat árajánlat-készítő apphoz: új kezdőlap narancs mezővel és egy valódi árajánlatlappal, alatta három telefonképernyő (főoldal, ajánlat, ügyfél-kalkulátor). Szakmaváltó és kattintható kalkulátor van benne. Más néven redesign, UI mockup, landing page terv.">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..112,400..800&display=swap">
<style>
:root{color-scheme:light;--o:#ff6a13;--o-dark:#b23c00;--ink:#161616;--mut:#666;--line:#dcdcdc;--field:#f3f3f1;--ok:#0b6b3a}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:#fff;color:var(--ink);font:400 16px/1.5 Archivo,"Segoe UI",Arial,sans-serif;font-variant-numeric:tabular-nums;overflow-x:clip;-webkit-text-size-adjust:100%}
h1,h2,h3,p,ul,dl,dd,dt,fieldset,legend{margin:0;padding:0;border:0}ul{list-style:none}
h1,h2{font-weight:750;font-stretch:108%;letter-spacing:-.02em;line-height:1.05;text-wrap:balance}
a{color:inherit;text-underline-offset:3px}button,input{font:inherit;color:inherit}button{cursor:pointer}
:focus-visible{outline:3px solid var(--ink);outline-offset:3px}
.in{width:min(100% - 40px,1080px);margin-inline:auto}
.b{display:inline-flex;align-items:center;justify-content:center;min-height:52px;padding:0 22px;border:0;border-radius:8px;background:var(--o);color:var(--ink);font-weight:700;text-decoration:none}
.b.k{background:var(--ink);color:#fff}.b.l{background:none;padding-inline:6px;text-decoration:underline;font-weight:600}
@media(prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style>
</head>
<body>

<style>
.hero{background:var(--o)}
.nav{display:flex;align-items:center;justify-content:space-between;padding-block:18px;font-weight:600}
.logo{font-size:20px;font-weight:800;font-stretch:108%;letter-spacing:-.02em}.logo small{margin-left:6px;font-size:14px;font-weight:500;letter-spacing:0}
.h2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.05fr);gap:56px;padding-top:44px;align-items:start}
.h2 h1{font-size:clamp(38px,5.4vw,60px)}
.h2 p.s{margin:18px 0 26px;font-size:19px;line-height:1.45;max-width:34ch}
.act{display:flex;flex-wrap:wrap;gap:8px 16px}
.act+p{margin-top:14px;font-size:15px}
.demo{margin-bottom:-90px}
.tab{display:flex;gap:18px;margin-bottom:10px}
.tab button{min-height:44px;padding:0;border:0;border-bottom:2px solid transparent;background:none;font-weight:600}
.tab button[aria-pressed=true]{border-color:var(--ink)}
.say{margin-bottom:16px;font-size:20px;line-height:1.4;font-weight:500;min-height:3.9em}
.say mark{background:none;color:inherit;font-weight:750;border-bottom:3px solid var(--ink)}
.sheet{background:#fff;padding:24px 26px 26px;border-radius:4px;box-shadow:0 18px 40px -18px rgb(60 20 0/.5)}
.sheet .t{display:flex;justify-content:space-between;gap:12px;font-size:14px;color:var(--mut)}
.sheet h2{margin:4px 0 14px;font-size:24px}
.r{display:grid;grid-template-columns:minmax(0,1fr) auto auto;gap:4px 18px;padding-block:11px;border-top:1px solid var(--line)}
.r span:nth-child(2){color:var(--mut);white-space:nowrap}.r span:last-child{min-width:6.2em;text-align:right;white-space:nowrap}
.sub{display:flex;justify-content:space-between;padding-block:11px;border-top:1px solid var(--line);color:var(--mut)}
.tot{display:flex;justify-content:space-between;align-items:baseline;gap:12px;padding-top:12px;border-top:3px solid var(--ink);font-weight:750;font-size:18px}.tot b{font-size:28px;letter-spacing:-.02em;white-space:nowrap}
@media(max-width:820px){.h2{grid-template-columns:minmax(0,1fr);gap:34px;padding-top:22px}.sheet{padding:20px 18px}.r{gap:4px 12px}.r span:last-child{min-width:5.4em}.tot b{font-size:24px}}
</style>
<header class="hero"><div class="in">
  <div class="nav"><span class="logo">SzakiAjánlat<small>béta</small></span><a href="#belso">Belépés</a></div>
  <div class="h2">
    <div>
      <h1>Bemondod a munkát, kész az árajánlat.</h1>
      <p class="s">A te áraiddal számol. Az ügyfél linken kapja meg, és ott el is fogadja.</p>
      <div class="act"><a class="b k" href="#belso">Regisztráció</a><a class="b l" href="#belso">Demó</a></div>
      <p>A béta ingyenes.</p>
    </div>
    <div class="demo">
      <div class="tab" id="tabs" role="group" aria-label="Szakma"></div>
      <p class="say" id="say"></p>
      <div class="sheet" id="sheet"></div>
    </div>
  </div>
</div></header>

<style>
.mid{padding-top:168px}
.mid h2,.fq h2{font-size:30px}
.do{margin-top:20px}.do div{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,2fr);gap:4px 32px;padding-block:16px;border-top:1px solid var(--line)}.do dt{font-weight:700}
.pr{display:grid;grid-template-columns:minmax(0,.8fr) minmax(0,2fr);gap:8px 32px;align-items:end;margin-top:72px;padding-top:24px;border-top:3px solid var(--ink)}
.pr strong{font-size:72px;line-height:.95;font-weight:750;font-stretch:108%;letter-spacing:-.04em;white-space:nowrap}
.fq{margin-top:72px}.fq details{border-top:1px solid var(--line)}.fq details:first-of-type{margin-top:18px}.fq summary{min-height:56px;padding-block:15px;font-weight:650;cursor:pointer}.fq details p{padding-bottom:18px;max-width:60ch}
.ft{display:flex;flex-wrap:wrap;gap:6px 22px;margin-top:64px;padding-block:22px 64px;border-top:1px solid var(--line);font-size:15px;color:var(--mut)}
@media(max-width:820px){.mid{padding-top:146px}.do div,.pr{grid-template-columns:minmax(0,1fr)}}
</style>
<main class="in mid">
  <h2>Amit tud</h2>
  <dl class="do">
    <div><dt>Árlista</dt><dd>11 szakmához kész tételek. Átírod a saját áraidra.</dd></div>
    <div><dt>Ügyfél-link</dt><dd>SMS-ben vagy Viberen küldöd. Szólunk, ha megnyitotta vagy elfogadta.</dd></div>
    <div><dt>PDF</dt><dd>A logóddal, 27% áfával vagy alanyi mentesen.</dd></div>
    <div><dt>Árkalkulátor</dt><dd>Saját link, ahol az ügyfél maga kap ársávot, és visszahívást kér.</dd></div>
    <div><dt>Autószerelőknek</dt><dd>Rendszám, kilométer, és jelzés a műszaki lejárta előtt 30 nappal.</dd></div>
  </dl>
  <div class="pr"><strong>0 Ft</strong><p>a béta végéig. Utána várhatóan havi 4 990 Ft + áfa. Előre szólunk, és magától semmi nem vonódik le.</p></div>
  <section class="fq">
    <h2>Kérdések</h2>
    <details open><summary>Kell telepíteni?</summary><p>Nem, böngészőben fut. A telefon kezdőképernyőjére is kiteheted.</p></details>
    <details><summary>Honnan tudja az áraimat?</summary><p>Az árlistádból. Egyszer beállítod, utána abból dolgozik.</p></details>
    <details><summary>Mi lesz a béta után?</summary><p>Írunk, mielőtt fizetős lesz. Ha nem kéred, nem kell tenned semmit.</p></details>
  </section>
  <p class="ft"><span>SzakiAjánlat</span><span>ÁSZF</span><span>Adatkezelés</span><span>Impresszum</span></p>
</main>

<style>
.ins{background:var(--field);padding-block:56px 72px}
.ins h2{font-size:30px}.ins>.in>p{margin-top:8px;color:var(--mut)}
.ph{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));gap:32px 28px;margin-top:30px;align-items:start}
.ph figure{margin:0}.ph figcaption{margin-bottom:10px;font-weight:650}
.s1{display:flex;flex-direction:column;min-height:640px;background:#fff;border:1px solid #cfcfcb;border-radius:22px;overflow:clip}
.bar{display:flex;justify-content:space-between;align-items:center;padding:16px 18px 10px;font-weight:700}.bar a{font-weight:500;font-size:15px}
.bd{flex:1;padding:8px 18px 18px}
.big{font-size:38px;font-weight:750;font-stretch:108%;letter-spacing:-.03em;line-height:1.05;white-space:nowrap}
.mt{color:var(--mut);font-size:15px}
.li{margin-top:20px}.li li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 12px;padding-block:12px;border-top:1px solid var(--line)}.li b{font-weight:650}.li span{color:var(--mut);font-size:15px}.li b:nth-child(2){white-space:nowrap}.li .late{color:var(--o-dark);font-weight:600}.li .yes{color:var(--ok);font-weight:600}
.hd{margin-top:26px;font-weight:700}
.pad{padding:12px 18px 18px}.pad .b{width:100%}
.seg{display:grid;gap:18px;margin-top:16px}.seg legend{margin-bottom:8px;font-weight:650}
.op{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border:1px solid #bdbdb8;border-radius:8px;overflow:clip}
.op label{position:relative;display:grid;place-items:center;min-height:48px;padding:4px 6px;text-align:center;font-size:15px;line-height:1.2}.op label+label{border-left:1px solid #bdbdb8}
.op input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:pointer}.op label:has(:checked){background:var(--ink);color:#fff;font-weight:650}.op label:has(:focus-visible){outline:3px solid var(--o);outline-offset:-3px}
.out{padding:16px 18px 18px;border-top:3px solid var(--ink)}.out .n{margin-block:2px 4px;font-size:27px;font-weight:750;letter-spacing:-.03em;white-space:nowrap}.out .b{width:100%;margin-top:12px}
</style>
<section class="ins" id="belso"><div class="in">
  <h2>Az app belülről</h2>
  <p>Kitalált nevek és összegek. A kalkulátor kattintható.</p>
  <div class="ph">
    <figure><figcaption>Főoldal</figcaption><div class="s1">
      <div class="bar"><span>Kovács Burkolás</span><a href="#belso">Profil</a></div>
      <div class="bd">
        <p class="mt">Válaszra vár</p><p class="big">1 284 000 Ft</p>
        <ul class="li" id="wait"></ul>
        <p class="hd">December</p>
        <ul class="li" style="margin-top:8px"><li><span>Elfogadva, 4 ajánlat</span><b>862 000 Ft</b></li></ul>
      </div>
      <div class="pad"><button class="b" type="button">Új ajánlat</button></div>
    </div></figure>
    <figure><figcaption>Ajánlat</figcaption><div class="s1">
      <div class="bar"><span>2026/0042</span><a href="#belso">Szerkesztés</a></div>
      <div class="bd">
        <h3 style="font-size:24px;line-height:1.15;letter-spacing:-.02em">Fürdőszoba felújítás</h3><p class="mt">Nagy Andrea, Vác</p>
        <ul class="li"><li><b>Padlóburkolás</b><b>114 000 Ft</b><span>12 m² × 9 500 Ft</span></li><li><b>Csempézés</b><b>262 500 Ft</b><span>25 m² × 10 500 Ft</span></li><li><b>Lábazat</b><b>20 000 Ft</b><span>8 fm × 2 500 Ft</span></li><li><span>Áfa 27%</span><span>107 055 Ft</span></li></ul>
        <p class="tot"><span>Fizetendő</span><b>503 555 Ft</b></p>
        <p class="mt" style="margin-top:16px">Ma 14.20-kor megnyitotta.</p>
      </div>
      <div class="pad"><button class="b" type="button">Link küldése</button></div>
    </div></figure>
    <figure><figcaption>Kalkulátor, ahogy az ügyfél látja</figcaption><div class="s1">
      <div class="bar"><span>Minta Klíma</span><a href="#belso">Hívás</a></div>
      <div class="bd"><h3 style="font-size:24px;line-height:1.15;letter-spacing:-.02em">Mennyibe kerül a klíma?</h3><form class="seg" id="calc"></form></div>
      <div class="out" aria-live="polite"><p class="mt">Készülékkel, felszereléssel</p><p class="n" id="n"></p><p class="mt">Tájékoztató ár, nem ajánlat.</p><button class="b" type="button">Visszahívást kérek</button></div>
    </div></figure>
  </div>
</div></section>

<script>
{
const $=i=>document.getElementById(i),nb=' ',ft=n=>String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g,nb)+nb+'Ft';
const D=[
 {l:'Burkoló',s:'<mark>Tizenkét</mark> négyzetméter padló, <mark>huszonöt</mark> négyzetméter csempe, <mark>nyolc</mark> méter lábazat.',t:'Fürdőszoba felújítás',r:[['Padlóburkolás',12,'m²',9500],['Csempézés',25,'m²',10500],['Lábazat',8,'fm',2500]]},
 {l:'Festő',s:'<mark>Hatvan</mark> négyzetméter glettelés és festés, <mark>húsz</mark> négyzetméter takarás, <mark>két</mark> ajtó.',t:'Nappali festése',r:[['Glettelés, festés',60,'m²',3000],['Takarás',20,'m²',450],['Ajtó mázolása',2,'db',15500]]},
 {l:'Autószerelő',s:'Első fékbetét csere, <mark>másfél</mark> óra, plusz <mark>egy</mark> garnitúra betét.',t:'Fékbetét csere',r:[['Munkadíj',1.5,'óra',15000],['Fékbetét garnitúra',1,'db',18000]]}];
const show=i=>{const d=D[i],net=d.r.reduce((s,r)=>s+r[1]*r[3],0);
 $('tabs').innerHTML=D.map((x,k)=>`<button type="button" data-k="${k}" aria-pressed="${k===i}">${x.l}</button>`).join('');
 $('say').innerHTML='„'+d.s+'”';
 $('sheet').innerHTML=`<p class="t"><span>Árajánlat</span><span>2026/0042</span></p><h2>${d.t}</h2>${d.r.map(r=>`<p class="r"><span>${r[0]}</span><span>${String(r[1]).replace('.',',')}${nb}${r[2]}</span><span>${ft(r[1]*r[3])}</span></p>`).join('')}<p class="sub"><span>Áfa 27%</span><span>${ft(net*.27)}</span></p><p class="tot"><span>Fizetendő</span><b>${ft(net*1.27)}</b></p>`};
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b){const k=+b.dataset.k;show(k);$('tabs').children[k].focus()}});show(0);
$('wait').innerHTML=[['Nagy Andrea',503555,'ma megnyitotta',''],['Szabó Péter',418445,'4 napja küldted','late'],['Tóthné Varga Éva',362000,'tegnap küldted','']].map(([n,a,w,c])=>`<li><b>${n}</b><b>${ft(a)}</b><span class="${c}">${w}</span></li>`).join('');
const Q=[['n','Hány helyiségbe?',{1:'1',2:'2',3:'3'}],['m','Mekkora egy helyiség?',{250:'25 m² alatt',280:'25–40 m²',390:'40 m² fölött'}],['t','Milyen messze lesz a kültéri?',{a:'3 m-ig',b:'3–6 m',x:'Nem tudom'}],['f','Milyen a fal?',{6:'Tégla',14:'Beton',x:'Nem tudom'}]],A={n:'1',m:'280',t:'b',f:'6'};
$('calc').innerHTML=Q.map(([i,q,o])=>`<fieldset><legend>${q}</legend><div class="op">${Object.entries(o).map(([v,l])=>`<label><input type="radio" name="${i}" id="c-${i}-${v}" value="${v}"${A[i]===v?' checked':''}>${l.replace(/(\d) /g,'$1'+nb)}</label>`).join('')}</div></fieldset>`).join('');
const price=()=>{const n=+A.n,[p,q]={a:[1.5,3],b:[3,6],x:[2,7]}[A.t],[u,v]=A.f==='x'?[6,14]:[+A.f,+A.f],b=(+A.m+65+12)*1e3,lo=n*(b+p*8800+u*1e3),hi=n*(b+q*8800+v*1e3),s=1e4;$('n').textContent=ft(Math.floor(lo/s)*s).replace(nb+'Ft','')+nb+'–'+nb+ft(Math.ceil(hi/s)*s)};
$('calc').addEventListener('input',e=>{A[e.target.name]=e.target.value;price()});price();
}
</script>
</body>
</html>
```
