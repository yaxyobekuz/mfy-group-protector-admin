"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Building2, MapPin, Trophy, UserCircle } from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import { useRating, type RatingFilters } from "@/features/citizens/api";
import { useRatingsReport } from "@/features/reports/api";
import { useDistricts } from "@/features/territory/api";
import { ApiError, fileUrl } from "@/shared/api/client";
import type { RatingMetrics } from "@/shared/api/types";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { EmptyState, ErrorState, TableSkeleton } from "@/shared/ui/states";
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

const ALL = "__all__";
const LIMITS = [20, 50, 100, 200] as const;

type RatingTab = "districts" | "directions" | "citizens";
type PeriodPreset = "all" | "month" | "week" | "today";

const MEDAL: Record<number, string> = {
  1: "bg-amber-400 text-amber-950",
  2: "bg-zinc-300 text-zinc-800",
  3: "bg-orange-400/80 text-orange-950",
};

function tashkentTodayIso(): string {
  const now = new Date();
  const uz = new Date(now.getTime() + 5 * 3600_000);
  return uz.toISOString().slice(0, 10);
}

function periodBounds(preset: PeriodPreset): { from?: string; to?: string } {
  if (preset === "all") return {};
  const today = tashkentTodayIso();
  if (preset === "today") return { from: today, to: today };
  const parts = today.split("-").map(Number); const y = parts[0] ?? 2026; const m = parts[1] ?? 1; const d = parts[2] ?? 1;
  if (preset === "month") {
    return {
      from: `${y}-${String(m).padStart(2, "0")}-01`,
      to: today,
    };
  }
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 6);
  return { from: dt.toISOString().slice(0, 10), to: today };
}

function RateBar({ rate }: { rate: number }) {
  const pct = Math.max(0, Math.min(100, rate));
  const barTone =
    pct >= 75
      ? "bg-emerald-600"
      : pct >= 45
        ? "bg-slate-600"
        : "bg-amber-600";
  return (
    <div className="flex items-center justify-end gap-2">
      <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-muted sm:block">
        <div
          className={cn("h-full rounded-full", barTone)}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="w-12 text-right font-semibold tabular-nums">
        {rate.toFixed(1)}%
      </span>
    </div>
  );
}

function MetricsCells({ row }: { row: RatingMetrics }) {
  return (
    <>
      <TableCell className="text-right text-sm font-medium tabular-nums">
        {row.issues.total}
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums text-emerald-700 dark:text-emerald-400">
        {row.issues.resolved}
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums">
        {row.issues.open}
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums">
        {row.issues.overdue > 0 ? (
          <span className="font-medium text-red-600 dark:text-red-400">
            {row.issues.overdue}
          </span>
        ) : (
          <span className="text-muted-foreground">0</span>
        )}
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
        {row.issues.rejected}
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
        {row.issues.avgResolveHours != null
          ? `${row.issues.avgResolveHours} s`
          : "—"}
      </TableCell>
      <TableCell className="text-right text-sm">
        <RateBar rate={row.issues.resolveRate} />
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums">
        {row.signals.newCount > 0 ? (
          <span
            className="font-semibold text-amber-600 dark:text-amber-400"
            title={`Yangi: ${row.signals.newCount} · Aylangan: ${row.signals.attached} · Muammo emas: ${row.signals.dismissed}`}
          >
            {row.signals.newCount}
          </span>
        ) : (
          <span
            className="text-muted-foreground"
            title={`Aylangan: ${row.signals.attached} · Muammo emas: ${row.signals.dismissed}`}
          >
            0
          </span>
        )}
      </TableCell>
      <TableCell className="text-right text-sm">
        <RateBar rate={row.overallRate ?? row.issues.resolveRate} />
      </TableCell>
    </>
  );
}

