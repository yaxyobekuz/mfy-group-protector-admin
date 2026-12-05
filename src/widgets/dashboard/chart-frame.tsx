"use client";

/**
 * PANEL BLOKI — SARLAVHA + MAZMUN.
 *
 * ⚠️ MAKETDA HAR BLOKNING SARLAVHASIDA RANGLI BELGI BOR va u
 * bezak emas: panelda o'nga yaqin blok bor, ularning sarlavhasi
 * esa bir xil kattalikda. Belgi — blokni KO'Z BILAN topishning
 * eng tez yo'li ("olovli — muhim ko'rsatkichlar").
 *
 * ⚠️ BELGI FONSIZ, FAQAT RANGLI: maketdagi belgilar "kvadrat
 * ichida" emas. Fon qo'shilsa, sarlavha qatori kartaning o'zidan
 * balandroq bo'lib, blok ikki qavatli ko'rinardi.
 *
 * ⚠️ `action` VA `href` IKKALASI HAM BO'LISHI MUMKIN: grafikda
 * davr tanlagich (`action`), jadvalda "Barchasi →" havolasi
 * (`href`). Ular bir blokda uchrashmaydi, lekin API ikkalasini
 * ham qabul qiladi — aks holda har yangi blok uchun yangi
 * komponent yozilardi.
 */

import Link from "next/link";
import { ArrowRight, type LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/cn";
import { Card } from "@/shared/ui/card";

export type FrameTone = "sky" | "blue" | "green" | "amber" | "yellow" | "red";

/**
 * ⚠️ RANGLAR TAILWIND SHKALASIDAN, TOKENDAN EMAS: bular
 * ma'no-ranglar (olov — sariq, ogohlantirish — qizil) va ular
 * mavzuga bog'liq emas. `--primary` ga bog'lansa, hamma belgi
 * bir xil ko'k bo'lib, farqlash ma'nosi yo'qolardi.
 */
const TONE: Record<FrameTone, string> = {
  sky: "text-sky-400",
  blue: "text-blue-500 dark:text-blue-400",
  green: "text-emerald-500 dark:text-emerald-400",
  amber: "text-orange-500 dark:text-orange-400",
  yellow: "text-amber-500 dark:text-amber-400",
  red: "text-rose-500 dark:text-rose-400",
};

interface Props {
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  tone?: FrameTone;
  href?: string;
  /** `null` — faqat o'q belgisi (maketdagi "Tumanlar kesimida"). */
  hrefLabel?: string | null;
  action?: React.ReactNode;
  className?: string;
  /** Mazmun o'z yon bo'shlig'ini o'zi beradi (jadval chetgacha). */
  flush?: boolean;
  children: React.ReactNode;
}

export const ChartFrame = ({
  title,
  subtitle,
  icon: Icon,
  tone = "blue",
  href,
  hrefLabel = "Batafsil",
  action,
  className,
  flush = false,
  children,
}: Props) => (
  <Card className={cn("flex h-full flex-col overflow-hidden", className)}>
    <div className="flex items-center justify-between gap-2 px-3.5 pb-2 pt-3">
      <div className="flex min-w-0 items-center gap-2">
        {Icon ? (
          <Icon className={cn("size-[1.125rem] shrink-0", TONE[tone])} />
        ) : null}
        <div className="min-w-0">
          <h2 className="truncate text-[0.9375rem] font-bold tracking-tight">
            {title}
          </h2>
          {subtitle ? (
            <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          ) : null}
        </div>
      </div>

      {action}

      {href ? (
        /*
          ⚠️ HAVOLA BREND RANGIDA, kulrang EMAS: maketda
          "Barchasi →" yorqin ko'k va u blokdagi YAGONA
          bosiladigan joy. Kulrang bo'lsa, u sarlavhaning
          davomi bo'lib ko'rinardi.
        */
        <Link
          href={href}
          aria-label={hrefLabel ?? `${title} — batafsil`}
          className="flex shrink-0 items-center gap-1 rounded-lg px-1.5 py-1 text-xs font-semibold text-primary transition-colors hover:bg-accent"
        >
          {hrefLabel}
          <ArrowRight className="size-4" />
        </Link>
      ) : null}
    </div>

    <div className={cn("min-h-0 flex-1", flush ? "pb-2" : "px-3.5 pb-3.5")}>
      {children}
    </div>
  </Card>
);
