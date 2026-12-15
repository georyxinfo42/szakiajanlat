"use client";

import { useActionState } from "react";
import { FormMessage, SubmitButton } from "@/components/ui";
import { setCalculatorEnabled } from "./actions";

export function EnableToggle({ trade, enabled }: { trade: string; enabled: boolean }) {
  const [state, action] = useActionState(setCalculatorEnabled, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="trade" value={trade} />
      <input type="hidden" name="on" value={enabled ? "0" : "1"} />
      <SubmitButton
        className={enabled ? "btn-secondary w-full" : "btn-primary w-full"}
        pendingText={enabled ? "Kikapcsolás…" : "Bekapcsolás…"}
      >
        {enabled ? "Kalkulátor kikapcsolása" : "Kalkulátor bekapcsolása"}
      </SubmitButton>
      <FormMessage state={state} />
    </form>
  );
}
