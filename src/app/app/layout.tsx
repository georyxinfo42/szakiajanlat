import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BottomNav } from "@/components/bottom-nav";
import { AppLogo, Icon } from "@/components/panels";
import { subscriptionState } from "@/lib/subscription";
import { BetaBadge } from "@/components/beta-badge";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const user = await requireUser();
  const sub = subscriptionState(user);
  // the vehicles get their own menu item for mechanics and for anyone who already has a vehicle
  const showCars = user.trade === "autoszerelo" || (await db.vehicle.count({ where: { userId: user.id } })) > 0;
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
          {subBanner} <span className="text-[#14201b] underline underline-offset-4">Előfizetés</span>
        </Link>
      )}
      <header className="tp">
        <div>
          <Link href="/app" className="lo" aria-label="SzakiAjánlat, ajánlatok">
            <AppLogo badge={<BetaBadge />} />
          </Link>
          <Link href="/app/ajanlatok/uj" className="b p s">
            <Icon name="plus" />
            Új ajánlat
          </Link>
        </div>
      </header>
      <main className="app flex-1">{children}</main>
      <BottomNav showCars={showCars} />
    </div>
  );
}
