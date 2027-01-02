import type { Order } from '../types/jeemko';

/** La date souhaitée et le petit mot partent à l’atelier dans le premier message de la commande. */
export function messageRemise(iso: string, mot: string): string {
  const d = iso ? new Date(`${iso}T12:00:00`) : null;
  const lignes: string[] = [];
  if (d) lignes.push(`Date souhaitée : ${d.toLocaleDateString('fr-FR', { weekday: 'long' })} ${d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric' })}.`);
  if (mot.trim()) lignes.push(`Petit mot à joindre au cadeau : « ${mot.trim()} »`);
  return lignes.join('\n');
}
export function lireRemise(o: Order): { date?: Date; mot?: string } {
  for (const m of o.messages) {
    if (m.sender !== 'client') continue;
    const d = /^Date souhaitée : \S+ (\d{2})\/(\d{2})\/(\d{4})\./.exec(m.text);
    const n = /^Petit mot à joindre au cadeau : « ([\s\S]*) »$/m.exec(m.text);
    if (d || n) return { date: d ? new Date(+d[3], +d[2] - 1, +d[1]) : undefined, mot: n?.[1] };
  }
  return {};
}
/** « 77 000 11 22 » au fil de la saisie. */
export const telSaisi = (s: string) => {
  const d = s.replace(/^\s*(\+|00)221/, '').replace(/\D/g, '').slice(0, 9);
  return [d.slice(0, 2), d.slice(2, 5), d.slice(5, 7), d.slice(7, 9)].filter(Boolean).join(' ');
};
