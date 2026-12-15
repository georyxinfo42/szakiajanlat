/** Text templates sent to customers (Hungarian, formal "Ön" form). Plain sentences, no exclamation marks. */

const greeting = (name?: string) => (name ? `Kedves ${name},` : "Tisztelt Ügyfelünk,");

export function quoteShareMessage(o: { customerName?: string; title: string; link: string; seller: string }): string {
  const what = o.title ? `az árajánlatot (${o.title})` : "az árajánlatot";
  return `${greeting(o.customerName)}\nküldöm ${what}. Ezen a linken megnézheti, és ott el is fogadhatja: ${o.link}\nÜdvözlettel: ${o.seller}`;
}

export function quoteReminderMessage(o: { customerName?: string; number: string; link: string; seller: string }): string {
  return `${greeting(o.customerName)}\nemlékeztetem a ${o.number} számú árajánlatra. Itt éri el: ${o.link}\nHa kérdése van, hívjon nyugodtan.\nÜdvözlettel: ${o.seller}`;
}
