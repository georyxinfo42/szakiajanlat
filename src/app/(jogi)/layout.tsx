import { BetaBadge } from "@/components/beta-badge";
import { LegalLinks } from "@/components/legal";
import { Logo } from "@/components/logo";

export default function LegalLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 md:h-20">
        <Logo>
          <BetaBadge />
        </Logo>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pt-4 pb-8">{children}</main>
      <footer className="mx-auto w-full max-w-3xl border-t border-line px-5 pt-3 pb-10">
        <LegalLinks />
      </footer>
    </div>
  );
}
