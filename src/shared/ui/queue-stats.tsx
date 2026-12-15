"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/shared/lib/cn";

export type QueueStatTone = "primary" | "sky" | "success" | "warning" | "danger" | "neutral";

interface ToneStyles {
  bar: string;
  badge: string;
  badgeActive: string;
  value: string;
  alertSurface: string;
  activeSurface: string;
  hoverBorder: string;
  dot: string;
  dotHalo: string;
  chip: string;
}

const TONE_STYLES: Record<QueueStatTone, ToneStyles> = {
  primary: {
    bar: "bg-primary",
    badge: "bg-primary/10 text-primary ring-1 ring-primary/15 dark:bg-primary/15 dark:ring-primary/25",
    badgeActive: "bg-primary text-primary-foreground shadow-sm ring-1 ring-primary/30",
    value: "text-primary",
    alertSurface:
      "border-primary/30 bg-gradient-to-b from-primary/[0.06] via-card to-card dark:border-primary/35 dark:from-primary/[0.12]",
    activeSurface:
      "border-primary/55 ring-1 ring-primary/25 bg-gradient-to-b from-primary/[0.08] via-card to-card dark:border-primary/60 dark:ring-primary/30 dark:from-primary/[0.16]",
    hoverBorder: "hover:border-primary/45",
    dot: "bg-primary",
    dotHalo: "ring-primary/25",
    chip: "bg-primary/10 text-primary dark:bg-primary/15",
  },
  sky: {
    bar: "bg-sky-500",
    badge:
      "bg-sky-500/10 text-sky-600 ring-1 ring-sky-500/15 dark:bg-sky-400/15 dark:text-sky-300 dark:ring-sky-400/25",
    badgeActive: "bg-sky-600 text-white shadow-sm ring-1 ring-sky-500/30 dark:bg-sky-500",
    value: "text-foreground",
    alertSurface:
      "border-sky-500/30 bg-gradient-to-b from-sky-500/[0.05] via-card to-card dark:border-sky-400/35 dark:from-sky-400/[0.10]",
    activeSurface:
      "border-sky-500/55 ring-1 ring-sky-500/25 bg-gradient-to-b from-sky-500/[0.08] via-card to-card dark:border-sky-400/55 dark:ring-sky-400/30 dark:from-sky-400/[0.14]",
    hoverBorder: "hover:border-sky-500/45",
    dot: "bg-sky-500",
    dotHalo: "ring-sky-500/25",
    chip: "bg-sky-500/10 text-sky-700 dark:bg-sky-400/15 dark:text-sky-300",
  },
  success: {
    bar: "bg-emerald-500",
    badge:
      "bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/15 dark:bg-emerald-500/15 dark:text-emerald-400 dark:ring-emerald-500/25",
    badgeActive: "bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-500/30 dark:bg-emerald-500",
    value: "text-emerald-600 dark:text-emerald-400",
    alertSurface:
      "border-emerald-500/30 bg-gradient-to-b from-emerald-500/[0.05] via-card to-card dark:border-emerald-500/30 dark:from-emerald-500/[0.10]",
    activeSurface:
      "border-emerald-500/55 ring-1 ring-emerald-500/25 bg-gradient-to-b from-emerald-500/[0.08] via-card to-card dark:border-emerald-400/55 dark:ring-emerald-400/25 dark:from-emerald-500/[0.14]",
    hoverBorder: "hover:border-emerald-500/45",
    dot: "bg-emerald-500",
    dotHalo: "ring-emerald-500/25",
    chip: "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300",
  },
  warning: {
    bar: "bg-amber-500",
    badge:
      "bg-amber-500/10 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400 dark:ring-amber-500/25",
    badgeActive: "bg-amber-500 text-white shadow-sm ring-1 ring-amber-500/30",
    value: "text-amber-600 dark:text-amber-400",
    alertSurface:
      "border-amber-500/35 bg-gradient-to-b from-amber-500/[0.06] via-card to-card dark:border-amber-500/35 dark:from-amber-500/[0.11]",
    activeSurface:
      "border-amber-500/55 ring-1 ring-amber-500/25 bg-gradient-to-b from-amber-500/[0.09] via-card to-card dark:border-amber-400/55 dark:ring-amber-400/25 dark:from-amber-500/[0.15]",
    hoverBorder: "hover:border-amber-500/45",
    dot: "bg-amber-500",
    dotHalo: "ring-amber-500/25",
    chip: "bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300",
  },
  danger: {
    bar: "bg-red-500",
    badge:
      "bg-red-500/10 text-red-600 ring-1 ring-red-500/15 dark:bg-red-500/15 dark:text-red-400 dark:ring-red-500/25",
    badgeActive: "bg-red-600 text-white shadow-sm ring-1 ring-red-500/30 dark:bg-red-500",
    value: "text-red-600 dark:text-red-400",
    alertSurface:
      "border-red-500/35 bg-gradient-to-b from-red-500/[0.06] via-card to-card dark:border-red-500/35 dark:from-red-500/[0.12]",
    activeSurface:
      "border-red-500/55 ring-1 ring-red-500/25 bg-gradient-to-b from-red-500/[0.09] via-card to-card dark:border-red-400/60 dark:ring-red-400/30 dark:from-red-500/[0.16]",
    hoverBorder: "hover:border-red-500/45",
    dot: "bg-red-500",
    dotHalo: "ring-red-500/25",
    chip: "bg-red-500/10 text-red-700 dark:bg-red-500/15 dark:text-red-300",
  },
  neutral: {
    bar: "bg-slate-400 dark:bg-slate-400",
    badge:
      "bg-secondary text-muted-foreground ring-1 ring-border/70 dark:bg-secondary/80 dark:ring-border",
    badgeActive: "bg-foreground text-background shadow-sm ring-1 ring-foreground/20",
    value: "text-foreground",
    alertSurface: "border-border/80 bg-card dark:border-border",
    activeSurface:
      "border-foreground/35 ring-1 ring-foreground/15 bg-gradient-to-b from-muted/70 via-card to-card dark:border-slate-400/45 dark:ring-slate-400/20 dark:from-slate-400/[0.12]",
    hoverBorder: "hover:border-foreground/30 dark:hover:border-slate-400/45",
    dot: "bg-slate-400 dark:bg-slate-400",
    dotHalo: "ring-slate-400/25",
    chip: "bg-muted text-muted-foreground",
  },
};

