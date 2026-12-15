import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { BackLink } from "@/components/back-link";
import { logoUrl } from "@/lib/logo";
import { ProfileForm } from "../profile-form";

export const metadata: Metadata = { title: "Cégadatok" };

export default async function CompanyPage() {
  const user = await requireUser();
  return (
    <div className="space-y-5">
      <div>
        <BackLink href="/app/profil" label="Beállítások" />
        <h1 className="page-title">Cégadatok</h1>
      </div>
      <div className="panel panel-pad">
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
      </div>
    </div>
  );
}
