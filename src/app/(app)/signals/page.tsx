"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, AlertTriangle, Archive, Clock, RefreshCw, Radio } from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import {
  useApproveDismissSignal,
  useAttachSignal,
  useDismissSignal,
  useReturnDismissSignal,
  useRunAnalysis,
  useSignalStats,
  useSignalStatus,
  useSignals,
  type SignalFilters,
} from "@/features/signals/api";
import { AttachSignalDialog } from "@/features/signals/attach-dialog";
import { SignalCard } from "@/features/signals/signal-card";
import { useActiveCategories } from "@/features/issues/api";
import { useDistricts, useMahallas } from "@/features/territory/api";
import { ApiError } from "@/shared/api/client";
import type { Signal, SignalKind, SignalSeverity, SignalStatus } from "@/shared/api/types";
import { SIGNAL_KIND, SIGNAL_KIND_FILTERS, SIGNAL_SEVERITY, SIGNAL_STATUS } from "@/shared/config/labels";
import { formatRelativeUz } from "@/shared/lib/date";
import { Button } from "@/shared/ui/button";
import { Input, Textarea } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { ReasonDialog } from "@/shared/ui/reason-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { CardSkeleton, EmptyState, ErrorState, Spinner } from "@/shared/ui/states";
import { SvodDownloadButton } from "@/features/reports/svod-download";
import { QueueFilters } from "@/shared/ui/queue";
import { PageHeader } from "@/widgets/page-header/page-header";

const ALL = "__all__";

