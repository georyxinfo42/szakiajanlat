"use client";

import { useActionState } from "react";
import { sendInspectionReminder } from "../actions";
import { FormMessage, SubmitButton } from "@/components/ui";

export function ReminderButton({ vehicleId }: { vehicleId: string }) {
  const [state, action] = useActionState(sendInspectionReminder, undefined);
  return (
    <form action={action} className="space-y-2">
      <input type="hidden" name="id" value={vehicleId} />
      <FormMessage state={state} />
      <SubmitButton className="btn-primary w-full" pendingText="Küldés…">
        Emlékeztető küldése az ügyfélnek
      </SubmitButton>
    </form>
  );
}
