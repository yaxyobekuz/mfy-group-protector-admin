"use client";

/**
 * YIRIK KO'RSATKICH KARTASI — BOSHQARUV PANELINING BIRINCHI QATORI.
 *
 * ⚠️ `StatTile` DAN FARQI — TAQQOSLASH: plitka faqat "hozir
 * qancha" deydi, bu karta esa "o'tgan oyga nisbatan qanday" ham
 * deydi. Yakka raqam o'sishni ham, pasayishni ham ko'rsata
 * olmaydi — "4 647 murojaat" ko'p yoki kamligini faqat o'tgan
 * oyning 4 142 si bilan yonma-yon turganda bilish mumkin.
 *
 * ⚠️ RANG — MA'NOLI, BEZAK EMAS: yashil hal qilinganida, qizil
 * kechikkanida, sariq jarayondagisida. To'rttasi ham bir xil
 * bo'lsa, qator "to'rtta raqam" bo'lib qolardi; hammasi rangli
 * bo'lsa, rang ma'nosini yo'qotardi.
 *
 * ⚠️ O'SISH HAR DOIM YAXSHI EMAS (`invert`): kechikkanlar soni
 * oshgani YOMON holat va uni yashil o'q bilan ko'rsatish
 * panelning eng xavfli yolg'oni bo'lardi.
 */

import { ArrowUpRight, Minus, TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";

type KpiTone = "neutral" | "success" | "warning" | "danger";

/**
 * ⚠️ RANGLAR TAILWIND PALITRASIDAN, YANGI TOKEN OCHILMADI:
 * panelda rozetkalar allaqachon shu yo'l bilan bo'yaladi
 * (`labels.ts` dagi `className` lar) va mavzuga yangi to'rtta
 * o'zgaruvchi qo'shish ikki rejimda ham qayta tekshirishni talab
 * qilardi.
 */
const TONES: Record<KpiTone, { card: string; chip: string; value: string }> = {
  neutral: {
    card: "bg-sky-50 dark:bg-sky-950/30",
    chip: "bg-sky-100 text-sky-700 dark:bg-sky-900/60 dark:text-sky-300",
    value: "text-sky-700 dark:text-sky-300",
  },
  success: {
    card: "bg-emerald-50 dark:bg-emerald-950/30",
    chip: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-300",
    value: "text-emerald-700 dark:text-emerald-300",
  },
  warning: {
    card: "bg-amber-50 dark:bg-amber-950/30",
    chip: "bg-amber-100 text-amber-700 dark:bg-amber-900/60 dark:text-amber-300",
    value: "text-amber-700 dark:text-amber-300",
  },
  danger: {
    card: "bg-red-50 dark:bg-red-950/30",
    chip: "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-300",
    value: "text-red-700 dark:text-red-300",
  },
};

export const KpiCard = ({
  label,
  value,
  icon: Icon,
  tone = "neutral",
  caption,
  delta = null,
  share,
  invert = false,
  href,
}: {
  label: string;
  value: number | null | undefined;
  icon: LucideIcon;
  tone?: KpiTone;
  /**
   * Raqam ostidagi qator — odatda oqim ("Oxirgi 30 kunda: 412").
   *
   * ⚠️ YIRIK RAQAM — HOZIRGI JAMI, OQIM EMAS. Ikkisi bitta
   * kartada turadi va ular BOSHQA narsa: "3 928 ta hal
   * qilingan" — butun davr bo'yicha, "oxirgi 30 kunda 412" —
   * shu oyniki. Izohsiz qoldirilsa, o'sish foizi qaysi raqamga
   * tegishli ekani bilinmasdi.
   */
  caption?: string;
  /** O'sish foizi — oqim bo'yicha hisoblangan. */
  delta?: number | null;
  /** Jamidan ulushi ("84.5%") — kartaning o'ng yuqorisida. */
  share?: string | null;
  /** `true` — o'sish yomon (kechikkanlar, rad etilganlar). */
  invert?: boolean;
  href?: string;
}) => {
  const palette = TONES[tone];

  const up = delta !== null && delta > 0;
  const flat = delta !== null && delta === 0;

  const good = invert ? !up : up;

  const body = (
    <div className="flex h-full flex-col gap-1.5 p-3">
      <div className="flex items-start justify-between gap-2">
        <span
          className={cn("grid size-8 shrink-0 place-items-center rounded-lg", palette.chip)}
        >
          <Icon className="size-[18px]" />
        </span>

        {/* ⚠️ ULUSH O'NG YUQORIDA: u raqamning MA'NOSINI beradi
            ("3 928" — bu ko'pmi? 84.5% esa aniq javob). */}
        {share ? (
          <span className="tabular rounded-full bg-background/70 px-2 py-0.5 text-xs font-semibold">
            {share}
          </span>
        ) : null}

        {href ? (
          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-background/70 text-muted-foreground transition-colors group-hover:text-foreground">
            <ArrowUpRight className="size-3.5" />
          </span>
        ) : null}
      </div>

      <div className="mt-auto">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>

        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-1">
          <p className={cn("metric text-2xl font-semibold", palette.value)}>
            {value ?? "—"}
          </p>

          {delta !== null ? (
            <span
              className={cn(
                "flex items-center gap-0.5 text-xs font-semibold",
                flat
                  ? "text-muted-foreground"
                  : good
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400",
              )}
            >
              {flat ? (
                <Minus className="size-3" />
              ) : up ? (
                <TrendingUp className="size-3" />
              ) : (
                <TrendingDown className="size-3" />
              )}
              {up ? "+" : ""}
              {delta}%
            </span>
          ) : null}
        </div>

        {/*
          ⚠️ ANIQ SON YOZILADI, FAQAT FOIZ EMAS: "+12%" degan
          o'sish 10 tadan 11 taga ham, 4 142 dan 4 647 ga ham
          to'g'ri keladi va ikkisi butunlay boshqa narsa.
        */}
        {caption ? (
          <p className="mt-0.5 text-[11px] text-muted-foreground">{caption}</p>
        ) : null}
      </div>
    </div>
  );

  const card = (
    <Card className={cn("h-full overflow-hidden border-transparent", palette.card)}>
      {body}
    </Card>
  );

  if (href) {
    return (
      <Link href={href} className="group block h-full rounded-2xl">
        {card}
      </Link>
    );
  }

  return card;
};
