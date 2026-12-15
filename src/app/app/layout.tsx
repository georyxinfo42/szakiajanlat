import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BottomNav } from "@/components/bottom-nav";
import { subscriptionState } from "@/lib/subscription";
import { BetaBadge } from "@/components/beta-badge";
import { Logo } from "@/components/logo";
import { initials } from "@/components/panels";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const user = await requireUser();
  const sub = subscriptionState(user);
  const subBanner =
    sub.status === "EXPIRED"
      ? "Lejárt az előfizetésed."
      : sub.status === "TRIAL" && sub.daysLeft <= 3
        ? `Még ${sub.daysLeft} nap próbaidő.`
        : null;
  const company = user.companyName || user.name || user.email;
  return (
    <div className="app-shell flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[980px] items-center gap-2.5 px-4 py-3">
        <Logo href="/app">
          <BetaBadge />
        </Logo>
        <Link href="/app/profil" className="hdr-av" aria-label={`Beállítások: ${company}`}>
          {initials(company)}
        </Link>
      </header>
      {subBanner && (
        <Link
          href="/app/elofizetes"
          className={`mx-auto mb-3 block w-[calc(100%-2rem)] max-w-[948px] rounded-2xl bg-[#f4f4f1] px-4 py-2.5 text-center font-semibold ${sub.status === "EXPIRED" ? "text-bad" : "text-brand-700"}`}
        >
          {subBanner} <span className="text-ink-900 underline underline-offset-4">Előfizetés</span>
        </Link>
      )}
      <main className="mx-auto w-full max-w-[980px] flex-1 px-4 pb-[130px] has-[.bottom-action]:pb-48 md:has-[.bottom-action]:pb-[130px]">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
