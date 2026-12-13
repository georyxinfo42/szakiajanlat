"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { HomeLink, StateMessage } from "@/components/state-views";

export default function RootError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="flex-1 px-4">
      <StateMessage
        tone="error"
        title="Hiba történt"
        actions={
          <>
            <button type="button" className="btn-primary" onClick={() => retry()}>
              Újrapróbálom
            </button>
            <HomeLink href="/" label="Kezdőlap" />
          </>
        }
      >
        <p>Valami nem sikerült. Ellenőrizd az internetkapcsolatot, és próbáld újra.</p>
      </StateMessage>
    </main>
  );
}
