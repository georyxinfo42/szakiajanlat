import { HomeLink, StateMessage } from "@/components/state-views";

export default function NotFound() {
  return (
    <main className="flex-1 px-4">
      <StateMessage title="Az oldal nem található" actions={<HomeLink href="/" label="Kezdőlap" />}>
        <p>Lehet, hogy elírták a címet, vagy az oldal már nem létezik.</p>
      </StateMessage>
    </main>
  );
}
