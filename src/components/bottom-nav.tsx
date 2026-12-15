"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { PIcon } from "./panels";

/** The one menu, on phones and computers alike: a black floating bar with three choices. */
export function BottomNav() {
  const path = usePathname();
  const isNew = path.startsWith("/app/ajanlatok/uj");
  const items = [
    { href: "/app", label: "Kezdőlap", icon: "ho" as const, active: path === "/app" },
    { href: "/app/ajanlatok/uj", label: "", icon: "plus" as const, active: isNew },
    { href: "/app/ajanlatok", label: "Ajánlatok", icon: "doc" as const, active: path.startsWith("/app/ajanlatok") && !isNew },
  ];
  return (
    <nav aria-label="Fő navigáció" className="bnav">
      {items.map((x) => (
        <Link
          key={x.href}
          href={x.href}
          className={x.label ? undefined : "pl"}
          aria-label={x.label ? undefined : "Új ajánlat"}
          aria-current={x.active ? "page" : undefined}
        >
          <PIcon name={x.icon} />
          {x.label}
        </Link>
      ))}
    </nav>
  );
}
