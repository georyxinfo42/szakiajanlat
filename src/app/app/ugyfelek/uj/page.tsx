import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { BackLink } from "@/components/back-link";
import { CustomerForm } from "../customer-form";

export const metadata: Metadata = { title: "Új ügyfél" };

export default async function NewCustomerPage({ searchParams }: PageProps<"/app/ugyfelek/uj">) {
  await requireUser();
  const sp = await searchParams;
  const back = typeof sp.vissza === "string" && sp.vissza.startsWith("/app/") ? sp.vissza : undefined;
  return (
    <div className="space-y-4">
      <BackLink href={back ?? "/app/ugyfelek"} />
      <h1 className="text-2xl font-bold">Új ügyfél</h1>
      <CustomerForm back={back} />
    </div>
  );
}
