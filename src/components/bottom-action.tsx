import type { ReactNode } from "react";

/**
 * The screen's main action. On phones it sits at the bottom, just above the menu, within thumb
 * reach; from tablet width up it is an ordinary block at the end of the content. The app layout
 * adds room for it at the bottom of the page (`has-[.bottom-action]`).
 */
export function BottomAction({ children }: { children: ReactNode }) {
  return (
    <>
      <div className="bottom-action fixed inset-x-0 bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-20 border-t border-line bg-white px-4 py-2 md:static md:mt-6 md:border-0 md:p-0">
        <div className="mx-auto flex max-w-3xl flex-col gap-2 [&>*]:w-full md:[&>*]:w-auto md:flex-row">{children}</div>
      </div>
    </>
  );
}
