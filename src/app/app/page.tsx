import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Főoldal" };

export default async function DashboardPage() {
  const user = await requireUser();
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Szia, {user.name.split(" ")[0] || "Szaki"}!</h1>
      <Link href="/app/ajanlatok/uj" className="btn-primary w-full text-lg">
        + Új árajánlat
      </Link>
    </div>
  );
}
