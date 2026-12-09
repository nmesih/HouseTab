import { formatCurrency } from "@/lib/utils";
import type { CategoryTotal } from "@/lib/types";
import { Card, CardTitle } from "./ui";

/** Kategorileri büyükten küçüğe yatay çubuklarla gösterir. */
export function CategoryBars({ data, title = "Kategoriler" }: { data: CategoryTotal[]; title?: string }) {
  const max = data.reduce((m, c) => Math.max(m, c.total), 0);

  return (
    <Card>
      <CardTitle>{title}</CardTitle>
      {data.length === 0 ? (
        <p className="py-6 text-center text-sm text-faint">Bu dönemde harcama yok.</p>
      ) : (
        <ul className="space-y-3">
          {data.map((c) => (
            <li key={c.name}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="truncate">
                  <span className="mr-1.5">{c.emoji}</span>
                  {c.name}
                  <span className="ml-1.5 text-xs text-faint">{c.count}</span>
                </span>
                <span className="num shrink-0 font-medium">
                  {formatCurrency(c.total)}
                  <span className="ml-2 inline-block w-9 text-right text-xs font-normal text-faint">
                    %{Math.round(c.percentage)}
                  </span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-2">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${max > 0 ? (c.total / max) * 100 : 0}%`, background: c.color }}
                />
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
