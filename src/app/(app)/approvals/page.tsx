"use client";

import { OperatorReviews,useOperatorReviews } from "@/features/issues/operator-reviews";
import { ReminderReviews, useReminders } from "@/features/broadcasts/reminders";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ArrowRightLeft,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  MessageSquareWarning,
  Radio,
  RotateCcw,
  User,
} from "lucide-react";
import { useSession } from "@/entities/session/auth-provider";
import {
  useActiveCategories,
  useApproveIssueReject,
  useIssues,
  useIssueStats,
  useReturnIssueReject,
} from "@/features/issues/api";
import {
  useApproveDismissSignal,
  useApproveRerouteSignal,
  useReturnDismissSignal,
  useSignalCounts,
  useSignals,
} from "@/features/signals/api";
import { useDistricts } from "@/features/territory/api";
import { queryKeys } from "@/shared/api/query-keys";
import type { IssueListItem, Signal } from "@/shared/api/types";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { ReasonDialog } from "@/shared/ui/reason-dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { EmptyState, Spinner } from "@/shared/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { PageHeader } from "@/widgets/page-header/page-header";

const ALL_DISTRICTS = "__all__";

function fmtDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  try {
    return new Intl.DateTimeFormat("ru-RU", {
      timeZone: "Asia/Tashkent",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export default function ApprovalsPage() {
  const { user, can, isProvinceWide } = useSession();
  const canReview =
    user?.role === "operator" && user.scopeKind === "district" && can("broadcast.district_remind");
  const reviews=useOperatorReviews();
  const reminders = useReminders(canReview);
  const reminderCount = reminders.data?.items.length ?? 0;
  const [signalPage, setSignalPage] = useState(1);
  const [issuePage, setIssuePage] = useState(1);
  const queryClient = useQueryClient();
  const [chosenTab, setActiveTab] = useState<string>("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const tab = new URLSearchParams(window.location.search).get("tab");
    if ((tab==="reviews" && reviews.allowed) || tab === "issues" || tab === "signals" || tab === "replies" || (tab === "reminders" && canReview)) {
      setActiveTab(tab);
    }
  }, [canReview,reviews.allowed]);
  const [districtId, setDistrictId] = useState<string>(ALL_DISTRICTS);
  const [returnSignalTarget, setReturnSignalTarget] = useState<Signal | null>(null);
  const [returnIssueTarget, setReturnIssueTarget] = useState<IssueListItem | null>(null);

  const districtsQuery = useDistricts(false);
  const effectiveDistrictId = isProvinceWide && districtId !== ALL_DISTRICTS ? districtId : undefined;

  const signalCounts = useSignalCounts(effectiveDistrictId ? { districtId: effectiveDistrictId } : undefined);
  const issueStats = useIssueStats(effectiveDistrictId ? { districtId: effectiveDistrictId } : undefined);
  const signalsQuery = useSignals({
    status: "dismiss_pending",
    districtId: effectiveDistrictId,
    limit: 20,
    page: signalPage,
  });
  const [replyPage, setReplyPage] = useState(1);
  const replies = useIssues({
    replyPending: true,
    districtId: effectiveDistrictId,
    limit: 20,
    page: replyPage,
  });
  const issuesQuery = useIssues({
    rejectPending: true,
    districtId: effectiveDistrictId,
    limit: 20,
    page: issuePage,
  });

  const categoriesQuery = useActiveCategories();
  const [rerouteChoice, setRerouteChoice] = useState<Record<string, string>>({});
  const approveDismiss = useApproveDismissSignal();
  const approveReroute = useApproveRerouteSignal();
  const returnDismiss = useReturnDismissSignal();
  const approveReject = useApproveIssueReject();
  const returnReject = useReturnIssueReject();

  if (!user) return null;

  if (user.role === "viewer") {
    return (
      <EmptyState
        title="Bu bo'lim faqat tuman operatori va administratorlar uchun"
        hint="Siz yuborgan rad etish va muammo emas so'rovlari tuman operatori tomonidan ko'rib chiqiladi."
      />
    );
  }

  const pendingSignals =
    signalCounts.data?.dismissPending ?? signalCounts.data?.dismiss_pending ?? signalsQuery.data?.total ?? 0;
  const pendingIssues = issueStats.data?.rejectPending ?? issuesQuery.data?.total ?? 0;
  const activeTab =
    chosenTab ||
    (pendingSignals
      ? "signals"
      : replies.data?.total
        ? "replies"
        : pendingIssues
          ? "issues"
          : reminderCount
            ? "reminders"
            : reviews.count ? "reviews" : "signals");
  const totalPending = reviews.count + reminderCount + pendingSignals + pendingIssues + (replies.data?.total ?? 0);

  const invalidateAll = () => {
    void queryClient.invalidateQueries({queryKey:["operator-reviews"]});
    void queryClient.invalidateQueries({ queryKey: ["reminders"] });
    void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.issues.all() });
    void queryClient.invalidateQueries({ queryKey: queryKeys.reports.all() });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasdiqlash kutilmoqda"
        actions={
          isProvinceWide ? (
            <Select
              value={districtId}
              onValueChange={(d) => {
                setDistrictId(d);
                setReplyPage(1);
                setSignalPage(1);
                setIssuePage(1);
              }}
            >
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
          ) : undefined
        }
      />

      <Tabs
        value={activeTab}
        onValueChange={(tab) => {
          setActiveTab(tab);
          const url = new URL(window.location.href);
          url.searchParams.set("tab", tab);
          window.history.replaceState(null, "", url);
        }}
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-medium">Qaror kutilmoqda · {totalPending}</span>
          <Button variant="outline" size="sm" onClick={invalidateAll}>
            Yangilash
          </Button>
        </div>
        <TabsList
          aria-label="So‘rov turi"
          className="mb-4 grid h-auto w-full grid-cols-2 gap-1 border-none bg-muted p-1 lg:flex"
        >
          {[
            { id: "signals", label: "Signallar", count: pendingSignals },
            { id: "replies", label: "Javoblar", count: replies.data?.total ?? 0 },
            { id: "issues", label: "Rad etish", count: pendingIssues },
            ...(reviews.allowed ? [{id:"reviews",label:"Qayta ko‘rish",count:reviews.count}]:[]),
            ...(canReview ? [{ id: "reminders", label: "Eslatmalar", count: reminderCount }] : []),
          ].map((t) => (
            <TabsTrigger value={t.id} key={t.id} className="min-h-12 min-w-0 flex-1 gap-2 px-2">
              {t.label}
              <span className="rounded-full bg-background/20 px-2 py-0.5 text-xs font-bold tabular-nums">
                {t.count}
              </span>
            </TabsTrigger>
          ))}
        </TabsList>
        <div className="mb-4 rounded-lg border bg-card px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          {activeTab==="reviews" ? "Taklif qilingan yo‘nalishni yoki takroriy shikoyatni tekshiring. Qaror tarixda saqlanadi."
          :activeTab === "signals"
            ? "Asl xabarni so‘rov sababi bilan solishtiring. To‘g‘ri yo‘nalishga o‘tkazing, qaytaring yoki signalni yoping."
            : activeTab === "issues"
              ? "Rad etish sababini tekshiring. Asos yetarli bo‘lmasa, murojaatni izoh bilan ijrochiga qaytaring."
              : activeTab === "reminders"
                ? "Matn, vaqt va guruhlar ro‘yxatini tekshiring. Tasdiqlangan xabar tanlangan guruhlarga yuboriladi."
                : "Murojaatni javob bilan solishtiring. Kartani ochib, javobni tahrirlang, tasdiqlang yoki mas’ulga qaytaring."}
        </div>
        {reviews.allowed&&<TabsContent value="reviews"><OperatorReviews/></TabsContent>}
        {canReview && (
          <TabsContent value="reminders">
            <ReminderReviews />
          </TabsContent>
        )}
        <TabsContent value="replies" className="space-y-4">
          {replies.isLoading ? (
            <Spinner />
          ) : replies.isError ? (
            <EmptyState title="Javoblar yuklanmadi" />
          ) : !replies.data?.items.length ? (
            <EmptyState title="Tekshiriladigan javob yo‘q" />
          ) : (
            replies.data.items.map((issue) => (
              <Card key={issue.id}>
                <CardContent className="space-y-4 p-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                    <Link href={"/issues/" + issue.id} className="font-mono font-semibold text-primary">
                      {issue.publicNo}
                    </Link>
                    <Badge>{issue.category.name}</Badge>
                    {issue.mahalla?.district.name} · {issue.mahalla?.name}
                    <span className="ml-auto">{fmtDateTime(issue.createdAt)}</span>
                  </div>
                  <div className="grid gap-3 text-sm leading-relaxed md:grid-cols-2">
                    <div className="rounded-lg bg-muted/50 p-4">
                      <h3 className="mb-2 font-semibold">Fuqaro murojaati</h3>
                      <p className="whitespace-pre-wrap break-words">
                        {String(issue.sourceMeta?.originalText || issue.body || issue.title)}
                      </p>
                    </div>
                    <div className="rounded-lg border border-primary/30 bg-primary/5 p-4">
                      <h3 className="mb-2 font-semibold">Taklif qilingan javob</h3>
                      <p className="whitespace-pre-wrap break-words">{issue.replyDraft}</p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-amber-700 dark:text-amber-300">{issue.replyReviewReason}</p>
                    <Button asChild size="sm">
                      <Link href={"/issues/" + issue.id + "#reply-review"}>Javobni tekshirish →</Link>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
          <Pager page={replyPage} next={!!replies.data?.hasMore} change={setReplyPage} />
        </TabsContent>

        <TabsContent value="signals" className="space-y-3">
          {signalsQuery.isError ? (
            <EmptyState title="So‘rovlar yuklanmadi" />
          ) : signalsQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner className="size-6 text-muted-foreground" />
            </div>
          ) : (signalsQuery.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="Tasdiqlash kutilayotgan signallar yo'q"
              hint="Kuzatuvchilar 'Muammo emas' deb so'rov yuborgan signallar shu yerda ko'rinadi."
            />
          ) : (
            (signalsQuery.data?.items ?? []).map((signal) => {
              const districtName = signal.group.mahalla?.district.name;
              const mahallaName = signal.group.mahalla?.name;
              const reason = signal.dismissReason ?? signal.dismissedReason ?? "—";
              return (
                <Card key={signal.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {signal.category ? <Badge>{signal.category.name}</Badge> : null}
                        <Badge>{signal.group.title}</Badge>
                        {districtName || mahallaName ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="size-3.5" />
                            {[districtName, mahallaName].filter(Boolean).join(" / ")}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="size-3.5" />
                        <span>{fmtDateTime(signal.dismissRequestedAt ?? signal.createdAt)}</span>
                        {signal.messageLink ? (
                          <a
                            href={signal.messageLink}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            Telegram <ExternalLink className="size-3" />
                          </a>
                        ) : null}
                      </div>
                    </div>

                    {signal.suggestedCategory ? (
                      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-300/80 bg-indigo-50/70 px-3 py-2 text-xs text-indigo-950 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-100">
                        <Badge className="bg-indigo-600 text-white hover:bg-indigo-600">
                          <ArrowRightLeft className="mr-1 size-3" />
                          Qayta yo&apos;naltirish so&apos;rovi
                        </Badge>
                        <span>
                          <strong>Joriy:</strong> {signal.category?.name ?? "Aniqlanmagan"} →{" "}
                          <strong>Taklif:</strong>{" "}
                          {signal.suggestedCategory.nameUz ?? signal.suggestedCategory.name}
                        </span>
                      </div>
                    ) : null}

                    <p className="text-sm font-medium text-foreground">{signal.summary}</p>

                    {signal.originalText && signal.originalText.trim().length > 0 ? (
                      <div className="rounded-lg border border-border/70 bg-muted/40 p-3">
                        <div className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                          Guruhdagi asl xabar
                        </div>
                        <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                          {signal.originalText}
                        </p>
                      </div>
                    ) : (
                      <p className="text-xs italic text-muted-foreground">
                        Asl xabar avvalgi 24 soatlik tozalashda arxivlangan (faqat AI qisqacha matni
                        saqlangan)
                      </p>
                    )}

                    <div className="rounded-lg border border-amber-300/80 bg-amber-50/70 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/30">
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                        <User className="size-3.5" />
                        <span>
                          So'rov yuboruvchi:{" "}
                          {signal.dismissRequestedBy
                            ? `${signal.dismissRequestedBy.firstName} ${signal.dismissRequestedBy.lastName}`
                            : "—"}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">{reason}</p>
                    </div>

                    {(() => {
                      if(signal.suggestedCategoryId && !reviews.allowed)
                        return <p className="text-sm text-muted-foreground">Yo‘nalish bo‘yicha tegishli hudud operatorining qarori kutilmoqda.</p>;
                      const targetCatId = rerouteChoice[signal.id] ?? signal.suggestedCategoryId ?? "";
                      const busy =
                        approveDismiss.isPending || returnDismiss.isPending || approveReroute.isPending;
                      return (
                        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <Select
                              value={targetCatId || undefined}
                              onValueChange={(value) =>
                                setRerouteChoice((prev) => ({ ...prev, [signal.id]: value }))
                              }
                            >
                              <SelectTrigger className="h-8 w-[220px] text-xs">
                                <SelectValue placeholder="Boshqa yo'nalish tanlang..." />
                              </SelectTrigger>
                              <SelectContent>
                                {(categoriesQuery.data ?? [])
                                  .filter((c) => c.id !== signal.category?.id)
                                  .map((c) => (
                                    <SelectItem key={c.id} value={c.id}>
                                      {c.name}
                                    </SelectItem>
                                  ))}
                              </SelectContent>
                            </Select>
                            <Button
                              size="sm"
                              variant="secondary"
                              disabled={!targetCatId || busy}
                              onClick={() =>
                                approveReroute.mutate(
                                  { id: signal.id, categoryId: targetCatId },
                                  { onSuccess: invalidateAll },
                                )
                              }
                            >
                              <ArrowRightLeft className="size-4" />
                              Yo&apos;nalishni o&apos;zgartirish
                            </Button>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              disabled={busy}
                              onClick={() => setReturnSignalTarget(signal)}
                            >
                              <RotateCcw className="size-4" />
                              Qaytarish (Yangi)
                            </Button>
                            <Button
                              size="sm"
                              disabled={busy}
                              onClick={() => approveDismiss.mutate(signal.id, { onSuccess: invalidateAll })}
                            >
                              <CheckCircle2 className="size-4" />
                              Tasdiqlash (Muammo emas)
                            </Button>
                          </div>
                        </div>
                      );
                    })()}
                  </CardContent>
                </Card>
              );
            })
          )}
          <Pager page={signalPage} next={signalPage * 20 < pendingSignals} change={setSignalPage} />
        </TabsContent>

        <TabsContent value="issues" className="space-y-3">
          {issuesQuery.isError ? (
            <EmptyState title="So‘rovlar yuklanmadi" />
          ) : issuesQuery.isLoading ? (
            <div className="flex justify-center py-12">
              <Spinner className="size-6 text-muted-foreground" />
            </div>
          ) : (issuesQuery.data?.items.length ?? 0) === 0 ? (
            <EmptyState
              title="Tasdiqlash kutilayotgan murojaatlar yo'q"
              hint="Kuzatuvchilar rad etishga so'rov yuborgan murojaatlar shu yerda ko'rinadi."
            />
          ) : (
            (issuesQuery.data?.items ?? []).map((issue) => {
              const districtName = issue.mahalla?.district.name;
              const mahallaName = issue.mahalla?.name;
              return (
                <Card key={issue.id}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/issues/${issue.id}`}
                          className="font-mono text-sm font-semibold text-primary hover:underline"
                        >
                          #{issue.publicNo}
                        </Link>
                        <Badge>{issue.category.name}</Badge>
                        {districtName || mahallaName ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="size-3.5" />
                            {[districtName, mahallaName].filter(Boolean).join(" / ")}
                          </span>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="size-3.5" />
                        <span>{fmtDateTime(issue.rejectRequestedAt ?? issue.createdAt)}</span>
                      </div>
                    </div>

                    <Link
                      href={`/issues/${issue.id}`}
                      className="block text-sm font-medium text-foreground hover:text-primary"
                    >
                      {issue.title}
                    </Link>

                    {issue.body ? (
                      <p className="whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground">
                        {issue.body}
                      </p>
                    ) : null}

                    {(() => {
                      const meta = (issue.sourceMeta ?? {}) as Record<string, unknown>;
                      const orig =
                        typeof meta.originalText === "string" && meta.originalText.trim().length > 0
                          ? meta.originalText
                          : null;
                      const isPriv =
                        issue.source === "signal" &&
                        (meta.isPrivateGroup === true ||
                          !(typeof meta.groupUsername === "string" && meta.groupUsername.trim().length > 0));
                      if (issue.source !== "signal" || !orig) return null;
                      return (
                        <div className="rounded-lg border border-border/70 bg-muted/40 p-3">
                          <div className="mb-1 flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                              Guruhdagi asl xabar
                            </span>
                            {isPriv ? (
                              <Badge className="gap-1 border border-border bg-background/80 text-[10px] font-normal text-muted-foreground">
                                Yopiq guruh
                              </Badge>
                            ) : null}
                          </div>
                          <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                            {orig}
                          </p>
                        </div>
                      );
                    })()}

                    <div className="rounded-lg border border-amber-300/80 bg-amber-50/70 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/30">
                      <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-semibold text-amber-900 dark:text-amber-200">
                        <User className="size-3.5" />
                        <span>
                          Rad etishni so'ragan:{" "}
                          {issue.rejectRequestedBy
                            ? `${issue.rejectRequestedBy.firstName} ${issue.rejectRequestedBy.lastName}`
                            : "—"}
                        </span>
                      </div>
                      <p className="text-xs leading-relaxed text-amber-950 dark:text-amber-100">
                        {issue.rejectRequestReason ?? "—"}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                      <Button asChild size="sm" variant="ghost">
                        <Link href={`/issues/${issue.id}`}>Batafsil</Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={approveReject.isPending || returnReject.isPending}
                        onClick={() => setReturnIssueTarget(issue)}
                      >
                        <RotateCcw className="size-4" />
                        Ishga qaytarish
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={approveReject.isPending || returnReject.isPending}
                        onClick={() => approveReject.mutate(issue.id, { onSuccess: invalidateAll })}
                      >
                        <CheckCircle2 className="size-4" />
                        Rad etishni tasdiqlash
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}
          <Pager page={issuePage} next={issuePage * 20 < pendingIssues} change={setIssuePage} />
        </TabsContent>
      </Tabs>

      <ReasonDialog
        open={Boolean(returnSignalTarget)}
        onClose={() => setReturnSignalTarget(null)}
        title="Signalni qaytarish (Yangi)"
        description="Signal qayta yangi holatiga tushiriladi va izohingiz saqlanadi."
        previewText={returnSignalTarget?.summary}
        label="Qaytarish sababi"
        placeholder="Nima uchun signal ko'rib chiqilishi kerakligini yozing..."
        minLength={5}
        submitLabel="Qaytarish"
        isSubmitting={returnDismiss.isPending}
        onSubmit={(note) => {
          if (!returnSignalTarget) return;
          returnDismiss.mutate(
            { id: returnSignalTarget.id, note },
            {
              onSuccess: () => {
                setReturnSignalTarget(null);
                invalidateAll();
              },
            },
          );
        }}
      />

      <ReasonDialog
        open={Boolean(returnIssueTarget)}
        onClose={() => setReturnIssueTarget(null)}
        title="Murojaatni ishga qaytarish"
        description="Rad etish so'rovi bekor qilinadi va ichki izoh sifatida saqlanadi."
        previewText={
          returnIssueTarget ? `#${returnIssueTarget.publicNo} — ${returnIssueTarget.title}` : undefined
        }
        label="Qaytarish izohi"
        placeholder="Ijrochiga qaytarish sababini yozing..."
        minLength={5}
        submitLabel="Ishga qaytarish"
        isSubmitting={returnReject.isPending}
        onSubmit={(note) => {
          if (!returnIssueTarget) return;
          returnReject.mutate(
            { id: returnIssueTarget.id, note },
            {
              onSuccess: () => {
                setReturnIssueTarget(null);
                invalidateAll();
              },
            },
          );
        }}
      />
    </div>
  );
}

function Pager({ page, next, change }: { page: number; next: boolean; change: (n: number) => void }) {
  if (page === 1 && !next) return null;
  return (
    <div className="flex items-center justify-center gap-4">
      <Button disabled={page === 1} variant="outline" onClick={() => change(page - 1)}>
        Oldingi
      </Button>
      <span>{page}</span>
      <Button disabled={!next} variant="outline" onClick={() => change(page + 1)}>
        Keyingi
      </Button>
    </div>
  );
}
