/** Text templates sent to customers (Hungarian, formal "Ön" form). */

export function quoteShareMessage(o: { customerName?: string; title: string; link: string; seller: string }): string {
  const greeting = o.customerName ? `Kedves ${o.customerName}!` : "Tisztelt Ügyfelünk!";
  const what = o.title ? `az árajánlatot (${o.title})` : "az árajánlatot";
  return `${greeting} Elküldöm ${what}. Itt megtekintheti, és egy gombnyomással elfogadhatja: ${o.link} Üdvözlettel: ${o.seller}`;
}

export function quoteReminderMessage(o: { customerName?: string; number: string; link: string; seller: string }): string {
  const greeting = o.customerName ? `Kedves ${o.customerName}!` : "Tisztelt Ügyfelünk!";
  return `${greeting} Csak szeretném emlékeztetni a ${o.number} számú árajánlatra. Ha kérdése van, hívjon bátran. Az ajánlat itt érhető el: ${o.link} Üdvözlettel: ${o.seller}`;
}
