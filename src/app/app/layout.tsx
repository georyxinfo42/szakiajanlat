import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { requireUser } from "@/lib/auth";
import { BottomNav } from "@/components/bottom-nav";
import { BellIcon, InboxIcon, UserIcon } from "@/components/icons";
import { db } from "@/lib/db";
import { subscriptionState } from "@/lib/subscription";
import { BetaBadge } from "@/components/beta-badge";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const user = await requireUser();
  const unread = await db.notification.count({
    where: { userId: user.id, readAt: null },
  });
  const newLeads = await db.lead.count({ where: { userId: user.id, readAt: null } });
  const sub = subscriptionState(user);
  const subBanner =
    sub.status === "EXPIRED"
      ? "Lejárt az előfizetésed. Új ajánlathoz fizess elő."
      : sub.status === "TRIAL" && sub.daysLeft <= 3
        ? `Még ${sub.daysLeft} nap van a próbaidőből.`
        : null;
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 lg:max-w-5xl">
          <Link
            href="/app"
            className="flex items-center gap-2 text-lg font-extrabold"
          >
            <span>
              Szaki<span className="text-brand-600">Ajánlat</span>
            </span>
            <BetaBadge />
          </Link>
          <div className="hidden md:block">
            <BottomNav />
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/app/erdeklodok"
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink-700 hover:bg-slate-100"
              aria-label={newLeads ? `Érdeklődők (${newLeads} új)` : "Érdeklődők"}
            >
              <InboxIcon />
              {newLeads > 0 && (
                <span className="absolute top-1 right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-bold text-white">
                  {newLeads > 9 ? "9+" : newLeads}
                </span>
              )}
            </Link>
            <Link
              href="/app/ertesitesek"
              className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink-700 hover:bg-slate-100"
              aria-label={
                unread ? `Értesítések (${unread} olvasatlan)` : "Értesítések"
              }
            >
              <BellIcon />
              {unread > 0 && (
                <span className="absolute top-1 right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <Link
              href="/app/profil"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-700 hover:bg-slate-100"
              aria-label={`Profil: ${user.name || user.email}`}
            >
              <UserIcon />
            </Link>
          </div>
        </div>
      </header>
      {subBanner && (
        <Link
          href="/app/elofizetes"
          className={`block px-4 py-2 text-center text-sm font-semibold ${sub.status === "EXPIRED" ? "bg-red-600 text-white" : "bg-amber-100 text-amber-900"}`}
        >
          {subBanner} <span className="underline">Előfizetés</span>
        </Link>
      )}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-28 md:pb-10">
        {children}
        <LegalLinks className="mt-12 border-t border-slate-200 pt-4" />
      </main>
      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
