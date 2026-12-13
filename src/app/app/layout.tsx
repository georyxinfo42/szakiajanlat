import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BottomNav } from "@/components/bottom-nav";
import { UserIcon } from "@/components/icons";

export default async function AppLayout({ children }: LayoutProps<"/app">) {
  const user = await requireUser();
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-4">
          <Link href="/app" className="text-lg font-extrabold">
            Szaki<span className="text-brand-600">Ajánlat</span>
          </Link>
          <div className="hidden md:block">
            <BottomNav />
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/app/profil"
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-700 hover:bg-slate-100"
              aria-label={`Profil: ${user.name || user.email}`}
            >
              <UserIcon />
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-4 pb-28 md:pb-10">{children}</main>
      <div className="md:hidden">
        <BottomNav />
      </div>
    </div>
  );
}
