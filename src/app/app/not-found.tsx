import { HomeLink, StateMessage } from "@/components/state-views";

export default function AppNotFound() {
  return (
    <StateMessage title="Nem található" actions={<HomeLink />}>
      <p>Ez az oldal nem létezik, vagy már törölted (pl. ajánlat, ügyfél vagy jármű).</p>
    </StateMessage>
  );
}
