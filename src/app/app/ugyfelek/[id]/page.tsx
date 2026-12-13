import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { BackLink } from "@/components/back-link";
import { ConfirmForm, SubmitButton } from "@/components/ui";
import { CustomerForm } from "../customer-form";
import { deleteCustomer } from "../actions";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Ügyfél" };

export default async function CustomerPage({ params }: PageProps<"/app/ugyfelek/[id]">) {
  const user = await requireUser();
  const { id } = await params;
  const customer = await db.customer.findFirst({
    where: { id, userId: user.id },
    include: {
      quotes: { orderBy: { createdAt: "desc" }, take: 20 },
      vehicles: { orderBy: { plate: "asc" } },
    },
  });
  if (!customer) notFound();

  return (
    <div className="space-y-5">
      <BackLink href="/app/ugyfelek" label="Ügyfelek" />
      <h1 className="text-2xl font-bold">{customer.name}</h1>
      <div className="grid grid-cols-2 gap-2">
        {customer.phone ? (
          <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`} className="btn-secondary">
            Hívás
          </a>
        ) : (
          <span />
        )}
        <Link href={`/app/ajanlatok/uj?ugyfel=${customer.id}`} className="btn-primary">
          + Ajánlat neki
        </Link>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Ajánlatok</h2>
        {customer.quotes.length === 0 ? (
          <p className="text-ink-500">Még nincs ajánlat.</p>
        ) : (
          <ul className="space-y-2">
            {customer.quotes.map((q) => (
              <li key={q.id}>
                <Link href={`/app/ajanlatok/${q.id}`} className="card flex justify-between hover:border-brand-500">
                  <span className="font-semibold">{q.number}</span>
                  <span className="text-ink-500">{q.title || formatDate(q.createdAt)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {customer.vehicles.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Járművek</h2>
          <ul className="space-y-2">
            {customer.vehicles.map((v) => (
              <li key={v.id}>
                <Link href={`/app/jarmuvek/${v.id}`} className="card flex justify-between hover:border-brand-500">
                  <span className="font-semibold">{v.plate}</span>
                  <span className="text-ink-500">{[v.make, v.model].filter(Boolean).join(" ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Adatok</h2>
        <CustomerForm
          customer={{
            id: customer.id,
            name: customer.name,
            phone: customer.phone,
            email: customer.email,
            address: customer.address,
            notes: customer.notes,
          }}
        />
      </section>
      <ConfirmForm action={deleteCustomer} message="Biztosan törlöd az ügyfelet? Az ajánlatai megmaradnak, de ügyfél nélkül.">
        <input type="hidden" name="id" value={customer.id} />
        <SubmitButton className="btn-danger w-full" pendingText="Törlés…">
          Ügyfél törlése
        </SubmitButton>
      </ConfirmForm>
    </div>
  );
}
