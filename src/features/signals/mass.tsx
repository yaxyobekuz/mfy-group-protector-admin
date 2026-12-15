"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { useSession } from "@/entities/session/auth-provider";
import type { UtilityMass, UtilityReport } from "@/shared/api/types";
import { formatDateTimeUz } from "@/shared/lib/date";
import { ChevronDown, MessagesSquare } from "lucide-react";

export function Mass({ id, mass }: { id: string; mass: UtilityMass }) {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const preview = mass.preview ?? [];
  const many = mass.messages > preview.length;
  const entries = useQuery({
    queryKey: ["utility-reports", user?.id, id, mass.messages],
    queryFn: () => api.get<UtilityReport[]>("/signals/" + id + "/reports"),
    enabled: mass.messages > 1 && many && (open || !preview.length),
  });
  if (mass.messages < 2) return null;
  const color =
    mass.people >= 11
      ? "bg-red-500/10 text-red-800 dark:text-red-200"
      : mass.people >= 6
        ? "bg-orange-500/10 text-orange-800 dark:text-orange-200"
        : mass.people >= 3
          ? "bg-amber-500/10 text-amber-800 dark:text-amber-200"
          : "bg-emerald-500/10 text-emerald-800 dark:text-emerald-200";
  const rows = open || !preview.length ? (entries.data ?? preview) : preview;
  return (
    <section className="overflow-hidden rounded-xl border border-sky-200/70 bg-sky-50/75 dark:border-sky-700/40 dark:bg-sky-950/35">
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 text-xs text-sky-800 dark:text-sky-300">
        <MessagesSquare className="size-4" />
        <span className="font-semibold">Guruhdagi asl xabarlar</span>
        <strong className={"rounded-md px-2 py-1 " + color}>{mass.messages} ta xabar</strong>
        {mass.people > 0 && (
          <span className="border-l border-current/30 pl-2">{mass.people} nafar fuqaro</span>
        )}
        {many && (
          <button
            type="button"
            className="ml-auto flex items-center gap-1 font-semibold hover:underline"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? "Qisqartirish" : "Barchasini ko‘rish"}
            <ChevronDown className={open ? "size-4 rotate-180" : "size-4"} />
          </button>
        )}
      </div>
      <div className="max-h-80 divide-y divide-sky-800/10 overflow-auto px-3 dark:divide-sky-200/20">
        {entries.isFetching && <p className="py-2 text-xs">Yuklanmoqda…</p>}
        {entries.isError && (
          <button className="py-2 text-sm text-destructive" onClick={() => void entries.refetch()}>
            Qayta yuklash
          </button>
        )}
        {rows.map((m) => (
          <div key={m.id} className="grid items-baseline gap-1 py-2 sm:grid-cols-[8.5rem_1fr] sm:gap-3">
            <time className="text-xs tabular-nums text-muted-foreground">{formatDateTimeUz(m.sentAt)}</time>
            <p className="min-w-0 whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
              {m.text}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
