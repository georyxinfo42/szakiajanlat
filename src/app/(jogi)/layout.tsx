import Link from "next/link";
import { BetaBadge } from "@/components/beta-badge";
import { LegalLinks } from "@/components/legal";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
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
      </main>
      <footer className="mx-auto w-full max-w-3xl px-5 pb-10">
        <LegalLinks />
      </footer>
    </div>
  );
}
