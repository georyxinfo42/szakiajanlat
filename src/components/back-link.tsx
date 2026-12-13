import Link from "next/link";
import { ChevronLeftIcon } from "./icons";

export function BackLink({ href, label = "Vissza" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="-ml-2 inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-base font-medium text-ink-700 hover:bg-slate-100">
      <ChevronLeftIcon className="h-5 w-5" />
      {label}
    </Link>
  );
}
