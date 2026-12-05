"use client";

/**
 * REYTING JADVALI — "VILOYAT BO'YICHA MUROJAATLAR".
 *
 * ⚠️ JADVALDA HAM RAQAM, HAM USTUNCHA, HAM FOIZ BOR va bu
 * takror EMAS: raqam ("742") — aniqlik, ustuncha — qo'shni
 * tumanlar bilan taqqoslash, foiz — viloyatdagi ULUSH. Faqat
 * raqam qolsa, "742 ko'pmi yoki kammi" degan savolga javob
 * yo'qolardi.
 *
 * ⚠️ USTUNCHA ENG KATTA QIYMATGA NISBATAN, jami yig'indiga
 * NISBATAN EMAS: yettita tuman jamining 80% ini tashkil qilsa,
 * eng yuqoridagi ustuncha ham yarim bo'sh ko'rinib, "hech
 * qayerda muammo yo'q" degan noto'g'ri taassurot berardi.
 *
 * ⚠️ FOIZ ESA JAMIDAN: u aynan "viloyatdagi ulush" degan savolga
 * javob beradi va ikki o'lchov ataylab turlicha.
 */

import Link from "next/link";

import { cn } from "@/shared/lib/cn";

export interface RankRow {
  id: string;
  name: string;
  value: number;
}

export const RankTable = ({
  rows,
  limit = 7,
  unit = "Murojaat",
  nameHeader = "Tuman / Shahar",
  hrefBase,
}: {
  rows: RankRow[];
  limit?: number;
  unit?: string;
  nameHeader?: string;
  /** Berilsa, qator havolaga aylanadi: `${hrefBase}${row.id}`. */
  hrefBase?: string;
}) => {
  const top = [...rows].sort((a, b) => b.value - a.value).slice(0, limit);
  const total = rows.reduce((sum, row) => sum + row.value, 0);
  const max = Math.max(1, ...top.map((row) => row.value));

  if (top.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Hali ma&apos;lumot yo&apos;q
      </p>
    );
  }

  return (
    <div className="overflow-hidden">
      {/*
        ⚠️ SARLAVHA QATORI FONLI: maketda u kartadan bir oz
        ochroq tasma. Usiz jadval "ustun nomlari" bilan
        boshlanmay, birinchi qator sarlavha deb o'qilardi.
      */}
      <div className="grid grid-cols-[1.5rem_minmax(0,1.5fr)_2.5rem_minmax(0,1fr)_2.75rem] items-center gap-2 rounded-lg bg-secondary/60 px-2 py-1.5 text-[0.6875rem] font-medium text-muted-foreground">
        <span>№</span>
        <span className="truncate">{nameHeader}</span>
        <span className="truncate">{unit}</span>
        <span />
        <span className="text-right">Foiz</span>
      </div>

      <ul>
        {top.map((row, index) => {
          const share = total > 0 ? (row.value / total) * 100 : 0;

          const body = (
            <>
              <span className="tabular text-sm font-bold">{index + 1}</span>
              <span className="truncate text-sm">{row.name}</span>
              <span className="tabular text-sm font-bold">{row.value}</span>
              {/* Ustuncha — "yo'lak + to'ldirgich". */}
              <span className="h-2 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full bg-gradient-to-r from-sky-400 to-primary transition-[width] duration-500"
                  style={{ width: `${Math.max(6, (row.value / max) * 100)}%` }}
                />
              </span>
              <span className="tabular text-right text-sm font-semibold">
                {share.toFixed(1)}%
              </span>
            </>
          );

          const className = cn(
            "grid grid-cols-[1.5rem_minmax(0,1.5fr)_2.5rem_minmax(0,1fr)_2.75rem] items-center gap-2 border-b border-border/50 px-2 py-[0.3125rem] last:border-0",
            hrefBase && "transition-colors hover:bg-accent/60",
          );

          return (
            <li key={row.id}>
              {hrefBase ? (
                <Link href={`${hrefBase}${row.id}`} className={className}>
                  {body}
                </Link>
              ) : (
                <div className={className}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
};
