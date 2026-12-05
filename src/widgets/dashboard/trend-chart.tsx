"use client";

/**
 * MUROJAATLAR DINAMIKASI — UCH CHIZIQ.
 *
 * ⚠️ UCHTA QATOR BIRGA, uchta alohida grafikda EMAS: savol
 * "qancha keldi" emas, "KELGANIGA NISBATAN qancha yopildi va
 * qanchasi kechikdi". Alohida grafiklarda bu nisbat ko'zga
 * tashlanmaydi — odam ikki rasmni xayolida ustma-ust qo'yishi
 * kerak bo'lardi.
 *
 * ⚠️ MAYDON (`Area`) JUDA SHAFFOF: maketda chiziq ostidagi rang
 * zo'rg'a sezilarli — u chiziqni "og'irlashtiradi", lekin ostidagi
 * chiziqni YOPMAYDI. To'q maydon bo'lsa, "Muddati o'tgan" qatori
 * "Hal qilingan" ostida ko'rinmay qolardi.
 *
 * ⚠️ HAR NUQTADA DOIRACHA: maketdagi kabi. Ular ma'lumot
 * NUQTALARI qayerdaligini aytadi — usiz silliq chiziqda "bu
 * o'lchangan qiymatmi yoki interpolyatsiyami" noma'lum qolardi.
 *
 * ⚠️ O'Z MASLAHAT OYNASI (`Tooltip` ichida `content`): standart
 * recharts oynasi qator nomlarini kulrang kichik matnda beradi.
 * Maketda esa har qator o'z rangli doirachasi bilan va qiymat
 * QALIN — xodim bir qarashda o'qiydi.
 */

import { useTheme } from "next-themes";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import type { DailyPoint } from "@/shared/api/types";
import {
  chartAxisColor,
  chartColors,
  chartGridColor,
} from "@/shared/config/chart-colors";
import { formatDayMonthUz } from "@/shared/lib/date";

/** Maketdagi qatorlar tartibi: Jami → Hal qilingan → Muddati o'tgan. */
const SERIES = [
  { key: "total", label: "Jami murojaatlar", short: "Jami", slot: 2 },
  { key: "resolved", label: "Hal qilingan", short: "Hal", slot: 0 },
  { key: "overdue", label: "Muddati o'tgan", short: "Muddati", slot: 1 },
] as const;

/**
 * ⚠️ "4K", "4000" EMAS: maketdagi o'q shunday. Besh belgili
 * raqam o'q kengligini ikki barobar oshirib, grafik maydonini
 * yeb qo'yardi.
 */
const compact = (value: number): string =>
  value >= 1000 ? `${Math.round(value / 100) / 10}K` : String(value);

interface TooltipRow {
  dataKey?: string | number;
  value?: number | string;
  color?: string;
  payload?: DailyPoint;
}

const ChartTooltip = ({
  active,
  payload,
}: {
  active?: boolean;
  payload?: TooltipRow[];
}) => {
  if (!active || !payload || payload.length === 0) return null;

  const date = payload[0]?.payload?.date;

  return (
    <div className="rounded-xl border border-border bg-card/95 px-3 py-2 shadow-lift backdrop-blur">
      <p className="mb-1 text-xs font-semibold">
        {date ? formatDayMonthUz(date) : ""}
      </p>
      <ul className="space-y-0.5">
        {payload.map((row) => {
          const series = SERIES.find((item) => item.key === row.dataKey);
          return (
            <li key={String(row.dataKey)} className="flex items-center gap-2 text-xs">
              <span
                className="size-2 shrink-0 rounded-full"
                style={{ backgroundColor: row.color }}
              />
              <span className="text-muted-foreground">
                {series?.short ?? row.dataKey}:
              </span>
              <span className="tabular font-bold">
                {typeof row.value === "number"
                  ? row.value.toLocaleString("ru-RU")
                  : row.value}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export const TrendChart = ({ data }: { data: DailyPoint[] }) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const palette = chartColors(isDark);
  const axis = chartAxisColor(isDark);

  const rows = data.map((point) => ({
    ...point,
    label: formatDayMonthUz(point.date),
  }));

  return (
    <div className="flex h-full min-h-[200px] flex-col">
      {/*
        ⚠️ LEGENDA O'Z QO'LIMIZDA, recharts `<Legend/>` EMAS:
        maketda u grafikning USTIDA, chapga tekislangan va
        doirachalari yirik. Recharts legendasi esa o'z joyini
        grafik maydonidan oladi va uni ko'chirish uchun baribir
        `content` yozish kerak bo'lardi.
      */}
      <ul className="mb-1 flex flex-wrap items-center gap-x-4 gap-y-1 pl-1">
        {SERIES.map((series) => (
          <li key={series.key} className="flex items-center gap-1.5 text-xs">
            <span
              className="size-2.5 rounded-full"
              style={{ backgroundColor: palette[series.slot] }}
            />
            <span className="text-muted-foreground">{series.label}</span>
          </li>
        ))}
      </ul>

      <div className="min-h-0 flex-1">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={rows} margin={{ top: 6, right: 8, left: -22, bottom: 0 }}>
            <defs>
              {SERIES.map((series) => (
                <linearGradient
                  key={series.key}
                  id={`trend-${series.key}`}
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="1"
                >
                  <stop
                    offset="0%"
                    stopColor={palette[series.slot]}
                    stopOpacity={0.22}
                  />
                  <stop
                    offset="100%"
                    stopColor={palette[series.slot]}
                    stopOpacity={0.01}
                  />
                </linearGradient>
              ))}
            </defs>

            {/*
              ⚠️ FAQAT GORIZONTAL TO'R: tikka chiziqlar sanalar
              bilan takrorlanib, grafikni "katak daftar" qilardi.
            */}
            <CartesianGrid
              strokeDasharray="3 3"
              stroke={chartGridColor(isDark)}
              vertical={false}
            />

            <XAxis
              dataKey="label"
              tick={{ fontSize: 11, fill: axis }}
              tickLine={false}
              axisLine={false}
              interval="preserveStartEnd"
              minTickGap={24}
              dy={2}
            />
            <YAxis
              tick={{ fontSize: 11, fill: axis }}
              tickFormatter={compact}
              tickLine={false}
              axisLine={false}
              width={44}
              allowDecimals={false}
            />

            <Tooltip
              content={<ChartTooltip />}
              cursor={{ stroke: axis, strokeWidth: 1, strokeDasharray: "3 3" }}
            />

            {SERIES.map((series) => (
              <Area
                key={series.key}
                type="monotone"
                dataKey={series.key}
                name={series.label}
                stroke={palette[series.slot]}
                strokeWidth={2.5}
                fill={`url(#trend-${series.key})`}
                /*
                  ⚠️ DOIRACHA FONI — KARTA RANGI: nuqta chiziq
                  ustida "teshik" bo'lib turishi kerak, aks holda
                  qo'shni nuqtalar qo'shilib, chiziq qalinlashib
                  ko'rinardi.
                */
                dot={{
                  r: 3,
                  strokeWidth: 2,
                  stroke: isDark ? "#0a1832" : "#ffffff",
                  fill: palette[series.slot],
                }}
                activeDot={{ r: 5, strokeWidth: 2 }}
              />
            ))}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
