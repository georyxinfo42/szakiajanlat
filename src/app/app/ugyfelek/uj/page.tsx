import type { Metadata } from "next";
import { PageHeader } from "@/components/panels";
import { requireUser } from "@/lib/auth";
import { CustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Új ügyfél" };

export default async function NewCustomerPage() {
  await requireUser();
  return (
    <div className="space-y-4">
      <PageHeader color="pi" title="Új ügyfél" back={{ href: "/app/ugyfelek", label: "Ügyfelek" }} />
      <CustomerForm />
    </div>
  );
}
