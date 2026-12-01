"use client";

/**
 * SO'NGGI MUROJAATLAR — BOSHQARUV PANELIDAGI JADVAL.
 *
 * ⚠️ `/issues` RO'YXATINING NUSXASI EMAS: u yerda filtr,
 * sahifalash, ijrochi, yo'nalish va qidiruv bor. Bu yerda esa
 * BESHTA qator va beshta ustun — "hozir nima kelyapti" degan
 * savolga javob. Ko'proq ustun qo'yilsa, ikki ro'yxat bir kuni
 * ajralib ketardi.
 *
 * ⚠️ FUQARO USTUNI BOR: raqam va mavzu kimdan kelganini
 * aytmaydi, xodim esa odatda aynan ismni izlaydi. Fuqaro
 * ko'rsatilmagan bo'lsa (signal yoki paneldan kiritilgan),
 * manba yoziladi — bo'sh katakcha "ma'lumot yo'qolgan" dek
 * ko'rinardi.
 *
 * ⚠️ MUDDAT USTUNI SANA, HOLAT EMAS: "kechikkan" belgisi
 * allaqachon holat rozetkasida bor. Yopilgan murojaatda esa
 * muddat MA'NOSIZ — u yerda chiziqcha turadi.
 */

import Link from "next/link";

import type { IssueListItem } from "@/shared/api/types";
import { ISSUE_SOURCE, ISSUE_STATUS } from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
import { formatDateUz } from "@/shared/lib/date";
import { Badge } from "@/shared/ui/badge";

export const RecentIssues = ({ rows }: { rows: IssueListItem[] }) => {
  if (rows.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Hali murojaat yo&apos;q
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      {/*
        ⚠️ ENG KICHIK KENGLIK 520px: karta uchdan ikki ustunda
        turadi va 640px da gorizontal scroll CHIQIB ketardi —
        jadvalning oxirgi ustuni ko'rinmay qolardi.
      */}
      <table className="w-full min-w-[560px]">
        <thead>
          <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
            <th className="w-7 pb-1.5 font-medium">№</th>
            {/* ⚠️ `whitespace-nowrap`: "27-oktabr, 2026" tor
                ustunda IKKI QATORGA bo'linib, qator balandligini
                ikki barobar oshirardi. */}
            <th className="w-28 whitespace-nowrap pb-1.5 font-medium">Sana</th>
            <th className="w-28 pb-1.5 font-medium">Fuqaro</th>
            <th className="pb-1.5 font-medium">Mavzu</th>
            <th className="w-28 pb-1.5 font-medium">Holati</th>
            <th className="w-24 whitespace-nowrap pb-1.5 text-right font-medium">
              Muddat
            </th>
          </tr>
        </thead>

        <tbody>
          {rows.map((issue, index) => {
            const status = ISSUE_STATUS[issue.status];
            const closed = issue.status === "resolved" || issue.status === "rejected";

            return (
              <tr
                key={issue.id}
                className="border-t border-border/60 transition-colors hover:bg-secondary"
              >
                <td className="tabular py-1.5 text-xs text-muted-foreground">
                  {index + 1}
                </td>
                {/*
                  ⚠️ FAQAT SANA, SOATSIZ: soat ustunni ikki
                  barobar kengaytirardi, holbuki "bugunmi yoki
                  o'tgan haftami" degan savolga sana o'zi javob
                  beradi.
                */}
                <td className="whitespace-nowrap py-1.5 pr-2 text-xs text-muted-foreground">
                  {formatDateUz(issue.createdAt)}
                </td>
                <td className="max-w-0 truncate py-1.5 pr-2 text-sm">
                  {issue.citizen?.name ??
                    (issue.author
                      ? `${issue.author.firstName} ${issue.author.lastName}`
                      : ISSUE_SOURCE[issue.source].label)}
                </td>
                <td className="max-w-0 py-1.5 pr-2 text-sm">
                  {/* ⚠️ MAVZU — HAVOLA: panelning asosiy harakati
                      murojaatni OCHISH va u bir bosishda bo'lishi
                      kerak. */}
                  <Link href={`/issues/${issue.id}`} className="block truncate">
                    {issue.title}
                  </Link>
                </td>
                <td className="py-1.5 pr-2">
                  <Badge className={cn("whitespace-nowrap", status.className)}>
                    {status.label}
                  </Badge>
                </td>
                <td
                  className={cn(
                    "tabular whitespace-nowrap py-1.5 text-right text-xs",
                    issue.isOverdue && !closed
                      ? "font-semibold text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  {closed || !issue.dueAt ? "—" : formatDateUz(issue.dueAt)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
