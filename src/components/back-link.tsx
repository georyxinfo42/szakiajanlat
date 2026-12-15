import Link from "next/link";
import { ChevronLeftIcon } from "./icons";

export function BackLink({ href, label = "Vissza" }: { href: string; label?: string }) {
  return (
    <Link href={href} className="-ml-1.5 inline-flex min-h-11 items-center gap-1 rounded-lg px-1.5 text-base font-semibold text-ink-900 underline-offset-4 hover:underline">
      <ChevronLeftIcon className="h-5 w-5" />
      {label}
    </Link>
  );
}
