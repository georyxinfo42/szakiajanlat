"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { BellIcon, DocIcon, HomeIcon, InboxIcon, ListIcon, PlusIcon, UsersIcon } from "./icons";

const items = [
  { href: "/app", label: "Főoldal", Icon: HomeIcon, exact: true },
  { href: "/app/ajanlatok", label: "Ajánlatok", Icon: DocIcon },
  { href: "/app/ajanlatok/uj", label: "Új", Icon: PlusIcon, primary: true },
  { href: "/app/ugyfelek", label: "Ügyfelek", Icon: UsersIcon },
  { href: "/app/arlista", label: "Árlista", Icon: ListIcon },
];

function isActive(path: string, href: string, exact?: boolean) {
  if (exact) return path === href;
  if (href === "/app/ajanlatok") return path.startsWith(href) && path !== "/app/ajanlatok/uj";
  return path.startsWith(href);
}

/** Phone: the menu at the bottom, with the orange "Új" in the middle. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav aria-label="Fő navigáció" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white pb-[env(safe-area-inset-bottom)]">
      <ul className="mx-auto grid max-w-3xl grid-cols-5">
        {items.map(({ href, label, Icon, exact, primary }) => {
          if (primary)
            return (
              <li key={href} className="flex flex-col items-center justify-center">
                <Link
                  href={href}
                  className="flex h-11 w-16 items-center justify-center rounded-2xl bg-brand-600 text-ink-900 transition-[background-color,transform] duration-150 ease-out hover:bg-[#ff8640] active:scale-95"
                  aria-label="Új ajánlat"
                >
                  <Icon className="h-7 w-7" strokeWidth={2.4} />
                </Link>
              </li>
            );
          const active = isActive(path, href, exact);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs transition-colors duration-150 ${
                  active ? "font-bold text-ink-900" : "font-medium text-ink-500 hover:text-ink-900"
                }`}
              >
                <Icon className="h-6 w-6" strokeWidth={active ? 2.4 : 2} />
                <span className="whitespace-nowrap">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function Count({ n, dark = false }: { n: number; dark?: boolean }) {
  if (!n) return null;
  return (
    <span className={`ml-auto min-w-6 rounded-lg px-1.5 text-center text-sm leading-6 font-bold ${dark ? "bg-ink-900 text-white" : "bg-brand-600 text-ink-900"}`}>
      {n > 99 ? "99+" : n}
    </span>
  );
}

type SideLink = { href: string; label: string; Icon: typeof HomeIcon; exact?: boolean; count?: number; dark?: boolean };

/** Computer: the menu in the left column. Logo on top, the company and the profile at the bottom. */
export function SideNav({ logo, footer, newLeads, unread }: { logo: ReactNode; footer: ReactNode; newLeads: number; unread: number }) {
  const path = usePathname();
  const links: SideLink[] = [
    ...items.filter((i) => !i.primary),
    { href: "/app/erdeklodok", label: "Érdeklődők", Icon: InboxIcon, count: newLeads },
    { href: "/app/ertesitesek", label: "Értesítések", Icon: BellIcon, count: unread, dark: true },
  ];
  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-[264px] flex-col bg-field px-4 pt-5 pb-5 lg:flex">
      <div className="px-2">{logo}</div>
      <Link href="/app/ajanlatok/uj" className="btn-primary mt-7 w-full">
        <PlusIcon className="h-5 w-5" strokeWidth={2.4} />
        Új ajánlat
      </Link>
      <nav aria-label="Oldalmenü" className="mt-5">
        <ul className="space-y-0.5">
          {links.map(({ href, label, Icon, exact, count, dark }) => {
            const active = isActive(path, href, exact);
            return (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-xl px-3 transition-[background-color,color] duration-150 ${
                    active ? "bg-white font-bold text-ink-900" : "font-medium text-ink-700 hover:bg-white/70 hover:text-ink-900"
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" strokeWidth={active ? 2.4 : 2} />
                  {label}
                  <Count n={count ?? 0} dark={dark} />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <div className="mt-auto">{footer}</div>
    </aside>
  );
}
