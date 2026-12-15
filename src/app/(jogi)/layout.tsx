import Link from "next/link";
import { BetaBadge } from "@/components/beta-badge";
import { LegalLinks } from "@/components/legal";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 py-8">
        <Link href="/" className="mb-8 inline-flex min-h-11 items-center text-xl font-extrabold tracking-tight [font-stretch:108%]">
          SzakiAjánlat
          <BetaBadge />
        </Link>
        {children}
      </main>
      <footer className="mx-auto w-full max-w-3xl border-t border-line px-5 pt-3 pb-10">
        <LegalLinks />
      </footer>
    </div>
  );
}
