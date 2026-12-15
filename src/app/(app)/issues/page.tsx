"use client";

import { MapPin, ChevronRight, UserRound } from "lucide-react";
import { Mass } from "@/features/signals/mass";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowUpRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  Film,
  Gauge,
  Inbox,
  MapPinOff,
  MessageSquare,
  MessageSquareWarning,
  Paperclip,
} from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import { useActiveCategories, useIssueStats, useIssues, type IssueFilters } from "@/features/issues/api";
import { useDistricts, useMahallas } from "@/features/territory/api";
import { ApiError } from "@/shared/api/client";
import type { IssuePriority, IssueSourceFilter, IssueStatus } from "@/shared/api/types";
import {
  ISSUE_PRIORITY,
  ISSUE_SOURCE_FILTERS,
  ISSUE_STATUS,
  getIssueChannelDef,
} from "@/shared/config/labels";
import { formatDateTimeUz, formatDateUz, formatRelativeUz } from "@/shared/lib/date";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { EmptyState, ErrorState, TableSkeleton } from "@/shared/ui/states";
import { SvodDownloadButton } from "@/features/reports/svod-download";
import { QueueFilters, ServiceIcon } from "@/shared/ui/queue";
import { QueueStatCard, formatStatNumber } from "@/shared/ui/queue-stats";
import { PageHeader } from "@/widgets/page-header/page-header";
import { cn } from "@/shared/lib/cn";

const ALL = "__all__";

