import type { ReactNode } from "react";

/** The screen's main action, at the end of the content. */
export function BottomAction({ children }: { children: ReactNode }) {
  return <div className="mt-6 flex flex-col gap-2 sm:flex-row [&>*]:w-full sm:[&>*]:w-auto">{children}</div>;
}
