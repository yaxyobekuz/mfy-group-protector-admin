"use client";

/**
 * YO'NALISHLAR — HALQA VA ULUSH RO'YXATI.
 *
 * ⚠️ `StatusDonut` DAN FARQI — BO'LAKLAR SONI CHEKLANADI: holat
 * to'rtta va ular haqiqatan 100% ni tashkil qiladi; yo'nalish esa
 * 22 ta va hammasi chizilsa, halqa o'qilmaydigan chiziqlar
 * to'plamiga aylanardi. Shuning uchun eng kattalari olinadi,
 * qolgani esa BITTA "Boshqa" bo'lagiga yig'iladi — ya'ni halqa
 * baribir butunni ko'rsatadi.
 *
 * ⚠️ "BOSHQA" TASHLANMAYDI, YIG'ILADI: tashlansa, halqaning
 * ulushlari jamiga to'g'ri kelmasdi va "28% + 24% + 20% + 16% =
 * 88%" degan savol javobsiz qolardi.
 *
 * ⚠️ RANG YO'NALISHNING O'ZINIKI (`category.color`): u butun
 * panelda — xaritada, rozetkada, ilovada — AYNI rangda ko'rinadi.
 * Ro'yxatdagi o'rniga qarab berilsa, filtr o'zgarganda ranglar
 * sakrab ketardi.
 *
 * ⚠️ MARKAZDA JAMI: halqaning ichi baribir bo'sh qoladi va u
 * "nechta murojaat bor" degan eng ko'p so'raladigan savolga
 * darhol javob beradi.
 */

import { useTheme } from "next-themes";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";

import { categoryColor } from "@/shared/config/category-icons";
import { chartTooltipStyle } from "@/shared/config/chart-colors";

export interface DonutRow {
  id: string;
  name: string;
  color: string | null;
  count: number;
}

/** ⚠️ Qolganlari uchun — kulrang, ya'ni "e'tibor talab qilmaydi". */
const OTHER_COLOR = "#94a3b8";

export const CategoryDonut = ({
  rows,
  limit = 5,
}: {
  rows: DonutRow[];
  limit?: number;
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const sorted = [...rows].sort((a, b) => b.count - a.count);
  const head = sorted.slice(0, limit);
  const rest = sorted.slice(limit);

  const restTotal = rest.reduce((sum, row) => sum + row.count, 0);

  const slices = [
    ...head.map((row) => ({
      id: row.id,
      name: row.name,
      value: row.count,
      color: categoryColor(row.color),
    })),
    ...(restTotal > 0
      ? [{ id: "__other__", name: "Boshqa", value: restTotal, color: OTHER_COLOR }]
      : []),
  ];

  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  if (total === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Hali ma&apos;lumot yo&apos;q
      </p>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="relative size-[100px] shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius={33}
              outerRadius={48}
              paddingAngle={2}
              strokeWidth={0}
              startAngle={90}
              endAngle={-270}
              isAnimationActive={false}
            >
              {slices.map((slice) => (
                <Cell key={slice.id} fill={slice.color} />
              ))}
            </Pie>
            <Tooltip contentStyle={chartTooltipStyle(isDark)} />
          </PieChart>
        </ResponsiveContainer>

        {/* ⚠️ `pointer-events-none`: aks holda markazdagi raqam
            halqa ustidagi tooltipni to'sib qo'yardi. */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="metric text-xl font-semibold leading-none">{total}</p>
          <p className="mt-0.5 text-[0.625rem] text-muted-foreground">Jami</p>
        </div>
      </div>

      {/* ⚠️ YORLIQ RANG BILAN EMAS, MATN BILAN: daltonikda ikki
          bo'lak qo'shilib ketsa ham ma'lumot yo'qolmaydi. */}
      <ul className="min-w-0 flex-1 space-y-1.5">
        {slices.map((slice) => (
          <li key={slice.id} className="flex items-center gap-2 text-sm">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: slice.color }}
            />
            <span className="min-w-0 flex-1 truncate text-muted-foreground">
              {slice.name}
            </span>
            <span className="tabular shrink-0 text-xs font-semibold">
              {Math.round((slice.value / total) * 100)}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