function SignalsPageInner() {
  const { user, can, isProvinceWide } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const isViewer = user?.role === "viewer";
  const isOperatorOrHigher = user?.role === "operator" || user?.role === "admin" || user?.role === "owner";
  const assignedCategoryIds = user?.assignedCategoryIds ?? [];
  const primaryAssignedCategoryId = assignedCategoryIds[0];

  const [filters, setFilters] = useState<SignalFilters>(() => {
    const rawPage = Number(searchParams.get("page") ?? "1");
    return {
      status: (searchParams.get("status") as SignalStatus | "all" | null) ?? "new",
      severity: (searchParams.get("severity") as SignalSeverity | null) ?? undefined,
      kind: (searchParams.get("kind") as SignalKind | null) ?? undefined,
      districtId: searchParams.get("districtId") ?? undefined,
      mahallaId: searchParams.get("mahallaId") ?? undefined,
      categoryId: searchParams.get("categoryId") ?? undefined,
      search: searchParams.get("search") ?? undefined,
      page: Number.isFinite(rawPage) && rawPage > 1 ? Math.floor(rawPage) : 1,
      limit: 25,
    };
  });

  useEffect(() => {
    const sp = new URLSearchParams();
    if (filters.status && filters.status !== "new") sp.set("status", filters.status);
    if (filters.severity) sp.set("severity", filters.severity);
    if (filters.kind) sp.set("kind", filters.kind);
    if (filters.districtId) sp.set("districtId", filters.districtId);
    if (filters.mahallaId) sp.set("mahallaId", filters.mahallaId);
    if (filters.categoryId) sp.set("categoryId", filters.categoryId);
    if (filters.search?.trim()) sp.set("search", filters.search.trim());
    if ((filters.page ?? 1) > 1) sp.set("page", String(filters.page));
    const nextQs = sp.toString();
    const currentQs = searchParams.toString();
    if (nextQs !== currentQs) {
      router.replace(nextQs ? `${pathname}?${nextQs}` : pathname, { scroll: false });
    }
  }, [filters, pathname, router, searchParams]);

  const [attachTarget, setAttachTarget] = useState<Signal | null>(null);
  const [dismissTarget, setDismissTarget] = useState<Signal | null>(null);
  const [returnTarget, setReturnTarget] = useState<Signal | null>(null);
  const [rerouteTarget, setRerouteTarget] = useState<Signal | null>(null);
  const [rerouteCategoryId, setRerouteCategoryId] = useState("");
  const [rerouteReason, setRerouteReason] = useState("");

  const signals = useSignals(filters);
  const stats = useSignalStats(filters);
  const status = useSignalStatus();
  const districts = useDistricts();
  const mahallas = useMahallas({ districtId: filters.districtId });
  const categories = useActiveCategories();

  const runAnalysis = useRunAnalysis();
  const attach = useAttachSignal();
  const dismiss = useDismissSignal();
  const approveDismiss = useApproveDismissSignal();
  const returnDismiss = useReturnDismissSignal();

  const patch = (next: Partial<SignalFilters>) => setFilters((prev) => ({ ...prev, ...next, page: 1 }));

  const jobStatus = status.data;
  const newCount = stats.data?.newCount ?? stats.data?.new;
  const highSeverity = stats.data?.highSeverity ?? stats.data?.highNew;
  const attachedCount = stats.data?.attached;
  const dismissPendingCount = stats.data?.dismissPending ?? stats.data?.dismiss_pending ?? 0;
  const dismissedCount = stats.data?.dismissed;

  const isMyDirectionOnly =
    Boolean(primaryAssignedCategoryId) && filters.categoryId === primaryAssignedCategoryId;

  return (
    <>
      <PageHeader
        title="Signallar"
        actions={
          <>
            <SvodDownloadButton />
            {can("signals.run") ? (
              <Button
                variant="outline"
                onClick={() => runAnalysis.mutate()}
                disabled={runAnalysis.isPending || jobStatus?.isRunning}
              >
                {runAnalysis.isPending || jobStatus?.isRunning ? (
                  <Spinner />
                ) : (
                  <RefreshCw className="size-4" />
                )}
                Hozir tekshirish
              </Button>
            ) : null}
          </>
        }
      />

      <div className="mb-3 grid grid-cols-2 gap-1.5 [&>button:first-child]:col-span-2 sm:[&>button:first-child]:col-span-1 sm:grid-cols-5 sm:gap-2">
        {(
          [
            ["new", "Yangi", newCount, Radio, "text-primary"],
            ["high", "Yuqori jiddiylik", highSeverity, AlertTriangle, "text-red-600 dark:text-red-400"],
            [
              "attached",
              "Murojaatga aylangan",
              attachedCount,
              CheckCircle2,
              "text-emerald-700 dark:text-emerald-300",
            ],
            [
              "dismiss_pending",
              "Tasdiq kutilmoqda",
              stats.data ? dismissPendingCount : null,
              Clock,
              "text-amber-700 dark:text-amber-300",
            ],
            ["dismissed", "E’tiborsiz qoldirilgan", dismissedCount, Archive, "text-muted-foreground"],
          ] as const
        ).map(([key, label, count, Icon, tone]) => {
          const active =
            key === "high"
              ? filters.status === "new" && filters.severity === "high"
              : filters.status === key && !(key === "new" && filters.severity === "high");
          return (
            <button
              key={key}
              type="button"
              aria-pressed={active}
              onClick={() =>
                patch({ status: key === "high" ? "new" : key, severity: key === "high" ? "high" : undefined })
              }
              className={
                "flex min-h-11 min-w-0 items-center justify-between gap-1 rounded-xl border px-2 py-1.5 sm:flex-col sm:items-stretch text-left transition hover:border-primary/60 sm:px-3 sm:py-3 " +
                (active ? "border-primary/60 bg-primary/5" : "bg-card")
              }
            >
              <span className="text-[11px] font-medium leading-tight text-muted-foreground sm:text-xs">
                {label}
              </span>
              <span
                className={
                  "flex items-center justify-between gap-1 text-lg sm:w-full font-semibold tabular-nums sm:text-2xl " +
                  tone
                }
              >
                {count ?? "—"}
                <Icon className="hidden size-4 shrink-0 opacity-80 sm:block" />
              </span>
            </button>
          );
        })}
      </div>

      {jobStatus && !jobStatus.aiEnabled ? (
        <div className="mb-4 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm dark:border-amber-900 dark:bg-amber-950/30">
          <p className="font-medium">AI tahlili ishlamayapti</p>
          <p className="text-muted-foreground">
            Guruh xabarlari to&apos;planib turadi, lekin tahlil qilinmaydi. Serverda{" "}
            <code className="text-xs">AI_API_KEY</code> qo&apos;yilmagan yoki sozlamalarda o&apos;chirilgan.
          </p>
        </div>
      ) : null}

      {jobStatus?.lastRunAt ? (
        <p className="mb-4 text-xs text-muted-foreground">
          <span title={jobStatus.model}>Oxirgi tekshiruv · {formatRelativeUz(jobStatus.lastRunAt)}</span>
          {jobStatus.lastResult && jobStatus.lastResult.pending > 0
            ? ` · navbatda ${jobStatus.lastResult.pending} xabar`
            : null}
        </p>
      ) : null}

      {isViewer && !isProvinceWide && primaryAssignedCategoryId ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border bg-muted/40 p-1">
            <Button
              type="button"
              size="sm"
              variant={!isMyDirectionOnly ? "default" : "ghost"}
              onClick={() => patch({ categoryId: undefined })}
            >
              Barcha tuman
            </Button>
            <Button
              type="button"
              size="sm"
              variant={isMyDirectionOnly ? "default" : "ghost"}
              onClick={() => patch({ categoryId: primaryAssignedCategoryId })}
            >
              Mening yo&apos;nalishim
            </Button>
          </div>
          <span className="text-xs text-muted-foreground">
            Tumaningizdagi barcha signallarni ko&apos;rasiz; amallar faqat o&apos;z yo&apos;nalishingizda
            ochiq.
          </span>
        </div>
      ) : null}

      <QueueFilters
        placeholder="Signal matnidan izlash"
        value={filters.search}
        search={(search) => patch({ search: search || undefined })}
        count={
          [
            filters.status !== "new",
            filters.kind,
            filters.severity,
            filters.categoryId,
            filters.districtId,
            filters.mahallaId,
          ].filter(Boolean).length
        }
      >
        <div
          className={
            isProvinceWide
              ? "grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-6"
              : "grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-2 lg:grid-cols-5"
          }
        >
          <Select
            value={!filters.status || filters.status === "all" ? ALL : filters.status}
            onValueChange={(value) => patch({ status: value === ALL ? "all" : (value as SignalStatus) })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Holat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha holatlar</SelectItem>
              {Object.entries(SIGNAL_STATUS).map(([value, def]) => (
                <SelectItem key={value} value={value}>
                  {def.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.kind ?? ALL}
            onValueChange={(value) => patch({ kind: value === ALL ? undefined : (value as SignalKind) })}
          >
            <SelectTrigger>
              <SelectValue placeholder="Turi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha turlar</SelectItem>
              {SIGNAL_KIND_FILTERS.map((value) => (
                <SelectItem key={value} value={value}>
                  {SIGNAL_KIND[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select
            value={filters.severity ?? ALL}
            onValueChange={(value) =>
              patch({ severity: value === ALL ? undefined : (value as SignalSeverity) })
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Jiddiylik" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha darajalar</SelectItem>
              {Object.entries(SIGNAL_SEVERITY).map(([value, def]) => (
                <SelectItem key={value} value={value}>
                  {def.label}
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

      {signals.isLoading ? (
        <CardSkeleton count={4} />
      ) : signals.isError ? (
        <ErrorState
          message={signals.error instanceof ApiError ? signals.error.message : undefined}
          onRetry={() => void signals.refetch()}
        />
      ) : (signals.data?.items.length ?? 0) === 0 ? (
        <EmptyState
          icon={Radio}
          title="Signal topilmadi"
          hint={
            filters.search ||
            filters.kind ||
            filters.severity ||
            filters.categoryId ||
            filters.districtId ||
            filters.mahallaId ||
            filters.status !== "new"
              ? "Filtrlarni kengaytirib ko'ring."
              : "Rasmiy deb belgilangan guruhlarda hali ko'rishga arziydigan gap topilmadi. Guruhlar bo'limida kuzatuv yoqilganini tekshiring."
          }
        />
      ) : (
        <div className="space-y-3">
          {signals.data?.items.map((signal) => {
            const canActOnCategory =
              !isViewer ||
              (Boolean(signal.category?.id) && assignedCategoryIds.includes(signal.category!.id));
            return (
              <div key={signal.id}>
                <SignalCard
                  signal={signal}
                  canAttach={can("signals.attach")}
                  canDismiss={can("signals.dismiss")}
                  canActOnCategory={canActOnCategory}
                  disabledActionReason="Bu signal boshqa yo'nalishga tegishli — siz faqat o'z yo'nalishingizdagi signallarga amal qila olasiz"
                  canReviewDismiss={isOperatorOrHigher && can("signals.dismiss")}
                  onAttach={setAttachTarget}
                  onDismiss={setDismissTarget}
                  onApproveDismiss={(s) => approveDismiss.mutate(s.id)}
                  onReturnDismiss={setReturnTarget}
                  canReroute={isViewer && can("signals.dismiss")}
                  onReroute={(s) => {
                    setRerouteTarget(s);
                    setRerouteCategoryId("");
                    setRerouteReason("");
                  }}
                  isBusy={
                    attach.isPending ||
                    dismiss.isPending ||
                    approveDismiss.isPending ||
                    returnDismiss.isPending
                  }
                />
              </div>
            );
          })}

          {signals.data && signals.data.total > signals.data.limit ? (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-muted-foreground">
                {signals.data.total} ta signal · {signals.data.page}-sahifa
              </p>

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={signals.data.page <= 1}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
                >
                  Oldingi
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!signals.data.hasMore}
                  onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
                >
                  Keyingi
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      <AttachSignalDialog
        signal={attachTarget}
        onClose={() => setAttachTarget(null)}
        onSubmit={(input) =>
          attach.mutate(input, {
            onSuccess: () => setAttachTarget(null),
            onError: (err) => {
              if (err instanceof ApiError && (err.status === 400 || err.status === 404)) {
                setAttachTarget(null);
              }
            },
          })
        }
        isSubmitting={attach.isPending}
      />

      <ReasonDialog
        open={Boolean(dismissTarget)}
        onClose={() => setDismissTarget(null)}
        title={isViewer ? "Muammo emas — tasdiqlash so'rovi" : "Muammo emas"}
        description="Nima uchun bu signal murojaat emasligini asoslab yozing."
        previewText={dismissTarget?.summary}
        notice={
          isViewer
            ? "Kuzatuvchi sifatida so'rovingiz tuman operatoriga tasdiqlash uchun yuboriladi."
            : undefined
        }
        label="Sabab"
        placeholder="Kamida 15 ta belgidan iborat asosli sabab yozing..."
        minLength={15}
        submitLabel={isViewer ? "Tasdiqlashga yuborish" : "Tasdiqlash"}
        submitVariant="destructive"
        isSubmitting={dismiss.isPending}
        onSubmit={(reason) => {
          if (!dismissTarget) return;
          dismiss.mutate(
            { id: dismissTarget.id, reason },
            {
              onSuccess: () => setDismissTarget(null),
              onError: (err) => {
                if (err instanceof ApiError && (err.status === 400 || err.status === 404)) {
                  setDismissTarget(null);
                }
              },
            },
          );
        }}
      />

      <ReasonDialog
        open={Boolean(returnTarget)}
        onClose={() => setReturnTarget(null)}
        title="Signalni qaytarish (Yangi)"
        description="Signal qayta yangi navbatga tushadi. Qaytarish sababini yozing."
        previewText={returnTarget?.summary}
        label="Qaytarish izohi"
        placeholder="Nima uchun qaytarilayotganini qisqacha yozing (kamida 5 belgi)..."
        minLength={5}
        submitLabel="Qaytarish"
        isSubmitting={returnDismiss.isPending}
        onSubmit={(note) => {
          if (!returnTarget) return;
          returnDismiss.mutate({ id: returnTarget.id, note }, { onSuccess: () => setReturnTarget(null) });
        }}
      />

      <Dialog
        open={Boolean(rerouteTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setRerouteTarget(null);
            setRerouteCategoryId("");
            setRerouteReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Boshqa yo&apos;nalishga qayta yo&apos;naltirish</DialogTitle>
            <DialogDescription>
              Agar ushbu signal sizning yo&apos;nalishingizga tegishli bo&apos;lmasa, tegishli
              yo&apos;nalishni tanlab tuman operatoriga so&apos;rov yuboring.
            </DialogDescription>
          </DialogHeader>

          {rerouteTarget ? (
            <div className="space-y-3">
              <div className="rounded-lg border bg-muted/40 p-2.5 text-xs text-muted-foreground">
                {rerouteTarget.category ? (
                  <div className="mb-1 font-medium text-foreground">
                    Joriy yo&apos;nalish: {rerouteTarget.category.name}
                  </div>
                ) : null}
                {rerouteTarget.summary}
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-foreground">Taklif qilingan yo&apos;nalish</label>
                <Select value={rerouteCategoryId || undefined} onValueChange={setRerouteCategoryId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Yo'nalishni tanlang..." />
                  </SelectTrigger>
                  <SelectContent>
                    {(categories.data ?? [])
                      .filter((c) => c.id !== rerouteTarget.category?.id)
                      .map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-medium text-foreground">Sabab / izoh</label>
                  <span className="text-muted-foreground">{rerouteReason.trim().length} / 10+ belgi</span>
                </div>
                <Textarea
                  rows={3}
                  value={rerouteReason}
                  onChange={(e) => setRerouteReason(e.target.value)}
                  placeholder="Nima uchun boshqa yo'nalishga tegishli ekanligini qisqacha yozing (kamida 10 ta belgi)..."
                />
              </div>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRerouteTarget(null);
                setRerouteCategoryId("");
                setRerouteReason("");
              }}
              disabled={dismiss.isPending}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              disabled={
                !rerouteTarget || !rerouteCategoryId || rerouteReason.trim().length < 10 || dismiss.isPending
              }
              onClick={() => {
                if (!rerouteTarget || !rerouteCategoryId) return;
                dismiss.mutate(
                  {
                    id: rerouteTarget.id,
                    reason: rerouteReason.trim(),
                    suggestedCategoryId: rerouteCategoryId,
                  },
                  {
                    onSuccess: () => {
                      setRerouteTarget(null);
                      setRerouteCategoryId("");
                      setRerouteReason("");
                    },
                  },
                );
              }}
            >
              {dismiss.isPending ? "Yuborilmoqda..." : "So'rov yuborish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default function SignalsPage() {
  return (
    <Suspense
      fallback={<div className="py-12 text-center text-sm text-muted-foreground">Yuklanmoqda...</div>}
    >
      <SignalsPageInner />
    </Suspense>
  );
}
