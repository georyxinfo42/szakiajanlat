import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { requireUser } from "@/lib/auth";
import { BottomNav, SideNav } from "@/components/bottom-nav";
import { BellIcon, InboxIcon, UserIcon } from "@/components/icons";
import { db } from "@/lib/db";
import { subscriptionState } from "@/lib/subscription";
import { BetaBadge } from "@/components/beta-badge";
import { Logo } from "@/components/logo";

function Badge({ n, dark = false }: { n: number; dark?: boolean }) {
  if (!n) return null;
  return (
    <span
      className={`absolute top-1 right-0.5 flex h-5 min-w-5 items-center justify-center rounded-md px-1 text-xs font-bold ${
        dark ? "bg-ink-900 text-white" : "bg-brand-600 text-ink-900"
      }`}
    >
      {n > 9 ? "9+" : n}
    </span>
  );
}

const iconLink = "relative flex h-11 w-10 items-center justify-center rounded-xl text-ink-900 transition-colors duration-150 hover:bg-field";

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
  const company = user.companyName || user.name || user.email;
  return (
    <div className="flex min-h-full flex-1 flex-col lg:pl-[264px]">
      <SideNav
        newLeads={newLeads}
        unread={unread}
        logo={
          <Logo href="/app">
            <BetaBadge />
          </Logo>
        }
        footer={
          <Link href="/app/profil" className="flex min-h-14 items-center gap-3 rounded-xl px-3 transition-colors duration-150 hover:bg-white/70">
            <UserIcon className="h-5 w-5 shrink-0" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{company}</span>
              <span className="block text-sm text-ink-500">Profil</span>
            </span>
          </Link>
        }
      />
      <header className="sticky top-0 z-20 bg-white shadow-[0_1px_0_var(--color-line)] lg:hidden">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-1 px-3 md:h-16 md:px-4">
          <Logo href="/app">
            <BetaBadge />
          </Logo>
          <div className="flex items-center">
            <Link href="/app/erdeklodok" className={iconLink} aria-label={newLeads ? `Érdeklődők (${newLeads} új)` : "Érdeklődők"}>
              <InboxIcon />
              <Badge n={newLeads} />
            </Link>
            <Link href="/app/ertesitesek" className={iconLink} aria-label={unread ? `Értesítések (${unread} olvasatlan)` : "Értesítések"}>
              <BellIcon />
              <Badge n={unread} dark />
            </Link>
            <Link href="/app/profil" className={iconLink} aria-label={`Profil: ${company}`}>
              <UserIcon />
            </Link>
          </div>
        </div>
      </header>
      {subBanner && (
        <Link
          href="/app/elofizetes"
          className={`block bg-field px-4 py-2.5 text-center font-semibold ${sub.status === "EXPIRED" ? "text-bad" : "text-brand-700"}`}
        >
          {subBanner} <span className="text-ink-900 underline underline-offset-4">Előfizetés</span>
        </Link>
      )}
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-28 has-[.bottom-action]:pb-44 md:px-6 lg:max-w-4xl lg:px-10 lg:pt-10 lg:pb-12 lg:has-[.bottom-action]:pb-12">
        {children}
        <LegalLinks className="mt-14 border-t border-line pt-3" />
      </main>
      <div className="lg:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
