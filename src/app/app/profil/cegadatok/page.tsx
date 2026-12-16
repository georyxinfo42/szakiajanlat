import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import { requireUser } from "@/lib/auth";
import { logoUrl } from "@/lib/logo";
import { ProfileForm } from "../profile-form";

export const metadata: Metadata = { title: "Cégadatok" };

export default async function CompanyPage() {
  const user = await requireUser();
  return (
    <>
      <PageHeader title="Cégadatok" back={{ href: "/app/profil", label: "Továbbiak" }} />
      <div className="card mt py-4">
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
    </>
  );
}
