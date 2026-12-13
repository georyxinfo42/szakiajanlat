"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { HomeLink, StateMessage } from "@/components/state-views";

export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const digest = error instanceof Error && "digest" in error ? String(error.digest) : null;
  return (
    <StateMessage
      tone="error"
      title="Hiba történt"
      actions={
        <>
          <button type="button" className="btn-primary" onClick={() => retry()}>
            Újrapróbálom
          </button>
          <HomeLink />
        </>
      }
    >
      <p>Valami nem sikerült az oldal betöltésekor. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p>
      {digest && <p className="mt-2 text-sm text-ink-500">Hibakód: {digest}</p>}
    </StateMessage>
  );
}
