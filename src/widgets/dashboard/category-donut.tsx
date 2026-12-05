"use client";

/**
 * YO'NALISHLAR HALQASI — "MUROJAATLARNING YO'NALISHLARI".
 *
 * ⚠️ HALQA, DOIRA EMAS: o'rtadagi bo'shliq JAMI raqami uchun
 * kerak. Maketda ham shunday — odam avval "qancha" ni ko'radi,
 * keyin "qaysi yo'nalishda" ga o'tadi.
 *
 * ⚠️ FAQAT TO'RTTA YO'NALISH + "BOSHQA": yo'nalishlar o'nlab
 * bo'lishi mumkin va hammasi chizilsa, halqa ingichka
 * bo'laklarga maydalanib, hech biri o'qilmay qolardi. Qolganlari
 * bitta "Boshqa" bo'lagiga yig'iladi — u ham o'z foizi bilan
 * ko'rinadi, ya'ni ma'lumot YASHIRILMAYDI.
 *
 * ⚠️ FOIZ YAXLITLANADI, lekin yig'indi 100% dan chiqib
 * ketmaydi: oxirgi qator qolgan foizni oladi. Aks holda
 * "28+24+20+16+12 = 101%" kabi holat chiqib, jadvalga ishonch
 * yo'qolardi.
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

/** "Boshqa" bo'lagi — maketdagi och kulrang-ko'k. */
const OTHER_COLOR = "#b9c8e8";

export const CategoryDonut = ({
  rows,
  limit = 4,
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

  /**
   * ⚠️ OXIRGI FOIZ — QOLDIQ: yuqoridagi izohdagi "101%"
   * muammosi shu yerda yopiladi.
   */
  let used = 0;
  const percents = slices.map((slice, index) => {
    if (index === slices.length - 1) return Math.max(0, 100 - used);
    const value = Math.round((slice.value / total) * 100);
    used += value;
    return value;
  });

  return (
    <div className="flex items-center gap-3">
      <div className="relative size-[108px] shrink-0 sm:size-[118px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={slices}
              dataKey="value"
              nameKey="name"
              innerRadius="62%"
              outerRadius="100%"
              paddingAngle={1}
              strokeWidth={0}
              /*
                ⚠️ SOAT MILI BO'YICHA, 12 DAN BOSHLAB: maketdagi
                kabi. Standart recharts teskari aylanadi va eng
                katta bo'lak chapda qolib, ro'yxat tartibi bilan
                mos kelmasdi.
              */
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

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="metric text-xl font-bold leading-none">
            {total.toLocaleString("ru-RU")}
          </p>
          <p className="mt-1 text-[0.6875rem] text-muted-foreground">Jami</p>
        </div>
      </div>

      <ul className="min-w-0 flex-1 space-y-[0.4375rem]">
        {slices.map((slice, index) => (
          <li key={slice.id} className="flex items-center gap-2 text-[0.8125rem]">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: slice.color }}
            />
            <span className="min-w-0 flex-1 truncate">{slice.name}</span>
            <span className="tabular shrink-0 text-[0.8125rem] font-bold">
              {percents[index]}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
