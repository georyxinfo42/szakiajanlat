"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { DocIcon, HomeIcon, PlusIcon } from "./icons";

const items = [
  { href: "/app", label: "Kezdőlap", Icon: HomeIcon },
  { href: "/app/ajanlatok/uj", label: "Új ajánlat", Icon: PlusIcon, primary: true },
  { href: "/app/ajanlatok", label: "Ajánlatok", Icon: DocIcon },
];

function isActive(path: string, href: string) {
  if (href === "/app") return path === href;
  if (href === "/app/ajanlatok") return path.startsWith(href) && !path.startsWith("/app/ajanlatok/uj");
  return path.startsWith(href);
}

/** The one menu, on phones and computers alike: a floating bar at the bottom with three choices. */
export function BottomNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Fő navigáció"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-[calc(14px+env(safe-area-inset-bottom))]"
    >
      <ul className="pointer-events-auto flex w-full max-w-[420px] gap-1 rounded-[24px] bg-white p-1.5 shadow-[0_8px_28px_rgb(0_0_0/0.16)]">
        {items.map(({ href, label, Icon, primary }) => {
          const active = isActive(path, href);
          return (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex min-h-[54px] flex-col items-center justify-center rounded-[18px] text-[13px] font-semibold transition-[background-color,color,transform] duration-150 active:scale-95 ${
                  primary
                    ? "bg-brand-600 text-ink-900 hover:bg-[#ff8640]"
                    : active
                      ? "bg-[#eeeeeb] text-ink-900"
                      : "text-ink-500 hover:text-ink-900"
                }`}
              >
                <Icon className="h-6 w-6" strokeWidth={primary || active ? 2.4 : 2} />
                <span className="whitespace-nowrap">{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