export default function RatingPage() {
  const { user, can } = useSession();
  const canReports = can("reports.view");
  const canCitizens = can("citizens.view");

  const [tab, setTab] = useState<RatingTab>(
    canReports ? "districts" : "citizens",
  );
  const [period, setPeriod] = useState<PeriodPreset>("all");
  const [directionDistrictId, setDirectionDistrictId] = useState<
    string | undefined
  >(undefined);
  const [citizenFilters, setCitizenFilters] = useState<RatingFilters>({
    limit: 50,
  });

  const bounds = useMemo(() => periodBounds(period), [period]);
  const ratingsQuery = useRatingsReport(
    {
      ...bounds,
      districtId:
        tab === "directions" && user?.scopeKind !== "district"
          ? directionDistrictId
          : undefined,
    },
    canReports && tab !== "citizens",
  );

  const citizenRating = useRating(citizenFilters, canCitizens);
  const districts = useDistricts();

  if (!canReports && !canCitizens) {
    return (
      <EmptyState
        icon={Trophy}
        title="Sizda bu bo'limga ruxsat yo'q"
        hint="Ma'muriyatga murojaat qiling."
      />
    );
  }

  const tabs: { key: RatingTab; label: string; icon: typeof Trophy; show: boolean }[] = [
    {
      key: "districts",
      label: `Tumanlar reytingi (${ratingsQuery.data?.districts.length ?? 16})`,
      icon: MapPin,
      show: canReports,
    },
    {
      key: "directions",
      label: ratingsQuery.data?.directions.length
        ? `${ratingsQuery.data.directions.length} yo'nalish reytingi`
        : "Yo'nalishlar reytingi",
      icon: Building2,
      show: canReports,
    },
    {
      key: "citizens",
      label: "Fuqarolar reytingi",
      icon: UserCircle,
      show: canCitizens,
    },
  ];

  const periods: { key: PeriodPreset; label: string }[] = [
    { key: "all", label: "Barcha davr" },
    { key: "month", label: "Shu oy" },
    { key: "week", label: "Shu hafta" },
    { key: "today", label: "Bugun" },
  ];

  const rep = ratingsQuery.data;
  const citizenData = citizenRating.data;

  return (
    <>
      <PageHeader title="Reyting" />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted/40 p-1">
          {tabs
            .filter((t) => t.show)
            .map((t) => {
              const Icon = t.icon;
              const active = tab === t.key;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition",
                    active
                      ? "bg-background text-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {t.label}
                </button>
              );
            })}
        </div>

        {tab !== "citizens" ? (
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border bg-card p-0.5">
              {periods.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  onClick={() => setPeriod(p.key)}
                  className={cn(
                    "rounded-md px-2.5 py-1 text-xs font-medium transition",
                    period === p.key
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            {tab === "directions" && user?.scopeKind !== "district" ? (
              <Select
                value={directionDistrictId ?? ALL}
                onValueChange={(v) =>
                  setDirectionDistrictId(v === ALL ? undefined : v)
                }
              >
                <SelectTrigger className="h-8 w-48 text-xs">
                  <SelectValue placeholder="Barcha tumanlar" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Barcha tumanlar</SelectItem>
                  {districts.data?.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : tab === "directions" && rep?.district ? (
              <Badge className="bg-secondary text-secondary-foreground">
                {rep.district.name}
              </Badge>
            ) : null}
          </div>
        ) : null}
      </div>

      {tab === "districts" ? (
        <div className="rounded-lg border bg-card">
          {ratingsQuery.isLoading ? (
            <TableSkeleton rows={10} cols={10} />
          ) : ratingsQuery.isError ? (
            <ErrorState
              message={
                ratingsQuery.error instanceof ApiError
                  ? ratingsQuery.error.message
                  : undefined
              }
              onRetry={() => void ratingsQuery.refetch()}
            />
          ) : (rep?.districts.length ?? 0) === 0 ? (
            <EmptyState
              icon={Trophy}
              title="Ma'lumot topilmadi"
              hint="Tanlangan davrda tumanlar bo'yicha ma'lumot yo'q."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Hudud</TableHead>
                    <TableHead className="text-right">Jami</TableHead>
                    <TableHead className="text-right">Hal qilindi</TableHead>
                    <TableHead className="text-right">Ochiq</TableHead>
                    <TableHead className="text-right">Muddati o&apos;tgan</TableHead>
                    <TableHead className="text-right">Rad etildi</TableHead>
                    <TableHead className="text-right">O&apos;rtacha (soat)</TableHead>
                    <TableHead className="text-right">Ijro %</TableHead>
                    <TableHead className="text-right">Javobsiz signallar</TableHead>
                    <TableHead className="text-right">Umumiy ijro %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rep!.districts.map((row) => (
                    <TableRow key={row.districtId}>
                      <TableCell>
                        <span
                          className={cn(
                            "flex size-7 items-center justify-center rounded-md text-xs font-bold tabular-nums",
                            MEDAL[row.rank] ?? "bg-secondary text-muted-foreground",
                          )}
                        >
                          {row.rank}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium">
                        {row.districtName}
                      </TableCell>
                      <MetricsCells row={row} />
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      ) : tab === "directions" ? (
        <div className="rounded-lg border bg-card">
          {ratingsQuery.isLoading ? (
            <TableSkeleton rows={10} cols={10} />
          ) : ratingsQuery.isError ? (
            <ErrorState
              message={
                ratingsQuery.error instanceof ApiError
                  ? ratingsQuery.error.message
                  : undefined
              }
              onRetry={() => void ratingsQuery.refetch()}
            />
          ) : (rep?.directions.length ?? 0) === 0 ? (
            <EmptyState
              icon={Building2}
              title="Yo'nalishlar topilmadi"
              hint="Tanlangan davrda ma'lumot yo'q."
            />
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">#</TableHead>
                    <TableHead>Yo&apos;nalish / Tashkilot</TableHead>
                    <TableHead className="text-right">Jami</TableHead>
                    <TableHead className="text-right">Hal qilindi</TableHead>
                    <TableHead className="text-right">Ochiq</TableHead>
                    <TableHead className="text-right">Muddati o&apos;tgan</TableHead>
                    <TableHead className="text-right">Rad etildi</TableHead>
                    <TableHead className="text-right">O&apos;rtacha (soat)</TableHead>
                    <TableHead className="text-right">Ijro %</TableHead>
                    <TableHead className="text-right">Javobsiz signallar</TableHead>
                    <TableHead className="text-right">Umumiy ijro %</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rep!.directions.map((row) => (
                    <TableRow key={row.categoryId}>
                      <TableCell>
                        <span
                          className={cn(
                            "flex size-7 items-center justify-center rounded-md text-xs font-bold tabular-nums",
                            MEDAL[row.rank] ?? "bg-secondary text-muted-foreground",
                          )}
                        >
                          {row.rank}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium">{row.categoryName}</div>
                        {row.orgName ? (
                          <div className="text-xs text-muted-foreground">
                            {row.orgName}
                          </div>
                        ) : null}
                      </TableCell>
                      <MetricsCells row={row} />
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2">
            <StatTile
              label="Faol fuqarolar"
              value={citizenData?.totalActive ?? 0}
              hint="Bali 0 dan yuqori"
              icon={UserCircle}
            />
            <StatTile
              label="Jami ball"
              value={citizenData?.totalPoints ?? 0}
              hint="Murojaat uchun 10, hal qilinganiga +5"
              icon={Trophy}
            />
          </div>

          <div className="mb-4 grid gap-2 sm:grid-cols-2">
            <Select
              value={citizenFilters.districtId ?? ALL}
              onValueChange={(value) =>
                setCitizenFilters((prev) => ({
                  ...prev,
                  districtId: value === ALL ? undefined : value,
                }))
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

            <Select
              value={String(citizenFilters.limit ?? 50)}
              onValueChange={(value) =>
                setCitizenFilters((prev) => ({ ...prev, limit: Number(value) }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Nechta" />
              </SelectTrigger>
              <SelectContent>
                {LIMITS.map((limit) => (
                  <SelectItem key={limit} value={String(limit)}>
                    Top {limit}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border bg-card">
            {citizenRating.isLoading ? (
              <TableSkeleton rows={8} cols={5} />
            ) : citizenRating.isError ? (
              <ErrorState
                message={
                  citizenRating.error instanceof ApiError
                    ? citizenRating.error.message
                    : undefined
                }
                onRetry={() => void citizenRating.refetch()}
              />
            ) : (citizenData?.items.length ?? 0) === 0 ? (
              <EmptyState
                icon={Trophy}
                title="Reyting hali bo'sh"
                hint="Fuqarolar ilovadan murojaat yuborgach, ball to'plana boshlaydi."
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-16">O&apos;rin</TableHead>
                    <TableHead>Fuqaro</TableHead>
                    <TableHead>Tuman</TableHead>
                    <TableHead className="text-right">Murojaat</TableHead>
                    <TableHead className="text-right">Ball</TableHead>
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {citizenData!.items.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <span
                          className={cn(
                            "flex size-8 items-center justify-center rounded-lg text-sm font-bold tabular-nums",
                            MEDAL[row.rank] ??
                              "bg-secondary text-muted-foreground",
                          )}
                        >
                          {row.rank}
                        </span>
                      </TableCell>

                      <TableCell>
                        <Link
                          href={`/citizens/${row.id}`}
                          className="group flex items-center gap-2.5"
                        >
                          {fileUrl(row.photoUrl) ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={fileUrl(row.photoUrl)!}
                              alt=""
                              loading="lazy"
                              className="size-8 shrink-0 rounded-full object-cover"
                            />
                          ) : (
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-muted-foreground">
                              {row.name.slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <span className="min-w-0">
                            <span className="block truncate font-medium group-hover:text-primary">
                              {row.name}
                            </span>
                            {row.username ? (
                              <span className="block truncate text-xs text-muted-foreground">
                                @{row.username}
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      </TableCell>

                      <TableCell className="text-sm">
                        {row.districtName ?? (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      <TableCell className="text-right text-sm tabular-nums">
                        {row.appeals}
                      </TableCell>

                      <TableCell className="text-right">
                        <Badge className="bg-primary/10 font-semibold tabular-nums text-primary">
                          {row.points}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </>
      )}
    </>
  );
}
