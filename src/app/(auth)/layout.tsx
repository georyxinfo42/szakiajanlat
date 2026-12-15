import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Link href="/" className="mb-8 inline-flex min-h-11 items-center self-start text-xl font-extrabold tracking-tight [font-stretch:108%]">
        SzakiAjánlat
        <BetaBadge />
      </Link>
      {children}
      <LegalLinks className="mt-10 border-t border-line pt-4" />
    </main>
  );
}
