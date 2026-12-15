import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/(auth)/actions";
import { ProfileForm } from "./profile-form";
import { logoUrl } from "@/lib/logo";

export const metadata: Metadata = { title: "Profil" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <div className="space-y-5">
      <h1 className="page-title">Profilom</h1>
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
          logoUrl: logoUrl(user.logoKey),
          email: user.email,
        }}
      />
      <ul className="hover-list">
        {[
          ["/app/elofizetes", "Előfizetés"],
          ["/app/kalkulator", "Árkalkulátor"],
          ["/app/jarmuvek", "Járművek"],
        ].map(([href, label]) => (
          <li key={href}>
            <Link href={href} className="hover-row flex min-h-14 items-center justify-between gap-3 font-semibold">
              {label}
            </Link>
          </li>
        ))}
      </ul>
      <form action={logout}>
        <button type="submit" className="btn-ghost">
          Kijelentkezés
        </button>
      </form>
    </div>
  );
}
