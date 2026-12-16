import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BottomNav } from "@/components/bottom-nav";
import { subscriptionState } from "@/lib/subscription";
import { BetaBadge } from "@/components/beta-badge";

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
      {subBanner && (
        <Link href="/app/elofizetes" className={`sb ${sub.status === "EXPIRED" ? "bad" : "acc"}`}>
          {subBanner} <span className="text-[#15171a] underline underline-offset-4">Előfizetés</span>
        </Link>
      )}
      <main className="app flex-1">{children}</main>
      <BottomNav badge={<BetaBadge />} />
    </div>
  );
}
