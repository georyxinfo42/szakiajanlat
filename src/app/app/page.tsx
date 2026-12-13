import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkInspectionReminders } from "@/lib/notifications";
import { CarIcon } from "@/components/icons";

export const metadata: Metadata = { title: "Főoldal" };

export default async function DashboardPage() {
  const user = await requireUser();
  await checkInspectionReminders(user.id);
  const unread = await db.notification.findMany({
    where: { userId: user.id, readAt: null },
    orderBy: { createdAt: "desc" },
    take: 5,
  });
  const vehicleCount = await db.vehicle.count({ where: { userId: user.id } });
  const showVehicles = user.trade === "autoszerelo" || vehicleCount > 0;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Szia, {user.name.split(" ")[0] || "Szaki"}!</h1>
      <Link href="/app/ajanlatok/uj" className="btn-primary w-full text-lg">
        + Új árajánlat
      </Link>
      {unread.length > 0 && (
        <section className="space-y-2" aria-label="Értesítések">
          {unread.map((n) => (
            <Link key={n.id} href={n.link || "/app/ertesitesek"} className="card block border-amber-300 bg-amber-50 text-base">
              {n.message}
            </Link>
          ))}
        </section>
      )}
      {showVehicles && (
        <Link href="/app/jarmuvek" className="btn-secondary w-full">
          <CarIcon /> Járművek és műszaki vizsgák
        </Link>
      )}
    </div>
  );
}
