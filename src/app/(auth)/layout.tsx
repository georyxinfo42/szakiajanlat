import Link from "next/link";
import { LegalLinks } from "@/components/legal";
import { BetaBadge } from "@/components/beta-badge";
import { LogoMark } from "@/components/logo";
import { PhoneDemo } from "@/components/phone-demo";
import "./auth.css";

/** Login, registration and the password pages: the form on the left, the playing phone on the right (computers). */
export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="au flex-1">
      <main className="lf">
        <Link href="/" className="lo" aria-label="SzakiAjánlat, kezdőlap">
          <LogoMark />
          SzakiAjánlat
          <BetaBadge />
        </Link>
        {children}
        <LegalLinks className="mt-10 border-t border-[#e3e8e5] pt-4" />
      </main>
      <div className="ls">
        <PhoneDemo />
      </div>
    </div>
  );
}
