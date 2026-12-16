import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import { requireUser } from "@/lib/auth";
import { CustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Új ügyfél" };

export default async function NewCustomerPage() {
  await requireUser();
  return (
    <>
      <PageHeader title="Új ügyfél" back={{ href: "/app/ugyfelek", label: "Ügyfelek" }} />
      <div className="card mt py-4">
        <CustomerForm />
      </div>
    </>
  );
}
