import { formatCurrency, dative } from "@/lib/utils";
import { personColor } from "@/lib/partners";
import type { Settlement } from "@/lib/types";
import { Card, CardTitle } from "./ui";

/** İki kişinin harcaması ve yarı yarıya paylaşımda kimin kime ne göndereceği. */
export function BalanceCard({ settlement }: { settlement: Settlement }) {
  const { p1Name, p1Amount, p2Name, p2Amount, settleAmount, debtor, creditor } = settlement;
  const total = p1Amount + p2Amount;
  const p1Share = total > 0 ? (p1Amount / total) * 100 : 50;

  return (
    <Card>
      <CardTitle>Kim ne kadar ödedi</CardTitle>

      <div className="grid grid-cols-2 gap-4">
        {[
          { name: p1Name, amount: p1Amount, align: "text-left" },
          { name: p2Name, amount: p2Amount, align: "text-right" },
        ].map((p) => (
          <div key={p.name} className={p.align}>
            <div className="flex items-center gap-1.5 text-sm text-muted" style={p.align === "text-right" ? { justifyContent: "flex-end" } : undefined}>
              <span className="h-2 w-2 rounded-full" style={{ background: personColor(p.name) }} />
              {p.name}
            </div>
            <div className="num mt-0.5 text-xl font-semibold">{formatCurrency(p.amount)}</div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-surface-2">
        {total > 0 && (
          <>
            <div style={{ width: `${p1Share}%`, background: personColor(p1Name) }} />
            <div style={{ width: `${100 - p1Share}%`, background: personColor(p2Name) }} />
          </>
        )}
      </div>

      <p className="mt-3 text-sm text-muted">
        {total === 0 ? (
          "Henüz harcama yok."
        ) : debtor && creditor && settleAmount >= 1 ? (
          <>
            Yarı yarıya paylaşımda <span className="font-medium text-ink">{debtor}</span>,{" "}
            <span className="font-medium text-ink">{dative(creditor)}</span>{" "}
            <span className="num font-semibold text-ink">{formatCurrency(settleAmount)}</span> gönderirse hesap eşitlenir.
          </>
        ) : (
          "Hesap eşit."
        )}
      </p>
    </Card>
  );
}