export function formatStatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined) return "—";
  return value.toLocaleString("ru-RU");
}

export function formatStatPercent(part: number | null | undefined, whole: number | null | undefined): string | null {
  if (part === null || part === undefined || !whole || whole <= 0) return null;
  const raw = (part / whole) * 100;
  if (raw > 0 && raw < 0.1) return "<0.1%";
  const rounded = Math.round(raw * 10) / 10;
  return Number.isInteger(rounded) ? `${rounded}%` : `${rounded.toFixed(1)}%`;
}

export function getToneChipClass(tone: QueueStatTone): string {
  return TONE_STYLES[tone].chip;
}

export function getToneDotClass(tone: QueueStatTone): string {
  return TONE_STYLES[tone].dot;
}

interface QueueStatCardProps {
  label: string;
  value: ReactNode;
  icon: LucideIcon;
  tone?: QueueStatTone;
  /** Tint the big value using the tone color instead of default foreground. */
  accentValue?: boolean;
  /** Softly highlight card surface + top accent bar for alerts/warnings. */
  elevateTone?: boolean;
  /** Active filter state (used on button cards). */
  active?: boolean;
  /** Subtle pulsing dot on icon/header when attention is needed while inactive. */
  attention?: boolean;
  /** Footer slot for breakdown, progress bar, percentage share, or link cue. */
  footer?: ReactNode;
  /** Optional button click handler (renders `<button>`). */
  onClick?: () => void;
  /** Optional link href (renders `<Link>`). */
  href?: string;
  className?: string;
}

export function QueueStatCard({
  label,
  value,
  icon: Icon,
  tone = "neutral",
  accentValue = false,
  elevateTone = false,
  active = false,
  attention = false,
  footer,
  onClick,
  href,
  className,
}: QueueStatCardProps) {
  const styles = TONE_STYLES[tone];
  const interactive = Boolean(onClick || href);
  const showTopBar = active || elevateTone;

  const surfaceClass = cn(
    "group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-card p-3 sm:p-3.5 xl:p-4 text-left shadow-card",
    active
      ? styles.activeSurface
      : elevateTone
        ? styles.alertSurface
        : "border-border/75 dark:border-border",
    interactive &&
      cn(
        "cursor-pointer transition-[transform,box-shadow,border-color,background-color] duration-150 ease-out",
        "hover:-translate-y-0.5 hover:shadow-lift active:scale-[0.985]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        !active && styles.hoverBorder,
      ),
    className,
  );

  const inner = (
    <>
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute inset-x-0 top-0 h-[3px] transition-opacity duration-150",
          styles.bar,
          showTopBar ? "opacity-100" : interactive ? "opacity-0 group-hover:opacity-45" : "opacity-0",
        )}
      />

      <div className="flex min-h-[2rem] items-start justify-between gap-2 sm:min-h-[2.25rem]">
        <span
          className={cn(
            "min-w-0 text-xs font-medium leading-snug [text-wrap:balance] sm:text-[13px]",
            active ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {label}
        </span>

        <span
          aria-hidden
          className={cn(
            "relative grid size-7 shrink-0 place-items-center rounded-xl transition-[background-color,color,box-shadow,transform] duration-150 sm:size-8 xl:size-9",
            active ? styles.badgeActive : styles.badge,
            interactive && !active && "group-hover:scale-105",
          )}
        >
          <Icon className="size-3.5 sm:size-4" strokeWidth={2.1} />
          {attention && !active ? (
            <span
              className={cn(
                "absolute -right-0.5 -top-0.5 size-2 rounded-full ring-2 ring-card",
                styles.dot,
              )}
            />
          ) : null}
        </span>
      </div>

      <div className="mt-2 flex items-baseline justify-between gap-2 sm:mt-2.5">
        <span
          className={cn(
            "metric text-[1.5rem] font-bold sm:text-[1.75rem] xl:text-[1.9rem]",
            accentValue || active ? styles.value : "text-foreground",
          )}
        >
          {value}
        </span>

        {active ? (
          <span
            aria-hidden
            className={cn("size-2 shrink-0 rounded-full ring-4", styles.dot, styles.dotHalo)}
          />
        ) : null}
      </div>

      {footer ? <div className="mt-auto pt-2 sm:pt-2.5">{footer}</div> : null}
    </>
  );

  if (href) {
    return (
      <Link href={href} className={surfaceClass}>
        {inner}
      </Link>
    );
  }

  if (onClick) {
    return (
      <button type="button" aria-pressed={active} onClick={onClick} className={surfaceClass}>
        {inner}
      </button>
    );
  }

  return <div className={surfaceClass}>{inner}</div>;
}
