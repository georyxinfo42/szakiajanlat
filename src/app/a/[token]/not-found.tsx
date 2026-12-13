import { StateMessage } from "@/components/state-views";

export default function QuoteLinkNotFound() {
  return (
    <main className="flex-1 px-4">
      <StateMessage title="Az ajánlat nem érhető el">
        <p>A link hibás, vagy a szakember visszavonta az ajánlatot. Kérjen új linket attól, aki küldte.</p>
      </StateMessage>
    </main>
  );
}
