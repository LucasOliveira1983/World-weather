/** De 26 de dezembro às 3h de 1º de janeiro, no horário de Brasília: quando o site convida para a página do Réveillon. */
export function eveIsNear(now: Date): boolean {
  const d = new Date(now.getTime() - 3 * 3600000), m = d.getUTCMonth(), day = d.getUTCDate();
  return (m === 11 && day >= 26) || (m === 0 && day === 1 && d.getUTCHours() < 3);
}
