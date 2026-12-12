"use client";

import {
  ChevronDown,
  ChevronRight,
  Download,
  FileSpreadsheet,
  Network,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { useSession } from "@/entities/session/auth-provider";
import {
  useCoverageMahallas,
  useCoverageReport,
  useCoverageUnassigned,
  useExportCoverage,
} from "@/features/coverage/api";
import { useDeleteGroup } from "@/features/groups/api";
import { ApiError } from "@/shared/api/client";
import type {
  CoverageChatDetail,
  CoverageRow,
  MahallaCoverageRow,
} from "@/shared/api/types";
import { COVERAGE_GUARD_LABELS } from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import {
  EmptyState,
  ErrorState,
  Spinner,
  TableSkeleton,
} from "@/shared/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { PageHeader } from "@/widgets/page-header/page-header";
import { StatTile } from "@/widgets/stat-tile/stat-tile";

type CoverageFilter =
  | "all"
  | "not-admin"
  | "no-delete"
  | "not-attached"
  | "covered";

interface DeleteTarget {
  chatId: string;
  title: string;
  mahallaName?: string;
}

function matchesFilter(row: MahallaCoverageRow, filter: CoverageFilter): boolean {
  if (filter === "all") return true;
  if (filter === "not-attached") return !row.connected;
  if (filter === "covered") return row.connected;
  if (filter === "not-admin") {
    return (
      row.guard === "not-admin" ||
      (row.chatDetails ?? []).some(
        (c) => !c.isChannel && c.status === "member",
      )
    );
  }
  if (filter === "no-delete") {
    return (
      row.guard === "no-delete" ||
      (row.chatDetails ?? []).some(
        (c) =>
          !c.isChannel && c.status === "administrator" && !c.canDeleteMessages,
      )
    );
  }
  return true;
}

function districtMatchesFilter(row: CoverageRow, filter: CoverageFilter): boolean {
  if (filter === "all") return true;
  if (filter === "not-admin") return row.notAdmin > 0;
  if (filter === "no-delete") return row.adminNoDelete > 0;
  if (filter === "not-attached") return row.notAttached > 0;
  if (filter === "covered") return row.covered > 0;
  return true;
}

function renderChatBadges(chat: {
  isChannel?: boolean;
  type?: string;
  status: string;
  canDeleteMessages: boolean;
  canPinMessages?: boolean;
}) {
  const isChan = chat.isChannel ?? chat.type === "channel";
  if (isChan) {
    return (
      <Badge className="bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300">
        Kanal
      </Badge>
    );
  }
  if (chat.status === "administrator") {
    return (
      <>
        <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          Admin
        </Badge>
        {!chat.canDeleteMessages ? (
          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            O&apos;chirish yo&apos;q
          </Badge>
        ) : null}
        {chat.canPinMessages ? (
          <Badge className="bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
            Pin huquqi
          </Badge>
        ) : null}
      </>
    );
  }
  if (chat.status === "member") {
    return (
      <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
        Admin emas
      </Badge>
    );
  }
  return (
    <Badge className="bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200">
      {chat.status}
    </Badge>
  );
}

export default function CoveragePage() {
  const { user, can } = useSession();
  const coverage = useCoverageReport();
  const exportReport = useExportCoverage();
  const deleteGroup = useDeleteGroup();

  const [filter, setFilter] = useState<CoverageFilter>("all");
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [showUnassigned, setShowUnassigned] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget | null>(null);

  const canManageGroups = can("groups.view");
  const canDeleteGroup =
    user?.role === "owner" ||
    user?.role === "admin" ||
    user?.username === "x_user";

  const isProblemFilter =
    filter === "not-admin" ||
    filter === "no-delete" ||
    filter === "not-attached";

  const mahallas = useCoverageMahallas(open.size > 0 || filter !== "all");
  const unassigned = useCoverageUnassigned(
    (showUnassigned || (coverage.data?.unassignedGroups ?? 0) > 0) &&
      user?.scopeKind !== "district",
  );

  const byDistrict = useMemo(() => {
    const index = new Map<string, MahallaCoverageRow[]>();
    for (const group of mahallas.data ?? []) {
      for (const row of group.rows) {
        if (!matchesFilter(row, filter)) continue;
        const bucket = index.get(row.districtId);
        if (bucket) bucket.push(row);
        else index.set(row.districtId, [row]);
      }
    }
    return index;
  }, [mahallas.data, filter]);

  const toggle = (districtId: string) => {
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(districtId)) next.delete(districtId);
      else next.add(districtId);
      return next;
    });
  };

  const applyFilter = (next: CoverageFilter) => {
    setFilter((prev) => {
      const chosen = prev === next ? "all" : next;
      return chosen;
    });
  };

  const data = coverage.data;
  const rows = (data?.districts ?? []).filter((row) => row.mahallaTotal > 0);
  const filteredDistricts = rows.filter((r) => districtMatchesFilter(r, filter));
  const sorted = [...filteredDistricts].sort(
    (a, b) => (a.coverageRate ?? 101) - (b.coverageRate ?? 101),
  );

  const filterChips: {
    key: CoverageFilter;
    label: string;
    count?: number;
  }[] = [
    { key: "all", label: "Barchasi", count: data?.totals.mahallaTotal },
    { key: "not-admin", label: "Admin emas", count: data?.totals.notAdmin },
    {
      key: "no-delete",
      label: "O'chirish huquqi yo'q",
      count: data?.totals.adminNoDelete,
    },
    { key: "not-attached", label: "Botsiz MFY", count: data?.totals.notAttached },
    { key: "covered", label: "Qamrab olingan", count: data?.totals.covered },
  ];

  const confirmDelete = () => {
    if (!deleteTarget) return;
    deleteGroup.mutate(deleteTarget.chatId, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  return (
    <>
      <PageHeader
        title="Qamrov"
        actions={
          <div className="flex gap-2">
            <Button
              variant="outline"
              disabled={exportReport.isPending || !data}
              onClick={() => exportReport.mutate("coverage")}
            >
              {exportReport.isPending ? (
                <Spinner className="mr-1.5 size-4" />
              ) : (
                <Download className="mr-1.5 size-4" />
              )}
              Qamrov (Excel)
            </Button>

            {canManageGroups ? (
              <Button
                variant="outline"
                disabled={exportReport.isPending || !data?.unassignedGroups}
                onClick={() => exportReport.mutate("unassigned-groups")}
              >
                <FileSpreadsheet className="mr-1.5 size-4" />
                Biriktirilmaganlar
              </Button>
            ) : null}
          </div>
        }
      />

      {coverage.isError ? (
        <ErrorState
          message={
            coverage.error instanceof ApiError
              ? coverage.error.message
              : undefined
          }
          onRetry={() => void coverage.refetch()}
        />
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <button
              type="button"
              onClick={() => applyFilter("covered")}
              className={cn(
                "text-left rounded-xl transition",
                filter === "covered" && "ring-2 ring-primary",
              )}
            >
              <StatTile
                label="Qamrov"
                value={
                  data?.totals.coverageRate != null
                    ? `${data.totals.coverageRate}%`
                    : "—"
                }
                icon={Network}
                featured
                hint={
                  data
                    ? `${data.totals.covered} / ${data.totals.mahallaTotal} MFY`
                    : undefined
                }
              />
            </button>

            <button
              type="button"
              onClick={() => applyFilter("not-attached")}
              className={cn(
                "text-left rounded-xl transition",
                filter === "not-attached" && "ring-2 ring-red-500",
              )}
            >
              <StatTile
                label="Botsiz MFY"
                value={data?.totals.notAttached ?? "—"}
                tone={data?.totals.notAttached ? "danger" : "success"}
                hint={
                  data?.totals.notAttached
                    ? "Kuzatuvsiz — signal ham kelmaydi"
                    : "Hammasiga kirgan"
                }
              />
            </button>

            <StatTile
              label="Faqat kanal"
              value={data?.totals.channelOnly ?? "—"}
              hint="Kuzatuvda, qalqon tegishli emas"
            />

            <button
              type="button"
              onClick={() => applyFilter("not-admin")}
              className={cn(
                "text-left rounded-xl transition",
                filter === "not-admin" && "ring-2 ring-amber-500",
              )}
            >
              <StatTile
                label="Admin emas"
                value={data?.totals.notAdmin ?? "—"}
                tone={data?.totals.notAdmin ? "warning" : "default"}
                hint="O'qiydi, lekin o'chira olmaydi"
              />
            </button>

            <button
              type="button"
              onClick={() => applyFilter("no-delete")}
              className={cn(
                "text-left rounded-xl transition",
                filter === "no-delete" && "ring-2 ring-amber-500",
              )}
            >
              <StatTile
                label="O'chirish huquqi yo'q"
                value={data?.totals.adminNoDelete ?? "—"}
                tone={data?.totals.adminNoDelete ? "warning" : "default"}
                hint={
                data?.totals.canPinCount !== undefined
                  ? `Admin (o'chirish yo'q) · Pin huquqi: ${data.totals.canPinCount} ta`
                  : "Admin, lekin qalqon ishlamaydi"
              }
              />
            </button>

            <button
              type="button"
              onClick={() => setShowUnassigned((v) => !v)}
              className={cn(
                "text-left rounded-xl transition",
                showUnassigned && "ring-2 ring-amber-500",
              )}
            >
              <StatTile
                label="Biriktirilmagan chat"
                value={data?.unassignedGroups ?? "—"}
                tone={data?.unassignedGroups ? "warning" : "default"}
                hint="Qaysi MFY ga tegishli — noma'lum"
              />
            </button>
          </div>

          <div className="mb-4 flex flex-wrap items-center gap-2">
            {filterChips.map((chip) => {
              const active = filter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => setFilter(chip.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-muted",
                  )}
                >
                  <span>{chip.label}</span>
                  {chip.count !== undefined ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[11px] tabular-nums",
                        active
                          ? "bg-primary-foreground/20 text-primary-foreground"
                          : "bg-muted text-muted-foreground",
                      )}
                    >
                      {chip.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm">Tumanlar bo&apos;yicha</CardTitle>
              <p className="text-xs text-muted-foreground">
                <strong>Botsiz</strong> — raisga murojaat qilib botni
                qo&apos;shish kerak. <strong>Admin emas</strong> — guruh
                egasidan admin huquqi so&apos;rash.{" "}
                <strong>O&apos;chirish huquqi yo&apos;q</strong> — admin, lekin
                &laquo;Xabarlarni o&apos;chirish&raquo; belgisi yoqilmagan.{" "}
                <strong>Faqat kanal</strong> — kuzatuv ishlaydi, qalqon esa
                kanalga tegishli emas.
              </p>
            </CardHeader>

            <CardContent className="p-0">
              {coverage.isLoading ? (
                <TableSkeleton rows={8} cols={8} />
              ) : sorted.length === 0 ? (
                <EmptyState
                  icon={Network}
                  title={
                    filter === "all"
                      ? "MFY kiritilmagan"
                      : "Tanlangan filtr bo'yicha muammo topilmadi"
                  }
                  hint={
                    filter === "all"
                      ? "Avval Hudud bo'limida tuman va MFY larni kiriting."
                      : "Boshqa filtrni tanlang yoki Barchasi tugmasini bosing."
                  }
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tuman</TableHead>
                      <TableHead className="text-right">MFY</TableHead>
                      <TableHead className="text-right">Bot bor</TableHead>
                      <TableHead className="text-right">Botsiz</TableHead>
                      <TableHead className="text-right">Faqat kanal</TableHead>
                      <TableHead className="text-right">Admin emas</TableHead>
                      <TableHead className="text-right">
                        O&apos;chirish yo&apos;q
                      </TableHead>
                      <TableHead className="text-right">Qamrov</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {sorted.map((row) => {
                      const isExpanded =
                        isProblemFilter || open.has(row.districtId);
                      return (
                        <CoverageTableRow
                          key={row.districtId}
                          row={row}
                          open={isExpanded}
                          onToggle={() => toggle(row.districtId)}
                          mahallas={byDistrict.get(row.districtId)}
                          loading={mahallas.isLoading}
                          canDeleteGroup={canDeleteGroup}
                          onDeleteChat={(chat, mahallaName) =>
                            setDeleteTarget({
                              chatId: chat.chatId,
                              title: chat.title,
                              mahallaName,
                            })
                          }
                        />
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>

          {user?.scopeKind !== "district" &&
          (showUnassigned || (unassigned.data?.length ?? 0) > 0) ? (
            <Card className="mt-4">
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-sm">
                    Biriktirilmagan chatlar ({unassigned.data?.length ?? data?.unassignedGroups ?? 0})
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    MFY ga biriktirilmagan guruh va kanallar. Noto&apos;g&apos;ri
                    guruhlarni shu yerning o&apos;zidan o&apos;chirish mumkin.
                  </p>
                </div>
                {canManageGroups ? (
                  <Button variant="outline" size="sm" asChild>
                    <Link href="/groups?unassigned=true">
                      Guruhlarda ochish
                    </Link>
                  </Button>
                ) : null}
              </CardHeader>
              <CardContent className="p-0">
                {unassigned.isLoading ? (
                  <TableSkeleton rows={4} cols={5} />
                ) : (unassigned.data?.length ?? 0) === 0 ? (
                  <div className="p-4 text-sm text-muted-foreground">
                    Biriktirilmagan chat yo&apos;q.
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Chat nomi</TableHead>
                        <TableHead>Holat</TableHead>
                        <TableHead className="text-right">A&apos;zolar</TableHead>
                        {canDeleteGroup ? (
                          <TableHead className="w-28 text-right">Amal</TableHead>
                        ) : null}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {unassigned.data!.map((g) => (
                        <TableRow key={g.chatId}>
                          <TableCell>
                            <div className="text-sm font-medium">{g.title}</div>
                            <div className="font-mono text-xs text-muted-foreground">
                              {g.chatId}
                              {g.username ? ` · @${g.username}` : ""}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1.5">
                              {renderChatBadges(g)}
                            </div>
                          </TableCell>
                          <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                            {g.memberCount ?? "—"}
                          </TableCell>
                          {canDeleteGroup ? (
                            <TableCell className="text-right">
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 gap-1 text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                                onClick={() =>
                                  setDeleteTarget({
                                    chatId: g.chatId,
                                    title: g.title,
                                  })
                                }
                              >
                                <Trash2 className="size-3.5" />
                                O&apos;chirish
                              </Button>
                            </TableCell>
                          ) : null}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          ) : null}
        </>
      )}

      <Dialog
        open={deleteTarget !== null}
        onOpenChange={(next) => {
          if (!next && !deleteGroup.isPending) setDeleteTarget(null);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Guruhni o&apos;chirish va chiqish</DialogTitle>
            <DialogDescription>
              Bot bu Telegram guruhidan chiqib ketadi va guruh tizimdan
              o&apos;chiriladi. Avval yaratilgan murojaatlar saqlanib qoladi.
            </DialogDescription>
          </DialogHeader>

          {deleteTarget ? (
            <div className="space-y-1 rounded-lg border bg-muted/40 p-3 text-sm">
              <div className="font-medium">{deleteTarget.title}</div>
              <div className="font-mono text-xs text-muted-foreground">
                Chat ID: {deleteTarget.chatId}
              </div>
              {deleteTarget.mahallaName ? (
                <div className="text-xs text-muted-foreground">
                  MFY: {deleteTarget.mahallaName}
                </div>
              ) : null}
            </div>
          ) : null}

          <DialogFooter>
            <Button
              variant="outline"
              disabled={deleteGroup.isPending}
              onClick={() => setDeleteTarget(null)}
            >
              Bekor qilish
            </Button>
            <Button
              variant="destructive"
              disabled={deleteGroup.isPending}
              onClick={confirmDelete}
            >
              {deleteGroup.isPending ? (
                <Spinner className="mr-1.5 size-4" />
              ) : (
                <Trash2 className="mr-1.5 size-4" />
              )}
              O&apos;chirish va chiqish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

const CoverageTableRow = ({
  row,
  open,
  onToggle,
  mahallas,
  loading,
  canDeleteGroup,
  onDeleteChat,
}: {
  row: CoverageRow;
  open: boolean;
  onToggle: () => void;
  mahallas: MahallaCoverageRow[] | undefined;
  loading: boolean;
  canDeleteGroup: boolean;
  onDeleteChat: (chat: CoverageChatDetail, mahallaName: string) => void;
}) => (
  <>
    <TableRow className="cursor-pointer hover:bg-muted/50" onClick={onToggle}>
      <TableCell className="font-medium">
        <span className="inline-flex items-center gap-1.5">
          {open ? (
            <ChevronDown className="size-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="size-4 text-muted-foreground" />
          )}
          {row.districtName}
        </span>
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {row.mahallaTotal}
      </TableCell>
      <TableCell className="text-right tabular-nums text-emerald-700 dark:text-emerald-400">
        {row.covered}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {row.notAttached > 0 ? (
          <span className="font-medium text-red-600 dark:text-red-400">
            {row.notAttached}
          </span>
        ) : (
          <span className="text-muted-foreground">0</span>
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums text-muted-foreground">
        {row.channelOnly}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {row.notAdmin > 0 ? (
          <span className="font-medium text-amber-600 dark:text-amber-400">
            {row.notAdmin}
          </span>
        ) : (
          <span className="text-muted-foreground">0</span>
        )}
      </TableCell>
      <TableCell className="text-right tabular-nums">
        {row.adminNoDelete > 0 ? (
          <span className="font-medium text-amber-600 dark:text-amber-400">
            {row.adminNoDelete}
          </span>
        ) : (
          <span className="text-muted-foreground">0</span>
        )}
      </TableCell>
      <TableCell className="text-right">
        {row.coverageRate == null ? (
          <span className="text-sm text-muted-foreground">—</span>
        ) : (
          <Badge className={rateClass(row.coverageRate)}>
            {row.coverageRate}%
          </Badge>
        )}
      </TableCell>
    </TableRow>

    {open ? (
      <TableRow className="bg-muted/30 hover:bg-muted/30">
        <TableCell colSpan={8} className="p-0">
          <MahallaList
            rows={mahallas}
            loading={loading}
            canDeleteGroup={canDeleteGroup}
            onDeleteChat={onDeleteChat}
          />
        </TableCell>
      </TableRow>
    ) : null}
  </>
);

const MahallaList = ({
  rows,
  loading,
  canDeleteGroup,
  onDeleteChat,
}: {
  rows: MahallaCoverageRow[] | undefined;
  loading: boolean;
  canDeleteGroup: boolean;
  onDeleteChat: (chat: CoverageChatDetail, mahallaName: string) => void;
}) => {
  if (!rows) {
    return (
      <div className="flex items-center gap-2 px-4 py-3 text-sm text-muted-foreground">
        {loading ? (
          <>
            <Spinner className="size-4" />
            Yuklanmoqda…
          </>
        ) : (
          "MFY topilmadi"
        )}
      </div>
    );
  }

  if (rows.length === 0) {
    return (
      <div className="px-4 py-3 text-sm text-muted-foreground">
        Tanlangan filtr bo&apos;yicha MFY topilmadi.
      </div>
    );
  }

  const sorted = [...rows].sort((a, b) => {
    if (a.connected !== b.connected) return a.connected ? 1 : -1;
    return a.mahallaName.localeCompare(b.mahallaName, "uz");
  });

  return (
    <div className="px-4 py-3">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>MFY</TableHead>
            <TableHead>Holat</TableHead>
            <TableHead>Chatlar va huquqlar</TableHead>
            <TableHead>Qalqon</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {sorted.map((row) => {
            const details = row.chatDetails ?? [];
            return (
              <TableRow key={`${row.districtId}-${row.mahallaName}`}>
                <TableCell className="text-sm font-medium">
                  {row.mahallaName}
                </TableCell>

                <TableCell>
                  {row.connected ? (
                    <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                      Ulangan
                    </Badge>
                  ) : (
                    <Badge className="bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200">
                      Ulanmagan
                    </Badge>
                  )}
                </TableCell>

                <TableCell className="text-sm">
                  {details.length > 0 ? (
                    <div className="space-y-1.5">
                      {details.map((chat) => (
                        <div
                          key={chat.chatId}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border/60 bg-background/80 px-2.5 py-1.5"
                        >
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium text-foreground">
                              {chat.title}
                            </span>
                            {renderChatBadges(chat)}
                          </div>
                          {canDeleteGroup ? (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 gap-1 px-2 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteChat(chat, row.mahallaName);
                              }}
                            >
                              <Trash2 className="size-3.5" />
                              O&apos;chirish
                            </Button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  ) : row.chats.length > 0 ? (
                    <span className="text-muted-foreground">
                      {row.chats.join(", ")}
                    </span>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </TableCell>

                <TableCell className="text-sm">
                  {row.guard === null ? (
                    <span className="text-muted-foreground">—</span>
                  ) : row.guard === "ok" ? (
                    <span className="text-muted-foreground">
                      {COVERAGE_GUARD_LABELS.ok}
                    </span>
                  ) : (
                    <span className="font-medium text-amber-600 dark:text-amber-500">
                      {COVERAGE_GUARD_LABELS[row.guard]}
                    </span>
                  )}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
};

const rateClass = (rate: number): string => {
  if (rate >= 100) {
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200";
  }
  if (rate < 50) {
    return "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200";
  }
  return "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200";
};
