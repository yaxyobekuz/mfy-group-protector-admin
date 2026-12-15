"use client";
import { useState, type ReactNode } from "react";
import {
  Zap,
  Flame,
  Droplets,
  Trash2,
  Building2,
  HeartPulse,
  School,
  TreePine,
  Milestone as RoadIcon,
  Landmark,
  Search,
  SlidersHorizontal,
  MessagesSquare,
  ChevronDown,
} from "lucide-react";
import { Input } from "./input";
import { Button } from "./button";
import { formatDateTimeUz } from "@/shared/lib/date";
import { cn } from "@/shared/lib/cn";

const icons = [
  [/^Elektr/i, Zap, "bg-amber-500/15 text-amber-700 dark:text-amber-300"],
  [/gaz/i, Flame, "bg-orange-500/15 text-orange-700 dark:text-orange-300"],
  [/^Ichimlik/i, Droplets, "bg-sky-500/15 text-sky-700 dark:text-sky-300"],
  [/^Toza/i, Trash2, "bg-teal-500/15 text-teal-700 dark:text-teal-300"],
  [/^Avtomobil/i, RoadIcon, "bg-slate-500/15 text-slate-700 dark:text-slate-200"],
  [/^Maktab/i, School, "bg-violet-500/15 text-violet-700 dark:text-violet-300"],
  [/^Sog/i, HeartPulse, "bg-rose-500/15 text-rose-700 dark:text-rose-300"],
  [/^(Ekolog|Obodon)/i, TreePine, "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"],
  [/^(Qurilish)/i, Building2, "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300"],
] as const;
export function ServiceIcon({ name }: { name?: string }) {
  const [, Icon, color] = icons.find(([re]) => re.test(name ?? "")) ?? [
    null,
    Landmark,
    "bg-primary/10 text-primary",
  ];
  return (
    <span
      aria-hidden
      className={cn("inline-flex size-10 shrink-0 items-center justify-center rounded-xl", color)}
    >
      <Icon className="size-5" />
    </span>
  );
}
export function QueueFilters({
  children,
  value,
  placeholder,
  search,
  count,
}: {
  children: ReactNode;
  value?: string;
  placeholder: string;
  search: (v: string) => void;
  count: number;
}) {
  const [open, setOpen] = useState(false);
  return (
    <section aria-label="Qidiruv va filtrlar" className="mb-4 space-y-2">
      <div className="flex gap-2">
        <div className="relative min-w-0 flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label={placeholder}
            className="w-full bg-card pl-9"
            placeholder={placeholder}
            value={value ?? ""}
            onChange={(e) => search(e.target.value)}
          />
        </div>
        <Button
          type="button"
          className="h-10 sm:hidden"
          variant="outline"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <SlidersHorizontal className="size-4" />
          Filtr{count > 0 ? " (" + count + ")" : ""}
        </Button>
      </div>
      <div className={cn(!open && "hidden sm:block")}>{children}</div>
    </section>
  );
}
export function OriginalMessage({
  text,
  at,
  author,
}: {
  text: string;
  at?: string | null;
  author?: string | null;
}) {
  const [full, setFull] = useState(false);
  const long = text.length > 360 || text.split("\n").length > 5;
  return (
    <blockquote className="min-w-0 rounded-xl border border-sky-200/70 bg-sky-50/75 px-3.5 py-3 text-sm text-slate-800 [overflow-wrap:anywhere] dark:border-sky-700/40 dark:bg-sky-950/35 dark:text-slate-100">
      <div className="mb-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-sky-800 dark:text-sky-300">
        <MessagesSquare className="size-4 shrink-0" />
        <strong>Guruhdagi asl xabar</strong>
        {author && <span>{author}</span>}
        {at && (
          <time className="ml-auto tabular-nums" dateTime={at}>
            {formatDateTimeUz(at)}
          </time>
        )}
      </div>
      <p className={cn("whitespace-pre-wrap leading-relaxed", long && !full && "line-clamp-5")}>{text}</p>
      {long && (
        <button
          type="button"
          aria-expanded={full}
          className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-sky-800 hover:underline dark:text-sky-300"
          onClick={() => setFull((v) => !v)}
        >
          {full ? "Qisqartirish" : "To‘liq o‘qish"}
          <ChevronDown className={cn("size-4", full && "rotate-180")} />
        </button>
      )}
    </blockquote>
  );
}
