import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { ProfileForm } from "./profile-form";
import { shownLogoUrl } from "@/lib/logo-runtime";
import { getStorage } from "@/lib/storage-runtime";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-bold">Profilom</h1>
      <p className="text-base text-ink-700">
        Ezek az adatok jelennek meg az árajánlataidon.
      </p>
      <ProfileForm
        user={{
          name: user.name,
          companyName: user.companyName,
          taxNumber: user.taxNumber,
          address: user.address,
          phone: user.phone,
          vatMode: user.vatMode,
          vatRate: user.vatRate,
          trade: user.trade,
          logoUrl: shownLogoUrl(user.logoKey),
          email: user.email,
        }}
        logoUploadEnabled={getStorage() !== null}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <Link href="/app/elofizetes" className="btn-secondary">
          Előfizetés
        </Link>
        <Link href="/app/jarmuvek" className="btn-secondary">
          Járművek (autószerelő)
        </Link>
      </div>
      <form action={logout}>
        <button type="submit" className="btn-danger w-full">
          Kijelentkezés
        </button>
      </form>
    </div>
  );
}
