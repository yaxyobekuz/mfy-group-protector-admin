"use client";

/**
 * USTUNCHALI RO'YXAT — "TUMANLAR KESIMIDA".
 *
 * ⚠️ BIR QATOR = BIR SATR: maketdagi kabi nom, ustuncha va
 * raqam YONMA-YON turadi. Avval ustuncha nomning TAGIDA edi va
 * olti qator o'n ikki satrni egallab, blok qo'shnisidan ikki
 * barobar baland bo'lib ketgandi.
 *
 * ⚠️ HAR QATOR O'Z RANGIDA: maketda ustunchalar rang-barang.
 * Bu bezak emas — yonma-yon turgan uzunliklarni taqqoslashda
 * rang chegara vazifasini bajaradi (bitta rangda ikki qo'shni
 * ustuncha bitta uzun ustunchadek ko'rinardi).
 *
 * ⚠️ RANG AVVAL MA'LUMOTDAN (`row.color`), keyin shkaladan:
 * yo'nalishlarning o'z rangi bor va u butun panelda bir xil
 * bo'lishi kerak. Tumanlarda esa rang yo'q — o'shanda shkala
 * ishlatiladi.
 */

import { useTheme } from "next-themes";
import Link from "next/link";

import { categoryIcon } from "@/shared/config/category-icons";
import { chartColors } from "@/shared/config/chart-colors";
import { cn } from "@/shared/lib/cn";

interface Row {
  id: string;
  name: string;
  color: string | null;
  icon: string | null;
  count: number;
  overdue?: number;
}

export const CategoryBars = ({
  rows,
  limit = 6,
  hideIcon = false,
  hrefBase = "/issues?categoryId=",
}: {
  rows: Row[];
  limit?: number;
  hideIcon?: boolean;
  hrefBase?: string;
}) => {
  const { resolvedTheme } = useTheme();
  const palette = chartColors(resolvedTheme === "dark");

  const top = [...rows].sort((a, b) => b.count - a.count).slice(0, limit);
  const max = Math.max(1, ...top.map((row) => row.count));

  if (top.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Hali ma&apos;lumot yo&apos;q
      </p>
    );
  }

  return (
    <ul className="space-y-[0.4375rem]">
      {top.map((row, index) => {
        const Icon = categoryIcon(row.icon);
        const color = row.color ?? palette[index % palette.length];

        return (
          <li key={row.id}>
            <Link
              href={`${hrefBase}${row.id}`}
              className={cn(
                "group grid items-center gap-2 rounded-lg py-0.5 transition-colors",
                hideIcon
                  ? "grid-cols-[1fr_1.15fr_2.5rem]"
                  : "grid-cols-[1.25rem_1fr_1fr_2.5rem]",
              )}
            >
              {hideIcon ? null : (
                <span
                  className="flex size-5 shrink-0 items-center justify-center rounded-md"
                  style={{ backgroundColor: `${color}26`, color }}
                >
                  <Icon className="size-3" />
                </span>
              )}

              <span className="min-w-0 truncate text-[0.8125rem]">{row.name}</span>

              <span className="h-2.5 overflow-hidden rounded-full bg-secondary">
                <span
                  className="block h-full rounded-full transition-[width] duration-500"
                  style={{
                    width: `${Math.max(6, (row.count / max) * 100)}%`,
                    backgroundColor: color,
                  }}
                />
              </span>

              <span className="flex items-center justify-end gap-1">
                {/* ⚠️ Muddati o'tganlar — faqat bo'lsa. "0" yorlig'i
                    e'tiborni tortadi, lekin hech narsa bildirmaydi. */}
                {row.overdue ? (
                  <span className="tabular rounded-full bg-destructive/15 px-1.5 text-[0.6875rem] font-bold text-destructive">
                    {row.overdue}
                  </span>
                ) : null}
                <span className="tabular text-sm font-bold">{row.count}</span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
};
