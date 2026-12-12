"use client";

import { useState } from "react";
import { Layers, Phone, UserCheck } from "lucide-react";
import { useSession } from "@/entities/session/auth-provider";
import { useDirectionBreakdown } from "@/features/reports/api";
import { useDistricts } from "@/features/territory/api";
import { cn } from "@/shared/lib/cn";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/states";

const ALL_DISTRICTS = "__all__";

export const DirectionBreakdownCard = () => {
  const { user, can, isProvinceWide } = useSession();
  const allowed = can("reports.view") || can("issues.view") || can("signals.view");
  const [selectedDistrictId, setSelectedDistrictId] = useState<string>(ALL_DISTRICTS);

  const districtsQuery = useDistricts(false);
  const queryDistrictId =
    isProvinceWide && selectedDistrictId !== ALL_DISTRICTS ? selectedDistrictId : undefined;

  const { data, isLoading, isFetching } = useDirectionBreakdown(
    queryDistrictId ? { districtId: queryDistrictId } : {},
    allowed,
  );

  if (!allowed) return null;

  const districtLabel = data?.district?.name ?? (!isProvinceWide ? user?.districtName : null);
  const showAssignee = Boolean(data?.district);
  const title = districtLabel
    ? `${districtLabel} — Yo'nalishlar bo'yicha signallar va murojaatlar`
    : "Yo'nalishlar bo'yicha signallar va murojaatlar";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex flex-col gap-3 border-b border-border/70 pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <Layers className="size-4" />
          </span>
          <div>
            <CardTitle className="text-base font-semibold">{title}</CardTitle>
            <p className="text-xs text-muted-foreground">
              {data?.rows?.length ?? 17} ta ishchi guruh yo&apos;nalishi kesimida murojaatlar va guruh signallari holati
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {isFetching && !isLoading ? <Spinner className="size-4 text-muted-foreground" /> : null}
          {isProvinceWide ? (
            <Select value={selectedDistrictId} onValueChange={setSelectedDistrictId}>
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Barcha tumanlar" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_DISTRICTS}>Barcha tumanlar</SelectItem>
                {(districtsQuery.data ?? []).map((d) => (
                  <SelectItem key={d.id} value={d.id}>
                    {d.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Spinner className="size-6 text-muted-foreground" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/40 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  <th rowSpan={2} className="w-10 border-r border-border/60 px-3 py-2.5 text-center">
                    №
                  </th>
                  <th rowSpan={2} className="min-w-[210px] border-r border-border/60 px-3 py-2.5 text-left">
                    Yo'nalish / Tashkilot
                  </th>
                  {showAssignee ? (
                    <th rowSpan={2} className="min-w-[180px] border-r border-border/60 px-3 py-2.5 text-left">
                      Ijrochi (Kuzatuvchi)
                    </th>
                  ) : null}
                  <th colSpan={6} className="border-b border-r border-border/60 bg-slate-500/5 px-3 py-1.5 text-center">
                    Murojaatlar
                  </th>
                  <th colSpan={5} className="border-b border-border/60 bg-sky-500/5 px-3 py-1.5 text-center">
                    Signallar
                  </th>
                </tr>
                <tr className="border-b border-border bg-muted/30 text-[11px] font-medium text-muted-foreground">
                  <th className="px-2.5 py-2 text-right">Jami</th>
                  <th className="px-2.5 py-2 text-right">Ochiq</th>
                  <th className="px-2.5 py-2 text-right">Hal qilindi</th>
                  <th className="px-2.5 py-2 text-right">Muddati o'tgan</th>
                  <th className="px-2.5 py-2 text-right">Rad etildi</th>
                  <th className="border-r border-border/60 px-2.5 py-2 text-right">Ijro %</th>
                  <th className="px-2.5 py-2 text-right">Yangi</th>
                  <th className="px-2.5 py-2 text-right">Yuqori</th>
                  <th className="px-2.5 py-2 text-right">Aylangan</th>
                  <th className="px-2.5 py-2 text-right">Tasdiqlashda</th>
                  <th className="px-2.5 py-2 text-right">Muammo emas</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {(data?.rows ?? []).map((row, idx) => {
                  const rateColor =
                    row.issues.total - row.issues.rejected === 0
                      ? "text-muted-foreground"
                      : row.issues.resolveRate >= 75
                        ? "text-emerald-600 dark:text-emerald-400"
                        : row.issues.resolveRate >= 45
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-red-600 dark:text-red-400";
                  return (
                    <tr key={row.categoryId} className="transition-colors hover:bg-muted/30">
                      <td className="border-r border-border/40 px-3 py-2.5 text-center text-xs tabular-nums text-muted-foreground">
                        {idx + 1}
                      </td>
                      <td className="border-r border-border/40 px-3 py-2.5">
                        <div className="font-medium text-foreground">{row.name}</div>
                        {row.orgName ? (
                          <div className="text-xs text-muted-foreground">{row.orgName}</div>
                        ) : null}
                      </td>
                      {showAssignee ? (
                        <td className="border-r border-border/40 px-3 py-2.5">
                          {row.assignee ? (
                            <div>
                              <div className="flex items-center gap-1.5 font-medium text-foreground">
                                <UserCheck className="size-3.5 shrink-0 text-muted-foreground" />
                                <span className="truncate">
                                  {row.assignee.firstName} {row.assignee.lastName}
                                </span>
                              </div>
                              <div className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
                                {row.assignee.phone ? (
                                  <>
                                    <Phone className="size-3 shrink-0" />
                                    <span>{row.assignee.phone}</span>
                                  </>
                                ) : (
                                  <span>@{row.assignee.username}</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">—</span>
                          )}
                        </td>
                      ) : null}
                      <td className="px-2.5 py-2.5 text-right font-medium tabular-nums">
                        {row.issues.total}
                      </td>
                      <td className="px-2.5 py-2.5 text-right tabular-nums">{row.issues.open}</td>
                      <td className="px-2.5 py-2.5 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                        {row.issues.resolved}
                      </td>
                      <td
                        className={cn(
                          "px-2.5 py-2.5 text-right tabular-nums",
                          row.issues.overdue > 0 ? "font-semibold text-red-600 dark:text-red-400" : "text-muted-foreground",
                        )}
                      >
                        {row.issues.overdue}
                      </td>
                      <td className="px-2.5 py-2.5 text-right tabular-nums text-muted-foreground">
                        {row.issues.rejected}
                      </td>
                      <td className={cn("border-r border-border/40 px-2.5 py-2.5 text-right font-semibold tabular-nums", rateColor)}>
                        {row.issues.resolveRate.toFixed(1)}%
                      </td>
                      <td className={cn("px-2.5 py-2.5 text-right tabular-nums", row.signals.newCount > 0 ? "font-semibold text-sky-600 dark:text-sky-400" : "text-muted-foreground")}>
                        {row.signals.newCount}
                      </td>
                      <td className={cn("px-2.5 py-2.5 text-right tabular-nums", row.signals.highSeverity > 0 ? "font-semibold text-red-600 dark:text-red-400" : "text-muted-foreground")}>
                        {row.signals.highSeverity}
                      </td>
                      <td className="px-2.5 py-2.5 text-right tabular-nums">
                        {row.signals.attached}
                      </td>
                      <td className={cn("px-2.5 py-2.5 text-right tabular-nums", row.signals.dismissPending > 0 ? "font-semibold text-amber-600 dark:text-amber-400" : "text-muted-foreground")}>
                        {row.signals.dismissPending}
                      </td>
                      <td className="px-2.5 py-2.5 text-right tabular-nums text-muted-foreground">
                        {row.signals.dismissed}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              {data ? (
                <tfoot>
                  <tr className="border-t-2 border-border bg-muted/50 font-semibold">
                    <td colSpan={showAssignee ? 3 : 2} className="border-r border-border/60 px-3 py-2.5 text-left">
                      JAMI
                    </td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums">{data.totals.issues.total}</td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums">{data.totals.issues.open}</td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                      {data.totals.issues.resolved}
                    </td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums text-red-600 dark:text-red-400">
                      {data.totals.issues.overdue}
                    </td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums text-muted-foreground">
                      {data.totals.issues.rejected}
                    </td>
                    <td className="border-r border-border/60 px-2.5 py-2.5 text-right tabular-nums">
                      {data.totals.issues.resolveRate.toFixed(1)}%
                    </td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums text-sky-600 dark:text-sky-400">
                      {data.totals.signals.newCount}
                    </td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums text-red-600 dark:text-red-400">
                      {data.totals.signals.highSeverity}
                    </td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums">{data.totals.signals.attached}</td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums text-amber-600 dark:text-amber-400">
                      {data.totals.signals.dismissPending}
                    </td>
                    <td className="px-2.5 py-2.5 text-right tabular-nums text-muted-foreground">
                      {data.totals.signals.dismissed}
                    </td>
                  </tr>
                </tfoot>
              ) : null}
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
