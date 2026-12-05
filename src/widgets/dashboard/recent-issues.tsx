"use client";

/**
 * SO'NGGI MUROJAATLAR — MAKETDAGI JADVAL.
 *
 * ⚠️ HOLAT YORLIG'I TO'LA RANGLI, panelning boshqa joylaridagi
 * kabi YUMSHOQ EMAS. Sabab: maketda shunday va bu asosli —
 * bu jadval panelning eng pastida, ko'z tez yugurib o'tadigan
 * joyda turadi. To'la rangli yorliq bir qarashda o'qiladi.
 * Murojaatlar ro'yxati sahifasida (`/issues`) esa yorliqlar
 * o'nlab qatorda takrorlanadi va o'sha yerda to'la rang
 * "chiroqlar gulxani" bo'lib ketardi — shuning uchun u yerda
 * `ISSUE_STATUS` ning yumshoq ranglari qoladi.
 *
 * ⚠️ "MUDDATI O'TGAN" — ALOHIDA YORLIQ, holat EMAS: bazada
 * bunday status yo'q (`isOverdue` — bayroq). Lekin xodim uchun
 * "jarayonda, lekin muddati o'tgan" murojaat — BOSHQA holat va
 * uni ko'k "Jarayonda" yorlig'i bilan ko'rsatish xatoni
 * yashirardi.
 *
 * ⚠️ QISQA NOMLAR (maketdagi kabi): "Jarayonda", "Hal qilingan".
 * `labels.ts` dagi rasmiy nomlar ("Ko'rib chiqilmoqda") tor
 * ustunda ikki qatorga bo'linib, jadval qatorlarini
 * balandlashtirib yuborardi.
 */

import Link from "next/link";

import type { IssueListItem, IssueStatus } from "@/shared/api/types";
import { ISSUE_SOURCE } from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
import { formatDateNumericUz, formatTimeUz } from "@/shared/lib/date";

const STATUS_PILL: Record<IssueStatus, { label: string; className: string }> = {
  new: { label: "Yangi", className: "bg-green-600 text-white" },
  in_progress: { label: "Jarayonda", className: "bg-blue-600 text-white" },
  resolved: { label: "Hal qilingan", className: "bg-emerald-500 text-white" },
  rejected: { label: "Rad etildi", className: "bg-slate-500 text-white" },
};

const OVERDUE_PILL = {
  label: "Muddati o'tgan",
  className: "bg-red-600 text-white",
};

/** Ustunlar kengligi — sarlavha va qatorlarda AYNI bo'lishi uchun. */
const GRID =
  "grid grid-cols-[1.5rem_6.5rem_minmax(0,1fr)_minmax(0,1fr)_6.75rem_5.5rem] items-center gap-2";

export const RecentIssues = ({ rows }: { rows: IssueListItem[] }) => {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Hali murojaat yo&apos;q
      </p>
    );
  }

  return (
    /*
      ⚠️ TELEFONDA GORIZONTAL AYLANADI: olti ustunni 360px ga
      siqish — har ustunni o'qib bo'lmas qilish demak. Ustunlar
      yashirilsa esa, maketdagi jadval boshqa jadvalga aylanardi.
    */
    <div className="thin-scroll overflow-x-auto">
      <div className="min-w-[44rem]">
        <div
          className={cn(
            GRID,
            "rounded-lg bg-secondary/60 px-2 py-1.5 text-[0.6875rem] font-medium text-muted-foreground",
          )}
        >
          <span>№</span>
          <span>Sana</span>
          <span>Fuqaro</span>
          <span>Mavzu</span>
          <span>Holati</span>
          <span className="text-right">Muddat</span>
        </div>

        <ul>
          {rows.map((issue, index) => {
            const closed =
              issue.status === "resolved" || issue.status === "rejected";
            const pill =
              issue.isOverdue && !closed
                ? OVERDUE_PILL
                : STATUS_PILL[issue.status];

            return (
              <li key={issue.id}>
                <Link
                  href={`/issues/${issue.id}`}
                  className={cn(
                    GRID,
                    "border-b border-border/50 px-2 py-[0.3125rem] transition-colors last:border-0 hover:bg-accent/60",
                  )}
                >
                  <span className="tabular text-sm font-bold">{index + 1}</span>

                  {/*
                    ⚠️ SANA VA VAQT BITTA USTUNDA, ikki ustunda
                    EMAS: ular bitta hodisani bildiradi va
                    ajratilsa, jadvalda ikki tor ustun paydo
                    bo'lib, "Mavzu" ga joy qolmasdi.
                  */}
                  <span className="tabular flex items-baseline gap-1.5 whitespace-nowrap text-xs">
                    <span>{formatDateNumericUz(issue.createdAt)}</span>
                    <span className="text-muted-foreground">
                      {formatTimeUz(issue.createdAt)}
                    </span>
                  </span>

                  <span className="truncate text-[0.8125rem]">
                    {issue.citizen?.name ??
                      (issue.author
                        ? `${issue.author.firstName} ${issue.author.lastName}`
                        : ISSUE_SOURCE[issue.source].label)}
                  </span>

                  <span className="truncate text-[0.8125rem]">{issue.title}</span>

                  <span>
                    <span
                      className={cn(
                        "inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.6875rem] font-semibold",
                        pill.className,
                      )}
                    >
                      {pill.label}
                    </span>
                  </span>

                  {/*
                    ⚠️ YOPILGAN MUROJAATDA MUDDAT KERAK EMAS
                    ("—"): ish tugagan, muddat esa faqat
                    KUTILAYOTGAN ish uchun ma'noga ega.
                  */}
                  <span
                    className={cn(
                      "tabular whitespace-nowrap text-right text-xs",
                      issue.isOverdue && !closed
                        ? "font-bold text-destructive"
                        : "text-muted-foreground",
                    )}
                  >
                    {closed || !issue.dueAt
                      ? "—"
                      : formatDateNumericUz(issue.dueAt)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
