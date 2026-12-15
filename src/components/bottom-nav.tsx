"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DocIcon, HomeIcon, ListIcon, PlusIcon, UsersIcon } from "./icons";

const items = [
  { href: "/app", label: "Főoldal", Icon: HomeIcon, exact: true },
  { href: "/app/ajanlatok", label: "Ajánlatok", Icon: DocIcon },
  { href: "/app/ajanlatok/uj", label: "Új", Icon: PlusIcon, primary: true },
  { href: "/app/ugyfelek", label: "Ügyfelek", Icon: UsersIcon },
  { href: "/app/arlista", label: "Árlista", Icon: ListIcon },
];

export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Fő navigáció"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:static md:border-0 md:bg-transparent md:pb-0"
    >
      <ul className="mx-auto grid max-w-3xl grid-cols-5 md:flex md:gap-1">
        {items.map(({ href, label, Icon, exact, primary }) => {
          const active = exact
            ? path === href
            : href === "/app/ajanlatok"
              ? path.startsWith(href) && path !== "/app/ajanlatok/uj"
              : path.startsWith(href);
          if (primary) {
            return (
              <li key={href} className="flex justify-center md:order-last md:ml-2">
                <Link
                  href={href}
                  className="my-1.5 flex h-11 w-14 flex-col items-center justify-center rounded-lg bg-ink-900 text-white hover:bg-black md:my-0 md:h-11 md:w-auto md:shrink-0 md:flex-row md:gap-1 md:px-3 lg:px-4"
                  aria-label="Új ajánlat"
                >
                  <Icon className="h-7 w-7 md:h-5 md:w-5" />
                  <span className="hidden whitespace-nowrap text-sm font-bold lg:inline">Új ajánlat</span>
                </Link>
              </li>
            );
          }
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-t-[3px] text-xs md:min-h-11 md:flex-row md:gap-2 md:border-t-0 md:border-b-2 md:px-2.5 md:text-sm ${
                  active ? "border-ink-900 font-bold text-ink-900" : "border-transparent font-medium text-ink-500 hover:text-ink-900"
                }`}
              >
                <Icon className="h-6 w-6 md:h-5 md:w-5" />
                <span className="whitespace-nowrap md:sr-only lg:not-sr-only">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
