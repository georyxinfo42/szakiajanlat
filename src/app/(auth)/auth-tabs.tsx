import Link from "next/link";

/** Belépés / Regisztráció: two addresses, one switch between them. */
export function AuthTabs({ current, trade }: { current: "be" | "re"; trade?: string }) {
  return (
    <nav className="sw" aria-label="Belépés vagy regisztráció">
      <Link href="/belepes" aria-current={current === "be" ? "page" : undefined}>
        Belépés
      </Link>
      <Link href={trade ? `/regisztracio?szakma=${trade}` : "/regisztracio"} aria-current={current === "re" ? "page" : undefined}>
        Regisztráció
      </Link>
    </nav>
  );
}
