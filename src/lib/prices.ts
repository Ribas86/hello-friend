/** Строка работ с ценой: «Название — от 4 050 ₽ за метр» → { name, price }. Без цены — null. */
export function splitPrice(work: string): { name: string; price: string } | null {
  const m = /^(.+?)\s+—\s+((?:от\s+)?\d[\d\s\u00a0]*\s*₽.*)$/u.exec(work.trim());
  return m?.[1] && m[2] ? { name: m[1], price: m[2] } : null;
}

/** Делит состав работ на строки с ценой и без. */
export function partitionWorks(works: string[]) {
  const priced: { name: string; price: string }[] = [];
  const plain: string[] = [];
  for (const w of works) {
    const p = splitPrice(w);
    if (p) priced.push(p);
    else plain.push(w);
  }
  return { priced, plain };
}

export const PRICE_NOTE =
  "Цены — за работу, с НДС 5 %, без стоимости оборудования и материалов. Итоговая стоимость — после осмотра объекта.";
