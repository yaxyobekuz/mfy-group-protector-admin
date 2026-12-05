"use client";

/**
 * KO'RSATKICH KARTASI — MIJOZ MAKETIDAN (`dashboard.PNG`).
 *
 * ⚠️ TO'RT KARTA — TO'RT RANG, va rang MA'NO tashiydi: ko'k —
 * umumiy oqim, yashil — yopilgan ish, sariq — jarayondagi,
 * qizil — muddati o'tgan. Shuning uchun rang "tema"dan emas,
 * KO'RSATKICHDAN keladi va tungi/kunduzgi rejimda bir xil
 * qoladi: muddati o'tgan murojaat kunduzi ham qizil.
 *
 * ⚠️ GRADIYENT CSS KLASSIDA (`globals.css` dagi `.kpi-*`), bu
 * yerda emas: bitta gradiyent uchta rang to'xtamidan iborat va
 * ular komponentda yozilsa, to'rt kartada o'n ikki hex
 * takrorlanardi.
 *
 * ⚠️ BUTUN KARTA — HAVOLA: panel "hozir nima kutib turibdi"
 * degan savolga javob beradi. Xodim 307 raqamini ko'rib, darhol
 * o'sha ro'yxatga o'tishi kerak; raqamni ko'rib, keyin yon
 * menyudan qidirish — ortiqcha qadam.
 */

import { TrendingDown, TrendingUp, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/shared/lib/cn";

export type KpiTone = "blue" | "green" | "amber" | "red";

/**
 * ⚠️ KLASS NOMLARI TO'LIQ YOZILADI (`kpi-blue`), `kpi-${tone}`
 * shaklida EMAS: Tailwind manbani matn sifatida o'qiydi va
 * yig'ilgan nomni TOPA OLMAYDI. Bu klasslar `globals.css` da
 * qo'lda yozilgani uchun hozir ishlardi, lekin keyinchalik
 * biri Tailwind utilitiga aylansa, u jim yo'qolardi.
 */
const TONE_CLASS: Record<KpiTone, string> = {
  blue: "kpi-blue",
  green: "kpi-green",
  amber: "kpi-amber",
  red: "kpi-red",
};

export const KpiCard = ({
  label,
  value,
  icon: Icon,
  tone,
  caption,
  delta = null,
  share = null,
  invert = false,
  href,
}: {
  label: string;
  value: number | null | undefined;
  icon: LucideIcon;
  tone: KpiTone;
  /** Maketdagi "O'tgan oy: 4 142" qatori. */
  caption?: string;
  /** Foizdagi O'SISH (o'tgan davrga nisbatan); `null` — ma'lumot yetmagan. */
  delta?: number | null;
  /**
   * Jamidagi ULUSH, foizda.
   *
   * ⚠️ `delta` BILAN BIR XIL KO'RINADI, lekin BOSHQA NARSA.
   * Maketda birinchi kartada "+12%" (o'sish), qolgan uchtasida
   * "84.5%", "8.9%", "6.6%" — bular jamidan ulush (3 928 / 4 647
   * = 84.5%). Ikkisi bitta `delta` ga tiqilsa, "hal qilingan
   * 84.5% ga o'sdi" degan YOLG'ON o'qilardi.
   */
  share?: number | null;
  /** `true` — o'sish YOMON (muddati o'tganlar). */
  invert?: boolean;
  href?: string;
}) => {
  const up = delta !== null && delta > 0;
  /**
   * ⚠️ MAKETDA HAMMA O'Q YASHIL, BU YERDA — MA'NOGA QARAB.
   * Maketda namuna ma'lumot bor va "muddati o'tgan +6.6%"
   * yashil ko'rsatilgan. Haqiqiy panelda bu YOLG'ON signal
   * bo'lardi: muddati o'tganlar o'sgani — yomon xabar va u
   * yashil o'q bilan "yaxshilanish" deb o'qilardi.
   */
  const good = invert ? !up : up;

  const body = (
    <div className="relative flex h-full items-center gap-3 p-3 sm:gap-3.5 sm:p-3.5">
      {/*
        ⚠️ BELGI AYLANASI — OQ EMAS, SHAFFOF OQ: har bir kartada
        fon rangi boshqa va qattiq oq aylana to'rt joyda to'rt
        xil kontrast berardi. Shaffoflik esa karta rangini o'zi
        bilan olib yuradi.
      */}
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white/20 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] sm:size-14">
        <Icon className="size-6 sm:size-7" strokeWidth={2.2} />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-xs font-semibold text-white/85 sm:text-sm">
          {label}
        </p>

        <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
          <p className="metric text-2xl font-bold text-white sm:text-[1.75rem]">
            {/*
              ⚠️ MINGLIK AJRATGICH TOR PROBEL (` ` emas,
              `toLocaleString`): maketdagi "4 647" shu ko'rinishda.
              Oddiy probel bo'lsa, raqam ustun chetida IKKIGA
              bo'linib ketishi mumkin edi.
            */}
            {value != null ? value.toLocaleString("ru-RU") : "—"}
          </p>

          {delta !== null ? (
            <span
              className={cn(
                "tabular flex items-center gap-0.5 text-xs font-bold sm:text-sm",
                good ? "text-emerald-300" : "text-rose-300",
              )}
            >
              {up ? (
                <TrendingUp className="size-3.5" />
              ) : (
                <TrendingDown className="size-3.5" />
              )}
              {up ? "+" : ""}
              {delta}%
            </span>
          ) : share !== null ? (
            /*
              ⚠️ ULUSH HAR DOIM YASHIL VA O'QI YUQORIGA: u
              o'zgarish emas, HOLAT. Qizil variant kerak emas —
              "muddati o'tganlar 6.6%" yomon xabar, lekin u
              kartaning O'ZI qizil bo'lgani uchun allaqachon
              ko'rinib turibdi.
            */
            <span className="tabular flex items-center gap-0.5 text-xs font-bold text-emerald-300 sm:text-sm">
              <TrendingUp className="size-3.5" />
              {share}%
            </span>
          ) : null}
        </div>

        {caption ? (
          <p className="mt-1 truncate text-[0.6875rem] text-white/75 sm:text-xs">
            {caption}
          </p>
        ) : null}
      </div>
    </div>
  );

  const className = cn(
    "block h-full overflow-hidden rounded-2xl shadow-card ring-1 ring-white/10",
    TONE_CLASS[tone],
  );

  if (href) {
    return (
      <Link
        href={href}
        className={cn(
          className,
          "transition-transform duration-200 hover:-translate-y-0.5 hover:shadow-lift",
        )}
      >
        {body}
      </Link>
    );
  }

  return <div className={className}>{body}</div>;
};
