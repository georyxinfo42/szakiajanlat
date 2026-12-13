import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { BackLink } from "@/components/back-link";
import { CustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Új ügyfél" };

export default async function NewCustomerPage() {
  await requireUser();
  return (
    <div className="space-y-4">
      <BackLink href="/app/ugyfelek" />
      <h1 className="text-2xl font-bold">Új ügyfél</h1>
      <CustomerForm />
    </div>
  );
}
