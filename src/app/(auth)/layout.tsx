import Link from "next/link";

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col px-5 py-8">
      <Link href="/" className="mb-8 text-2xl font-extrabold text-ink-900">
        Szaki<span className="text-brand-600">Ajánlat</span>
      </Link>
      {children}
    </main>
  );
}
