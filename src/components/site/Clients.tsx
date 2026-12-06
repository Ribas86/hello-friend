/**
 * Блок «Нам доверяют»: постоянные клиенты. Логотипы — в public/clients/.
 * Клиент без файла логотипа показывается названием.
 */
type Client = { name: string; note: string; logo?: string; mark?: string; url?: string };

export const clients: Client[] = [
  {
    name: "ЭЛМА ГРУПП",
    note: "Бизнес-парки, технопарки и склады",
    logo: "/clients/elma.png",
    url: "https://elmagroup.ru",
  },
  {
    name: "Олимпийский комитет России",
    note: "Модернизация СКУД в офисе",
    url: "https://olympic.ru",
  },
  {
    name: "Стройдвор «Петровский»",
    note: "Строительный гипермаркет, 45\u00a0000\u00a0м²",
    url: "https://sdpetrovskiy.ru",
  },
  {
    name: "Центр водородных технологий",
    note: "Видеонаблюдение, СКУД, проектная документация",
    mark: "/clients/cvt.png",
    url: "https://h2ru.online",
  },
  { name: "АО «Теодор»", note: "Постоянное обслуживание" },
  { name: "ООО «КУН»", note: "Офисно-складской комплекс" },
];

export function Clients() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6 lg:gap-4">
      {clients.map((c) => (
        <div
          key={c.name}
          className="group flex flex-col rounded-xl border bg-card p-4 shadow-card lg:p-5"
          title={c.name}
        >
          <div className="flex h-14 items-center">
            {c.logo ? (
              <img
                src={c.logo}
                alt={c.name}
                width={640}
                height={105}
                loading="lazy"
                className="max-h-9 w-auto max-w-full object-contain opacity-80 grayscale transition group-hover:opacity-100 group-hover:grayscale-0"
              />
            ) : (
              <span className="flex items-center gap-2.5">
                {c.mark && (
                  <img
                    src={c.mark}
                    alt=""
                    width={40}
                    height={40}
                    loading="lazy"
                    className="h-10 w-10 object-contain opacity-80 grayscale transition group-hover:opacity-100 group-hover:grayscale-0"
                  />
                )}
                <span className="font-display text-[15px] leading-tight font-bold text-foreground/80 group-hover:text-foreground">
                  {c.name}
                </span>
              </span>
            )}
          </div>
          <p className="mt-3 text-xs leading-snug text-muted-foreground">{c.note}</p>
        </div>
      ))}
    </div>
  );
}
