import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BottomNav } from "@/components/bottom-nav";
import { subscriptionState } from "@/lib/subscription";
import { BetaBadge } from "@/components/beta-badge";
import { Logo } from "@/components/logo";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const user = await requireUser();
  const sub = subscriptionState(user);
  const subBanner =
    sub.status === "EXPIRED"
      ? "Lejárt az előfizetésed."
      : sub.status === "TRIAL" && sub.daysLeft <= 3
        ? `Még ${sub.daysLeft} nap próbaidő.`
        : null;
  return (
    <div className="app-shell flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[960px] items-center gap-3 px-4 pt-3.5 pb-1.5">
        <Logo href="/app">
          <BetaBadge />
        </Logo>
      </header>
      {subBanner && (
        <Link
          href="/app/elofizetes"
          className={`mx-auto mt-2 block w-[calc(100%-2rem)] max-w-[928px] rounded-2xl bg-white px-4 py-2.5 text-center font-semibold ${sub.status === "EXPIRED" ? "text-bad" : "text-brand-700"}`}
        >
          {subBanner} <span className="text-ink-900 underline underline-offset-4">Előfizetés</span>
        </Link>
      )}
      <main className="mx-auto w-full max-w-[960px] flex-1 px-4 pt-2.5 pb-32 has-[.bottom-action]:pb-48 md:has-[.bottom-action]:pb-32">
        {children}
      </main>
      <BottomNav />
    </div>
  );
}
