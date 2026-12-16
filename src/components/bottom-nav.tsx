"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./panels";

const MORE = ["/app/profil", "/app/kalkulator", "/app/elofizetes", "/app/ertesitesek", "/app/osszesito"];

/** The one menu: bottom on phones, left on computers. Mechanics (and anyone with vehicles) get "Autók". */
export function BottomNav({ showCars }: { showCars: boolean }) {
  const path = usePathname();
  const under = (p: string) => path === p || path.startsWith(`${p}/`);
  const tabs: { href: string; label: string; icon: IconName; active: boolean }[] = [
    { href: "/app", label: "Ajánlatok", icon: "doc", active: path === "/app" || under("/app/ajanlatok") || under("/app/erdeklodok") },
    { href: "/app/ugyfelek", label: "Ügyfelek", icon: "us", active: under("/app/ugyfelek") },
    ...(showCars ? [{ href: "/app/jarmuvek", label: "Autók", icon: "car" as const, active: under("/app/jarmuvek") }] : []),
    { href: "/app/arlista", label: "Áraim", icon: "tag", active: under("/app/arlista") },
    { href: "/app/profil", label: "Továbbiak", icon: "mo", active: MORE.some(under) || (!showCars && under("/app/jarmuvek")) },
  ];
  return (
    <nav aria-label="Menü" className="nv">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} aria-current={t.active ? "page" : undefined}>
          <span>
            <Icon name={t.icon} />
          </span>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
