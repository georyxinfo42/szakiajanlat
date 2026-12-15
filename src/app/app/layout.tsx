import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { requireUser } from "@/lib/auth";
import { BottomNav } from "@/components/bottom-nav";
import { BellIcon, InboxIcon } from "@/components/icons";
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
      ? "Lejárt az előfizetésed."
      : sub.status === "TRIAL" && sub.daysLeft <= 3
        ? `Még ${sub.daysLeft} nap próbaidő.`
        : null;
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-line bg-white">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4 lg:max-w-5xl">
          <Link href="/app" className="flex min-h-11 min-w-0 items-center font-bold">
            <span className="truncate">{user.companyName || user.name || "SzakiAjánlat"}</span>
            <BetaBadge className="shrink-0 font-normal text-ink-500" />
          </Link>
          <div className="hidden md:block">
            <BottomNav />
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/app/erdeklodok"
              className="relative flex h-11 w-11 items-center justify-center rounded-lg text-ink-900 hover:bg-field"
              aria-label={newLeads ? `Érdeklődők (${newLeads} új)` : "Érdeklődők"}
            >
              <InboxIcon />
              {newLeads > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-600 px-1 text-xs font-bold text-ink-900">
                  {newLeads > 9 ? "9+" : newLeads}
                </span>
              )}
            </Link>
            <Link
              href="/app/ertesitesek"
              className="relative flex h-11 w-11 items-center justify-center rounded-lg text-ink-900 hover:bg-field"
              aria-label={
                unread ? `Értesítések (${unread} olvasatlan)` : "Értesítések"
              }
            >
              <BellIcon />
              {unread > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink-900 px-1 text-xs font-bold text-white">
                  {unread > 9 ? "9+" : unread}
                </span>
              )}
            </Link>
            <Link href="/app/profil" className="btn-ghost text-[15px] font-medium" aria-label={`Profil: ${user.name || user.email}`}>
              Profil
            </Link>
          </div>
        </div>
      </header>
      {subBanner && (
        <Link
          href="/app/elofizetes"
          className={`block border-b border-line px-4 py-2.5 text-center font-semibold ${sub.status === "EXPIRED" ? "text-bad" : "text-brand-700"}`}
        >
          {subBanner} <span className="text-ink-900 underline underline-offset-4">Előfizetés</span>
        </Link>
      )}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-28 has-[.bottom-action]:pb-44 md:pb-10 md:has-[.bottom-action]:pb-10">
        {children}
        <LegalLinks className="mt-12 border-t border-line pt-3" />
      </main>
      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
