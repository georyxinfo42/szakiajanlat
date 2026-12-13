"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { decide } from "../actions";
import { Spinner } from "@/components/ui";
import { CheckIcon, XIcon } from "@/components/icons";

export function DecisionPanel({ token }: { token: string }) {
  const router = useRouter();
  const [comment, setComment] = useState("");
  const [confirming, setConfirming] = useState<"ACCEPTED" | "REJECTED" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (decision: "ACCEPTED" | "REJECTED") => {
    setError(null);
    startTransition(async () => {
      try {
        const res = await decide(token, decision, comment);
        if (!res.ok) setError(res.message);
        router.refresh();
      } catch {
        setError("Nem sikerült elküldeni. Ellenőrizze az internetkapcsolatot, és próbálja újra.");
      }
    });
  };

  return (
    <section className="card space-y-4" aria-labelledby="decide-h">
      <h2 id="decide-h" className="text-xl font-bold">
        Mit szól az ajánlathoz?
      </h2>
      <div>
        <label htmlFor="comment" className="label">
          Megjegyzés (nem kötelező)
        </label>
        <textarea
          id="comment"
          rows={3}
          maxLength={1000}
          className="input py-3"
          placeholder="pl. Mikor tudna kezdeni?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-red-700">
          {error}
        </p>
      )}

      {confirming ? (
        <div className="space-y-3 rounded-xl bg-slate-50 p-4">
          <p className="text-lg font-semibold">
            {confirming === "ACCEPTED" ? "Biztosan elfogadja az ajánlatot?" : "Biztosan elutasítja az ajánlatot?"}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className="btn-secondary" onClick={() => setConfirming(null)} disabled={pending}>
              Mégse
            </button>
            <button
              type="button"
              className={confirming === "ACCEPTED" ? "btn bg-green-700 text-white hover:bg-green-800" : "btn bg-red-700 text-white hover:bg-red-800"}
              onClick={() => submit(confirming)}
              disabled={pending}
            >
              {pending ? <Spinner /> : null}
              Igen
            </button>
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            className="btn min-h-14 bg-green-700 text-lg text-white hover:bg-green-800"
            onClick={() => setConfirming("ACCEPTED")}
          >
            <CheckIcon /> Elfogadom
          </button>
          <button type="button" className="btn-danger min-h-14 text-lg" onClick={() => setConfirming("REJECTED")}>
            <XIcon /> Elutasítom
          </button>
        </div>
      )}
    </section>
  );
}
