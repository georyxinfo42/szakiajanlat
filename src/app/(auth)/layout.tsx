import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";
import { Logo } from "@/components/logo";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center px-5 md:h-20">
        <Logo>
          <BetaBadge />
        </Logo>
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 pt-6 pb-8 md:pt-10">
        {children}
        <LegalLinks className="mt-10 border-t border-line pt-4" />
      </main>
    </div>
  );
}
