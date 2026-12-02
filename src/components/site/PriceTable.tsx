/** Таблица цен на работы: название слева, цена справа. Цена с вариантами («5 780 ₽, деревянная — 4 620 ₽») — по строкам. */
export function PriceTable({
  rows,
  className = "",
}: {
  rows: { name: string; price: string }[];
  className?: string;
}) {
  return (
    <table className={`w-full text-left ${className}`}>
      <tbody>
        {rows.map((r) => {
          const parts = r.price.split(/,\s+(?=[^,]*—)/u);
          return (
            <tr key={r.name} className="border-b border-border/70 last:border-0">
              <td className="py-3 pr-4 align-top">{r.name}</td>
              <td className="py-3 text-right align-top font-semibold">
                {parts.map((p) => (
                  <span key={p} className="block sm:whitespace-nowrap">
                    {p}
                  </span>
                ))}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