function IssuesPageInner() {
  const { user, can, isProvinceWide } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const [filters, setFilters] = useState<IssueFilters>(() => {
    const rawStatus = searchParams.get("status");
    const parsedStatus =
      rawStatus === "all" ? undefined : ((rawStatus as IssueStatus | "active" | null) ?? "active");
    const rawPage = Number(searchParams.get("page") ?? "1");
    return {
      status: parsedStatus,
      overdue: searchParams.get("overdue") === "true" ? true : undefined,
      suspicious: searchParams.get("suspicious") === "true" ? true : undefined,
      duplicates: searchParams.get("duplicates") === "true" ? true : undefined,
      source: (searchParams.get("source") as IssueSourceFilter | null) ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      districtId: searchParams.get("districtId") ?? undefined,
      mahallaId: searchParams.get("mahallaId") ?? undefined,
      rejectPending: searchParams.get("rejectPending") === "true" ? true : undefined,
      assigneeId: searchParams.get("assigneeId") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      page: Number.isFinite(rawPage) && rawPage > 1 ? Math.floor(rawPage) : 1,
      limit: 50,
    };
  });

  useEffect(() => {
    const sp = new URLSearchParams();
    if (filters.status === undefined) sp.set("status", "all");
    else if (filters.status !== "active") sp.set("status", filters.status);
    if (filters.overdue) sp.set("overdue", "true");
    if (filters.suspicious) sp.set("suspicious", "true");
    if (filters.duplicates) sp.set("duplicates", "true");
    if (filters.source) sp.set("source", filters.source);
    if (filters.categoryId) sp.set("categoryId", filters.categoryId);
    if (filters.districtId) sp.set("districtId", filters.districtId);
    if (filters.mahallaId) sp.set("mahallaId", filters.mahallaId);
    if (filters.rejectPending) sp.set("rejectPending", "true");
    if (filters.assigneeId) sp.set("assigneeId", filters.assigneeId);
    if (filters.search?.trim()) sp.set("search", filters.search.trim());
    if ((filters.page ?? 1) > 1) sp.set("page", String(filters.page));
    const nextQs = sp.toString();
    const currentQs = searchParams.toString();
    if (nextQs !== currentQs) {
      router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, { scroll: false });
    }
  }, [filters, pathname, router, searchParams]);

  const issues = useIssues(filters);
  const stats = useIssueStats(filters);
  const categories = useActiveCategories();
  const districts = useDistricts();
  const mahallas = useMahallas({ districtId: filters.districtId });

  const patch = (next: Partial<IssueFilters>) => setFilters((prev) => ({ ...prev, ...next, page: 1 }));

  return (
    <>
      <PageHeader title="Murojaatlar" actions={<SvodDownloadButton />} />

      {(() => {
        const s = stats.data;
        const totalCount = s?.total ?? null;
        const openCount = s?.open ?? 0;
        const resolvedCount = s?.resolved ?? 0;
        const rejectedCount = s?.rejected ?? 0;
        const overdueCount = s?.overdue ?? 0;
        const resolveRate = s?.resolveRate ?? null;
        const effectiveTotal = totalCount !== null ? Math.max(0, totalCount - rejectedCount) : null;
        const unmappedCount = s?.unmapped ?? s?.unassignedMahalla ?? null;
        const rejectPendingCount = s?.rejectPending ?? null;
        const rateTone =
          resolveRate === null
            ? ("neutral" as const)
            : resolveRate >= 80
              ? ("success" as const)
              : resolveRate >= 50
                ? ("warning" as const)
                : ("danger" as const);
        const barColor =
          resolveRate === null
            ? "bg-muted-foreground/30"
            : resolveRate >= 80
              ? "bg-emerald-500"
              : resolveRate >= 50
                ? "bg-amber-500"
                : "bg-red-500";
        const isViewer = user?.role === "viewer";

        return (
          <div
            className={cn(
              "mb-4 grid gap-2 sm:gap-3",
              isViewer
                ? "grid-cols-2 lg:grid-cols-4"
                : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5",
            )}
          >
            <QueueStatCard
              label="Jami murojaatlar"
              value={formatStatNumber(totalCount)}
              icon={Inbox}
              tone="sky"
              className={!isViewer ? "col-span-2 lg:col-span-1" : undefined}
              footer={
                <div className="space-y-1.5">
                  <div className="flex h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    {totalCount && totalCount > 0 ? (
                      <>
                        {resolvedCount > 0 ? (
                          <div
                            className="h-full bg-emerald-500 transition-[width] duration-300 ease-out"
                            style={{ width: `${(resolvedCount / totalCount) * 100}%` }}
                          />
                        ) : null}
                        {openCount > 0 ? (
                          <div
                            className="h-full bg-rose-500 transition-[width] duration-300 ease-out"
                            style={{ width: `${(openCount / totalCount) * 100}%` }}
                          />
                        ) : null}
                        {rejectedCount > 0 ? (
                          <div
                            className="h-full bg-slate-400 transition-[width] duration-300 ease-out dark:bg-slate-500"
                            style={{ width: `${(rejectedCount / totalCount) * 100}%` }}
                          />
                        ) : null}
                      </>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[10.5px] leading-tight tabular-nums text-muted-foreground">
                    {totalCount !== null ? (
                      <>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <span className="size-1.5 rounded-full bg-rose-500" />
                          <span className="font-medium text-foreground/85">{formatStatNumber(openCount)}</span>
                          <span>ochiq</span>
                        </span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <span className="size-1.5 rounded-full bg-emerald-500" />
                          <span className="font-medium text-foreground/85">
                            {formatStatNumber(resolvedCount)}
                          </span>
                          <span>hal</span>
                        </span>
                        <span className="inline-flex items-center gap-1 whitespace-nowrap">
                          <span className="size-1.5 rounded-full bg-slate-400 dark:bg-slate-500" />
                          <span className="font-medium text-foreground/85">
                            {formatStatNumber(rejectedCount)}
                          </span>
                          <span>rad</span>
                        </span>
                      </>
                    ) : (
                      <span>—</span>
                    )}
                  </div>
                </div>
              }
            />

            <QueueStatCard
              label="Muddati o'tgan"
              value={s ? formatStatNumber(overdueCount) : "—"}
              icon={overdueCount > 0 ? AlertTriangle : s ? CheckCircle2 : Clock}
              tone={overdueCount > 0 ? "danger" : s ? "success" : "neutral"}
              accentValue={overdueCount > 0}
              elevateTone={overdueCount > 0}
              footer={
                <div className="flex items-center gap-1.5 text-[11px] leading-tight text-muted-foreground">
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      s ? (overdueCount > 0 ? "bg-red-500" : "bg-emerald-500") : "bg-muted-foreground/40",
                    )}
                  />
                  <span className="truncate">
                    {s ? (overdueCount > 0 ? "Muddatdan oshgan" : "Hammasi o'z vaqtida") : "—"}
                  </span>
                </div>
              }
            />

            <QueueStatCard
              label="Ijro ko'rsatkichi"
              value={resolveRate !== null ? `${resolveRate}%` : "—"}
              icon={Gauge}
              tone={rateTone}
              accentValue={resolveRate !== null}
              footer={
                <div className="space-y-1.5">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full transition-[width] duration-300 ease-out", barColor)}
                      style={{
                        width: `${Math.min(100, Math.max(0, resolveRate ?? 0))}%`,
                      }}
                    />
                  </div>
                  <p className="text-[11px] leading-tight tabular-nums text-muted-foreground">
                    {effectiveTotal !== null
                      ? `${formatStatNumber(resolvedCount)} / ${formatStatNumber(effectiveTotal)}`
                      : "—"}
                  </p>
                </div>
              }
            />

            <QueueStatCard
              label="Hududi belgilanmagan"
              value={formatStatNumber(unmappedCount)}
              icon={MapPinOff}
              tone={(unmappedCount ?? 0) > 0 ? "warning" : "neutral"}
              accentValue={(unmappedCount ?? 0) > 0}
              elevateTone={(unmappedCount ?? 0) > 0}
              footer={
                <div className="flex items-center gap-1.5 text-[11px] leading-tight text-muted-foreground">
                  <span
                    className={cn(
                      "size-1.5 shrink-0 rounded-full",
                      (unmappedCount ?? 0) > 0 ? "bg-amber-500" : "bg-muted-foreground/40",
                    )}
                  />
                  <span className="truncate">Hisobotga tushmaydi</span>
                </div>
              }
            />

            {!isViewer ? (
              <QueueStatCard
                label="Tasdiqlash kutilmoqda"
                value={formatStatNumber(rejectPendingCount)}
                icon={ClipboardCheck}
                tone={(rejectPendingCount ?? 0) > 0 ? "warning" : "neutral"}
                accentValue={(rejectPendingCount ?? 0) > 0}
                elevateTone={(rejectPendingCount ?? 0) > 0}
                href="/approvals?tab=issues"
                footer={
                  <div className="flex items-center justify-between gap-1.5 text-[11px] leading-tight text-muted-foreground">
                    <span className="truncate">Rad etish so&apos;rovlari</span>
                    <span
                      aria-hidden
                      className="grid size-5 shrink-0 place-items-center rounded-full bg-secondary text-muted-foreground transition-[background-color,color] duration-150 group-hover:bg-primary group-hover:text-primary-foreground"
                    >
                      <ArrowUpRight className="size-3 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </span>
                  </div>
                }
              />
            ) : null}
          </div>
        );
      })()}

      {user?.role === "viewer" && !isProvinceWide ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border bg-muted/40 p-1">
            <Button
              type="button"
              size="sm"
              variant={filters.assigneeId !== user.id ? "default" : "ghost"}
              onClick={() => patch({ assigneeId: undefined })}
            >
              Barcha tuman
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filters.assigneeId === user.id ? "default" : "ghost"}
              onClick={() => patch({ assigneeId: user.id })}
            >
              Mening murojaatlarim
            </Button>
          </div>
        </div>
      ) : null}

      {/* ── Filtrlar ─────────────────────────────────────────── */}
      {/*
        ⚠️ QIDIRUV — BUTUN QATOR (`col-span-full`). U tanlovlar bilan
        bir xil kenglikda turganda ikkisi TENG og'irlikdagi filtrdek
        ko'rinardi, holbuki qidiruv — erkin matn: unga uzun nom ham,
        chat ID ham yoziladi va tor maydonda ular ko'rinmay qolardi.

        ⚠️ TANLOVLAR SONI USTUNLAR SONIGA TENG: qidiruv o'z qatoriga
        chiqqach, pastdagi qator TEKIS bo'linishi kerak — aks holda
        bitta tanlov yolg'iz qolib, yonida bo'sh joy turardi.
      */}
      {/* ── Holat tablari ────────────────────────────────────── */}
      <div className="mb-3 grid grid-cols-3 items-stretch gap-1.5 border-b border-border pb-3 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
        {(
          [
            {
              value: "active" as const,
              label: "Aktiv",
              count: stats.data?.open ?? 0,
              activeCls: "border-red-500/40 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
              badgeCls: "bg-red-100 text-red-700 dark:bg-red-900/60 dark:text-red-200",
            },
            {
              value: "resolved" as const,
              label: "Hal etilgan",
              count: stats.data?.resolved ?? 0,
              activeCls:
                "border-emerald-500/40 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
              badgeCls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/60 dark:text-emerald-200",
            },
            {
              value: "rejected" as const,
              label: "Rad etilgan",
              count: stats.data?.rejected ?? 0,
              activeCls:
                "border-stone-400/50 bg-stone-100 text-stone-800 dark:bg-zinc-800 dark:text-zinc-200",
              badgeCls: "bg-stone-200 text-stone-700 dark:bg-zinc-700 dark:text-zinc-200",
            },
          ] as const
        ).map((tab) => {
          const isActive =
            tab.value === "active"
              ? !filters.status ||
                filters.status === "active" ||
                filters.status === "new" ||
                filters.status === "in_progress"
              : filters.status === tab.value;
          return (
            <button
              key={tab.value}
              aria-pressed={isActive}
              type="button"
              onClick={() => patch({ status: tab.value })}
              className={`inline-flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg border px-1 py-1.5 text-xs font-medium transition sm:flex-row sm:gap-2 sm:px-3.5 sm:py-2 sm:text-sm ${
                isActive
                  ? tab.activeCls
                  : "border-border bg-card text-muted-foreground hover:bg-secondary hover:text-foreground"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`inline-flex min-w-6 items-center justify-center rounded-full px-1.5 py-0.5 text-xs font-semibold tabular-nums ${tab.badgeCls}`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      <QueueFilters
        placeholder="Raqam yoki matnni izlash"
        value={filters.search}
        search={(search) => patch({ search: search || undefined })}
        count={
          [filters.source, filters.categoryId, filters.districtId, filters.mahallaId].filter(Boolean).length
        }
      >
        <div
          className={
            isProvinceWide
              ? "grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-4"
              : "grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-3"
          }
        >
          <Select
            value={filters.source ?? ALL}
            onValueChange={(value) =>
              patch({
                source: value === ALL ? undefined : (value as IssueSourceFilter),
              })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Manba" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha manbalar</SelectItem>
              {ISSUE_SOURCE_FILTERS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.categoryId ?? ALL}
            onValueChange={(value) => patch({ categoryId: value === ALL ? undefined : value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Yo'nalish" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha yo&apos;nalishlar</SelectItem>
              {categories.data?.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {isProvinceWide ? (
            <Select
              value={filters.districtId ?? ALL}
              onValueChange={(value) =>
                patch({
                  districtId: value === ALL ? undefined : value,
                  mahallaId: undefined,
                })
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Tuman" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Barcha tumanlar</SelectItem>
                {districts.data?.map((district) => (
                  <SelectItem key={district.id} value={district.id}>
                    {district.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : null}

          <Select
            value={filters.mahallaId ?? ALL}
            onValueChange={(value) => patch({ mahallaId: value === ALL ? undefined : value })}
          >
            <SelectTrigger>
              <SelectValue placeholder="MFY" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha MFY</SelectItem>
              {mahallas.data?.map((mahalla) => (
                <SelectItem key={mahalla.id} value={mahalla.id}>
                  {mahalla.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </QueueFilters>

      {filters.rejectPending ? (
        <div className="mb-4 flex items-center gap-2">
          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            Rad etish tasdiqlanishi kutilayotganlar
          </Badge>
          <Button variant="ghost" size="sm" onClick={() => patch({ rejectPending: undefined })}>
            Filtrni olib tashlash
          </Button>
        </div>
      ) : null}
      {filters.overdue ? (
        <div className="mb-4 flex items-center gap-2">
          <Badge className="bg-destructive/10 text-destructive">Faqat muddati o&apos;tganlar</Badge>
          <Button variant="ghost" size="sm" onClick={() => patch({ overdue: undefined })}>
            Filtrni olib tashlash
          </Button>
        </div>
      ) : null}

      {/*
        ⚠️ SHUBHALI RO'YXATI UCHUN IZOH HAM BERILADI: xodim
        "tizim nega bularni ajratdi" degan savolga javob
        topishi kerak — aks holda u yorliqqa ishonmasdi va
        ro'yxatni e'tiborsiz qoldirardi.

        ⚠️ "RAD ETILGAN" EMAS, "TEKSHIRISH KERAK": murojaat
        baribir navbatda turadi va fuqaro javob kutadi.
      */}
      {filters.suspicious ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
            Shubhali — tekshirish kerak
          </Badge>
          <p className="text-xs text-muted-foreground">
            Matni mazmunsiz ko&apos;ringan murojaatlar. Rad etilmagan — faqat ajratilgan.
          </p>
          <Button variant="ghost" size="sm" onClick={() => patch({ suspicious: undefined })}>
            Filtrni olib tashlash
          </Button>
        </div>
      ) : null}

      {filters.duplicates === false ? (
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <Badge className="bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200">
            Takroriylar yashirilgan
          </Badge>
          <p className="text-xs text-muted-foreground">
            Bitta hodisa bo&apos;yicha kelgan murojaatlardan faqat ASOSIYSI ko&apos;rsatilyapti.
          </p>
          <Button variant="ghost" size="sm" onClick={() => patch({ duplicates: undefined })}>
            Hammasini ko&apos;rsatish
          </Button>
        </div>
      ) : null}

      <div className="min-w-0">
        {issues.isLoading ? (
          <TableSkeleton rows={8} cols={6} />
        ) : issues.isError ? (
          <ErrorState
            message={issues.error instanceof ApiError ? issues.error.message : undefined}
            onRetry={() => void issues.refetch()}
          />
        ) : (issues.data?.items.length ?? 0) === 0 ? (
          <EmptyState
            icon={MessageSquareWarning}
            title="Murojaat topilmadi"
            hint={
              filters.search ||
              filters.status ||
              filters.source ||
              filters.categoryId ||
              filters.districtId ||
              filters.mahallaId
                ? "Filtrlarni kengaytirib ko'ring."
                : "Signallar bo'limida AI topgan gaplarni murojaatga aylantiring, yoki xodimlar botdan yuborishini kutib turing."
            }
          />
        ) : (
          <div className="space-y-3">
            {issues.data?.items.map((issue) => {
              const status = ISSUE_STATUS[issue.status];
              const source = getIssueChannelDef(issue.source, issue.channel);
              const priority = ISSUE_PRIORITY[issue.priority];

              return (
                <article
                  key={issue.id}
                  className={cn(
                    "min-w-0 overflow-hidden rounded-2xl border border-l-[3px] bg-card shadow-sm transition hover:shadow-md [overflow-wrap:anywhere]",
                    issue.isOverdue || issue.priority === "urgent"
                      ? "border-l-red-500"
                      : issue.priority === "high"
                        ? "border-l-orange-500"
                        : issue.operatorTask || issue.rejectPending || issue.replyDraft
                          ? "border-l-amber-500"
                          : issue.status === "resolved"
                            ? "border-l-emerald-500"
                            : "border-l-primary/40",
                  )}
                >
                  <Link
                    href={"/issues/" + issue.id}
                    className="group grid items-center gap-3 p-4 focus-visible:ring-2 focus-visible:ring-primary sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(16rem,28%)] lg:gap-5"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <div className="hidden sm:block">
                        <ServiceIcon name={issue.category.name} />
                      </div>
                      <div className="min-w-0 flex-1 space-y-2.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge className={status.className}>{status.label}</Badge>
                          {issue.isOverdue && (
                            <Badge className="bg-red-500/10 text-red-700 dark:text-red-300">
                              Muddati o‘tgan
                            </Badge>
                          )}
                          {(issue.operatorTask || issue.replyDraft) && (
                            <Badge className="bg-amber-500/10 text-amber-800 dark:text-amber-200">
                              {issue.operatorTask === "transfer"
                                ? "O‘tkazish so‘rovi"
                                : issue.operatorTask === "recheck"
                                  ? "Qayta tekshirish"
                                  : "Javob tasdig‘i"}
                            </Badge>
                          )}
                          <code className="text-xs text-muted-foreground">{issue.publicNo}</code>
                          {/* ⚠️ MUHIMLIK FAQAT ODDIYDAN YUQORIDA
                              ko'rsatiladi: "Oddiy" yorlig'i hamma
                              qatorda takrorlanib, shovqin bo'lardi. */}
                          {issue.priority !== "normal" && issue.priority !== "low" ? (
                            <Badge className={priority.className}>{priority.label}</Badge>
                          ) : null}
                          {issue.commentCount > 0 ? (
                            <span className="inline-flex items-center gap-0.5 text-xs text-muted-foreground">
                              <MessageSquare className="size-3" />
                              {issue.commentCount}
                            </span>
                          ) : null}
                          {(issue.attachmentCount ?? 0) > 0
                            ? (() => {
                                const photos = issue.photoCount ?? 0;
                                const videos = issue.videoCount ?? 0;
                                const others = Math.max(0, (issue.attachmentCount ?? 0) - photos - videos);
                                return (
                                  <>
                                    {photos > 0 ? (
                                      <span
                                        className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                                        title={`${photos} ta surat`}
                                      >
                                        <Camera className="size-3" />
                                        {photos}
                                      </span>
                                    ) : null}
                                    {videos > 0 ? (
                                      <span
                                        className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                                        title={`${videos} ta video`}
                                      >
                                        <Film className="size-3" />
                                        {videos}
                                      </span>
                                    ) : null}
                                    {others > 0 ? (
                                      <span
                                        className="inline-flex items-center gap-0.5 rounded bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground"
                                        title={`${others} ta fayl`}
                                      >
                                        <Paperclip className="size-3" />
                                        {others}
                                      </span>
                                    ) : null}
                                  </>
                                );
                              })()
                            : null}

                          {/*
                            ⚠️ SHUBHA SABABI YORLIQDA KO'RSATILADI
                            (`title`): "Shubhali" degan yakka so'z
                            xodimga nima qilishni aytmasdi — u
                            murojaatni ochib, o'zi taxmin qilishi
                            kerak bo'lardi.
                          */}
                          {issue.rejectPending ? (
                            <Badge
                              className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                              title={
                                issue.rejectRequestReason ?? "Rad etish so'rovi tasdiqlanishi kutilmoqda"
                              }
                            >
                              <Clock className="mr-0.5 size-3" />
                              Tasdiqlash kutilmoqda
                            </Badge>
                          ) : null}
                          {issue.isSuspicious ? (
                            <Badge
                              className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200"
                              title={issue.suspicionReason ?? undefined}
                            >
                              <AlertTriangle className="mr-0.5 size-3" />
                              Shubhali
                            </Badge>
                          ) : null}

                          {/*
                            ⚠️ TAKRORIYLAR SONI ASOSIY MUROJAATDA
                            KO'RSATILADI: "+19" degan belgi xodimga
                            bu BITTA hodisa ekanini aytadi va u
                            javobni bir marta yozib, hammasiga
                            yetkazadi.
                          */}
                          {issue.duplicateCount > 0 ? (
                            <Badge
                              className="bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-200"
                              title="Shu hodisa bo'yicha kelgan boshqa murojaatlar"
                            >
                              <Copy className="mr-0.5 size-3" />+{issue.duplicateCount}
                            </Badge>
                          ) : null}

                          {/*
                            ⚠️ TAKRORIYNING O'ZI HAM BELGILANADI:
                            aks holda xodim unga ALOHIDA javob
                            yozib, asosiy murojaat yopilganda
                            fuqaro IKKI javob olardi.
                          */}
                          {issue.isDuplicate ? (
                            <Badge
                              className="bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300"
                              title="Boshqa murojaatga ulangan — u bilan birga yopiladi"
                            >
                              Takroriy
                            </Badge>
                          ) : null}
                        </div>

                        <p className="text-base font-semibold leading-snug group-hover:text-primary">
                          {issue.title}
                        </p>

                        <p className="text-xs text-muted-foreground">
                          <span className="font-medium text-primary">{issue.category.name}</span> ·{" "}
                          {(() => {
                            const displayDate =
                              issue.source === "signal"
                                ? ((typeof issue.sourceMeta?.sentAt === "string"
                                    ? issue.sourceMeta.sentAt
                                    : issue.occurredAt) ?? issue.createdAt)
                                : issue.createdAt;
                            const tip =
                              issue.source === "signal"
                                ? `Guruhda yozilgan: ${formatDateTimeUz(displayDate)}\nMurojaatga aylantirilgan: ${formatDateTimeUz(issue.createdAt)}`
                                : formatDateTimeUz(issue.createdAt);
                            return <span title={tip}>{formatRelativeUz(displayDate)}</span>;
                          })()}
                        </p>
                      </div>
                    </div>
                    <div className="min-w-0 space-y-2 rounded-xl bg-muted/45 px-3 py-2.5 text-sm">
                      <div className="flex items-center gap-1.5 font-medium">
                        <MapPin className="size-4 shrink-0 text-primary" />
                        {issue.mahalla
                          ? issue.mahalla.name + ", " + issue.mahalla.district.name
                          : "Hudud belgilanmagan"}
                        <ChevronRight className="ml-auto size-4 shrink-0 text-muted-foreground group-hover:text-primary" />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge className={source.className}>{source.label}</Badge>
                        {issue.dueAt && (
                          <span
                            title={formatDateTimeUz(issue.dueAt)}
                            className={cn(
                              "flex items-center gap-1 text-xs tabular-nums",
                              issue.isOverdue ? "font-semibold text-destructive" : "text-muted-foreground",
                            )}
                          >
                            <Clock className="size-3.5" /> {formatDateUz(issue.dueAt)}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <UserRound className="size-3.5 shrink-0" />
                        {issue.assignee
                          ? (issue.assignee.firstName + " " + (issue.assignee.lastName ?? "")).trim()
                          : "Ijrochi belgilanmagan"}
                      </div>
                    </div>
                  </Link>
                  {issue.signalId && issue.mass && issue.mass.messages > 1 && (
                    <div className="px-4 pb-4 sm:px-5">
                      <Mass id={issue.signalId} mass={issue.mass} />
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {issues.data && issues.data.total > issues.data.limit ? (
        <div className="flex items-center justify-between pt-3">
          <p className="text-xs text-muted-foreground">
            {issues.data.total} ta murojaat · {issues.data.page}-sahifa
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={issues.data.page <= 1}
              onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
            >
              Oldingi
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!issues.data.hasMore}
              onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
            >
              Keyingi
            </Button>
          </div>
        </div>
      ) : null}
    </>
  );
}

export default function IssuesPage() {
  return (
    <Suspense
      fallback={<div className="py-12 text-center text-sm text-muted-foreground">Yuklanmoqda...</div>}
    >
      <IssuesPageInner />
    </Suspense>
  );
}
