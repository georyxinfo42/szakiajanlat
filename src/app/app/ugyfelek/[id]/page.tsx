import type { Metadata } from "next";
import { GroupHeading, PageHeader } from "@/components/panels";
import { StatusBadge } from "@/components/status-badge";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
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
    <>
      <PageHeader title={customer.name} back={{ href: "/app/ugyfelek", label: "Ügyfelek" }} />
      <div className="mt grid grid-cols-2 gap-2">
        {customer.phone ? (
          <a href={`tel:${customer.phone.replace(/[^\d+]/g, "")}`} className="b t">
            Hívás
          </a>
        ) : (
          <span />
        )}
        <Link href={`/app/ajanlatok/uj?ugyfel=${customer.id}`} className="b p">
          Ajánlat neki
        </Link>
      </div>

      <section>
        <GroupHeading>Ajánlatok</GroupHeading>
        {customer.quotes.length === 0 ? (
          <p className="px-1 text-[#62666d]">Még nincs ajánlat.</p>
        ) : (
          <ul className="card">
            {customer.quotes.map((q) => (
              <li key={q.id}>
                <Link href={`/app/ajanlatok/${q.id}`} className="ln">
                  <span className="g">
                    <b>{q.title || formatDate(q.createdAt)}</b>
                    <small>{q.number}</small>
                  </span>
                  <StatusBadge status={q.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {customer.vehicles.length > 0 && (
        <section>
          <GroupHeading>Járművek</GroupHeading>
          <ul className="card">
            {customer.vehicles.map((v) => (
              <li key={v.id}>
                <Link href={`/app/jarmuvek/${v.id}`} className="ln">
                  <b className="g">{v.plate}</b>
                  <span className="text-[#62666d]">{[v.make, v.model].filter(Boolean).join(" ")}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section>
        <GroupHeading>Adatok</GroupHeading>
        <div className="card py-4">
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
        </div>
      </section>
      <ConfirmForm className="mt" action={deleteCustomer} message="Biztosan törlöd az ügyfelet? Az ajánlatai megmaradnak, de ügyfél nélkül.">
        <input type="hidden" name="id" value={customer.id} />
        <SubmitButton className="btn-danger w-full" pendingText="Törlés…">
          Ügyfél törlése
        </SubmitButton>
      </ConfirmForm>
    </>
  );
}
