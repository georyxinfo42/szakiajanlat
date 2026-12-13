import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 p-6">
      <h1 className="text-3xl font-bold">SzakiAjánlat</h1>
      <p className="text-lg text-ink-700">Profi árajánlat percek alatt, telefonról.</p>
      <Link href="/belepes" className="btn-primary">Belépés</Link>
    </main>
  );
}
