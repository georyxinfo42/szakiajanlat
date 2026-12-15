"use client"; // replaces the root layout when it fails, so it cannot rely on globals.css

export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="hu">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#f5f6f8", color: "#1c2433", margin: 0 }}>
        <title>Hiba | SzakiAjánlat</title>
        <main style={{ maxWidth: 420, margin: "15vh auto", padding: 24, textAlign: "center" }}>
          <h1 style={{ fontSize: 22 }}>Hiba történt</h1>
          <p>Valami nem sikerült. Próbáld újra pár másodperc múlva.</p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ minHeight: 48, padding: "0 20px", border: 0, borderRadius: 8, background: "#ff6a13", color: "#161616", fontSize: 16, fontWeight: 700 }}
          >
            Újrapróbálom
          </button>
        </main>
      </body>
    </html>
  );
}
