"use client";

/**
 * BOSHQARUV PANELINING KICHIK QURILISH BLOKLARI.
 *
 * ⚠️ TO'RT TABDA HAM AYNI SHAKLLAR ISHLATILADI (`overview-tab`,
 * `issues-tab`, `signals-tab`): har tabda qaytarilsa, bittasining
 * o'lchami yoki rangi o'zgarib, tablar bir-biridan ajralib
 * ketardi — holbuki ular BITTA sahifaning qismlari va xodim
 * ular orasida sekundda o'tadi.
 *
 * ⚠️ `StatTile` DAN FARQI: bular KARTA EMAS va havola ham emas —
 * ular karta ICHIDA, boshqa ko'rsatkichlar bilan yonma-yon
 * turadi. `StatTile` esa o'z kartasi bilan to'rda turadigan
 * plitka.
 */

import type { LucideIcon } from "lucide-react";
import Link from "next/link";

import { cn } from "@/shared/lib/cn";

type Tone = "default" | "primary" | "danger" | "warning";

/**
 * PLITKA BELGISINING RANGI — fon + matn birga.
 *
 * ⚠️ FON SHAFFOF (`/15`): plitka fonining o'zi ham to'q ko'k va
 * qattiq rangli kvadrat uning ustida "yopishtirilgan yorliq"
 * bo'lib ko'rinardi.
 */
const TILE_ICON: Record<Tone, string> = {
  default: "bg-sky-500/15 text-sky-500 dark:text-sky-400",
  primary: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  danger: "bg-destructive/15 text-destructive",
  warning: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
};

const TONE_TEXT: Record<Tone, string> = {
  default: "text-foreground",
  primary: "text-primary",
  danger: "text-destructive",
  warning: "text-severity-normal",
};

/**
 * YIRIK KO'RSATKICH — diagramma ustidagi qator uchun.
 *
 * ⚠️ RAQAM DIAGRAMMADAN KATTA: grafik YO'NALISHNI ko'rsatadi,
 * raqam esa ANIQ qiymatni va operatorga ikkalasi ham kerak.
 */
export const Metric = ({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: number | string;
  tone?: Tone;
}) => (
  <div>
    <p className="mb-0.5 text-xs text-muted-foreground">{label}</p>
    {/*
      ⚠️ `text-3xl` DAN `text-2xl` GA TUSHIRILDI: diagramma
      ustidagi uch raqam kartaning balandligini bekorga oshirib,
      grafikni pastga surib yuborardi. Raqam baribir yorliqdan
      IKKI BARAVAR katta — ya'ni "raqam diagrammadan yirik"
      qoidasi buzilmaydi.
    */}
    <p className={cn("metric text-2xl font-semibold", TONE_TEXT[tone])}>{value}</p>
  </div>
);

/**
 * IXCHAM KO'RSATKICH — belgisi bilan, to'rtlik qatorda.
 *
 * ⚠️ `href` IXTIYORIY: havolasiz ko'rsatkichda strelka ham,
 * sichqoncha ta'siri ham bo'lmaydi — aks holda bosib ko'rgan
 * odam hech narsa ochilmaganini ko'rib, panelni "buzuq" deb
 * o'ylardi.
 */
export const MiniStat = ({
  icon: Icon,
  label,
  value,
  tone = "default",
  href,
}: {
  icon?: LucideIcon;
  label: string;
  value: number | string;
  tone?: Tone;
  href?: string;
}) => {
  const body = (
    <>
      {/*
        ⚠️ YORLIQ QIRQILMAYDI, IKKI QATORGA O'TADI (`line-clamp-2`,
        `truncate` EMAS): yarim kenglikdagi kartada ikki ustunli
        to'rda "O'chirilgan xabar" → "O'chirilgan x…" bo'lib
        qirqilardi va qaysi son nimani anglatishi bilinmasdi.

        ⚠️ `items-start`: yorliq ikki qatorli bo'lganda belgi
        BIRINCHI qator bilan bir sathda qolishi kerak, o'rtada
        osilib qolmasligi.
      */}
      <div className="mb-1 flex items-start gap-1.5">
        {Icon ? (
          <Icon className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
        ) : null}
        <p className="line-clamp-2 text-[0.6875rem] leading-tight text-muted-foreground">
          {label}
        </p>
      </div>
      {/*
        ⚠️ `text-2xl` DAN `text-xl` GA: bu shakl endi "Platforma
        holati" da SAKKIZ marta takrorlanadi va yirik raqam
        kartani ikki qatordan uch qatorga cho'zib yuborardi.
      */}
      <p className={cn("metric text-xl font-semibold", TONE_TEXT[tone])}>{value}</p>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-lg bg-secondary/50 p-2 transition-colors hover:bg-secondary"
      >
        {body}
      </Link>
    );
  }

  return <div className="rounded-lg bg-secondary/50 p-2">{body}</div>;
};

