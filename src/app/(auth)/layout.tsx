import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Link
        href="/"
        className="mb-8 flex items-center gap-2 text-2xl font-extrabold text-ink-900"
      >
        <span>
          Szaki<span className="text-brand-600">Ajánlat</span>
        </span>
        <BetaBadge />
      </Link>
      {children}
      <LegalLinks className="mt-8 justify-center" />
    </main>
  );
}