/**
 * YORLIQ — RAQAM QATORI.
 *
 * ⚠️ IZOH MAYDONI YO'Q va bu ataylab olib tashlandi: qator
 * yorlig'i o'zi tushunarli bo'lishi kerak. Izoh kerak bo'lsa,
 * demak yorliq noto'g'ri tanlangan.
 */
export const StatRow = ({
  label,
  value,
  tone = "default",
  href,
}: {
  label: string;
  value: number | string;
  tone?: Tone;
  href?: string;
}) => {
  const content = (
    <>
      <span className="min-w-0 truncate">{label}</span>
      <span className={cn("tabular shrink-0 font-semibold", TONE_TEXT[tone])}>
        {value}
      </span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="-mx-2 flex items-center justify-between gap-2 rounded-lg px-2 py-0.5 text-sm transition-colors hover:bg-secondary"
      >
        {content}
      </Link>
    );
  }

  return (
    <div className="flex items-center justify-between gap-2 py-0.5 text-sm">{content}</div>
  );
};

/**
 * MA'LUMOT YO'Q — KARTA ICHIDA.
 *
 * ⚠️ `EmptyState` DAN FARQI: u BUTUN SAHIFA uchun (belgi,
 * sarlavha, izoh), bu esa kartaning ichidagi bitta diagramma
 * yoki ro'yxat uchun — to'liq bo'sh holat kartani cho'zib
 * yuborardi.
 */
export const NoData = ({ text = "Hali ma'lumot yo'q" }: { text?: string }) => (
  <p className="py-10 text-center text-sm text-muted-foreground">{text}</p>
);

/**
 * RANGLI NUQTALI QATOR — "MUHIM KO'RSATKICHLAR" BLOKI UCHUN.
 *
 * ⚠️ NUQTA — YORLIQ, BEZAK EMAS: bu blokdagi qatorlar bitta
 * butunning bo'laklari (murojaat qaysi kanaldan kelgani) va
 * ularning ranglari boshqa bloklardagi AYNI bo'lakning rangi
 * bilan bir xil. Shunda odam halqadagi ko'k bo'lak bilan shu
 * yerdagi ko'k nuqtani bog'lay oladi.
 *
 * ⚠️ RANG PROPDAN (hex), KLASSDAN EMAS: ranglar `chart-colors`
 * shkalasidan keladi va ular Tailwind klassi emas. Klassga
 * o'girilsa, shkala o'zgarganda ikki joyni tuzatish kerak
 * bo'lardi.
 */
export const DotRow = ({
  color,
  label,
  value,
  href,
}: {
  color: string;
  label: string;
  value: number | string;
  href?: string;
}) => {
  const content = (
    <>
      <span
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: color }}
      />
      <span className="min-w-0 flex-1 truncate text-[0.8125rem]">{label}</span>
      <span className="tabular shrink-0 text-sm font-bold">{value}</span>
    </>
  );

  const className =
    "flex items-center gap-2.5 border-b border-border/50 py-[0.4375rem] last:border-0";

  if (href) {
    return (
      <Link
        href={href}
        className={cn(className, "-mx-1.5 px-1.5 transition-colors hover:bg-accent/60")}
      >
        {content}
      </Link>
    );
  }

  return <div className={className}>{content}</div>;
};

/**
 * BELGILI PLITKA — "TEZKOR MA'LUMOTLAR" BLOKI UCHUN.
 *
 * ⚠️ `MiniStat` DAN FARQI — BELGI YIRIK VA RANGLI: maketda bu
 * plitkalar panelning "tezkor javob" burchagi va ularning
 * belgisi (termometr, ogohlantirish uchburchagi) qiymatning
 * MA'NOSINI aytadi. `MiniStat` esa zich ro'yxatlar uchun va
 * u yerda yirik belgi joyni yeb qo'yardi — shuning uchun
 * ikkitasi alohida qoladi.
 *
 * ⚠️ PLITKA CHEGARALI: maketda ular karta ichidagi KARTA.
 * Faqat fon bilan ajratilsa, to'q ko'k ustida to'q ko'k plitka
 * ko'rinmay qolardi.
 */
export const TileStat = ({
  icon: Icon,
  label,
  value,
  tone = "default",
  href,
}: {
  icon: LucideIcon;
  label: string;
  value: number | string;
  tone?: Tone;
  href?: string;
}) => {
  const body = (
    <>
      <span
        className={cn(
          "grid size-9 shrink-0 place-items-center rounded-xl",
          TILE_ICON[tone],
        )}
      >
        <Icon className="size-5" strokeWidth={2.2} />
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[0.6875rem] leading-tight text-muted-foreground">
          {label}
        </span>
        <span className="metric mt-0.5 block truncate text-lg font-bold">
          {value}
        </span>
      </span>
    </>
  );

  const className =
    "flex items-center gap-2.5 rounded-xl border border-border/70 bg-secondary/40 p-2.5";

  if (href) {
    return (
      <Link href={href} className={cn(className, "transition-colors hover:bg-accent/60")}>
        {body}
      </Link>
    );
  }

  return <div className={className}>{body}</div>;
};
