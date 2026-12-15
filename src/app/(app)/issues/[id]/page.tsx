"use client";

/**
 * MUROJAAT KARTASI.
 *
 * ⚠️ MANBA KO'RSATILADI va bu muhim: signaldan kelgan murojaatda
 * MUALLIF — biriktirgan XODIM, haqiqiy gap egasi esa guruhdagi
 * aholi. Operator bu farqni ko'rmasa, javobni noto'g'ri odamga
 * yo'llardi ("sizning murojaatingiz" deb o'z kasbdoshiga).
 *
 * ⚠️ `resolution` MATNI BOTGA KETADI (botdan kelgan murojaatda) va
 * forma buni AYTADI. Aks holda operator ichki eslatma yozib
 * qo'yardi — va u aholiga ketardi.
 */

import { ServiceIcon, OriginalMessage } from "@/shared/ui/queue";
import { MapPin, MessageCircle, Settings2, ChevronDown } from "lucide-react";
import { Mass } from "@/features/signals/mass";
import { Transfer } from "@/features/issues/operator-reviews";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  Film,
  ExternalLink,
  Layers,
  FileText,
  Lock,
  Pencil,
  Phone,
  RotateCcw,
  Send,
  XCircle,
} from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import {
  useAddComment,
  useAssignIssue,
  useIssue,
  useReopenIssue,
  useApproveIssueReject,
  useResolveIssue,
  useReturnReply,
  useReturnIssueReject,
  useUpdateIssueCategory,
  useUpdateIssueTerritory,
} from "@/features/issues/api";
import { useActiveCategories, useSendGroupReply } from "@/features/issues/api";
import { useDistricts, useMahallas } from "@/features/territory/api";
import { useAllUsers } from "@/features/users/api";
import { ApiError, fileUrl } from "@/shared/api/client";
import {
  DUE_SOURCE_LABELS,
  ISSUE_PRIORITY,
  ISSUE_STATUS,
  getIssueChannelDef,
  SIGNAL_KIND,
  SIGNAL_SEVERITY,
  URGENCY_LABELS,
} from "@/shared/config/labels";
import { formatDateTimeUz, formatDateUz, toInputDate } from "@/shared/lib/date";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input, Label, Textarea } from "@/shared/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { ReasonDialog } from "@/shared/ui/reason-dialog";
import { SearchableSelect, type SearchableOption } from "@/shared/ui/searchable-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { CardSkeleton, ErrorState, Spinner } from "@/shared/ui/states";
import { IssueDocument } from "@/widgets/issue-document/issue-document";
import { IssueLocationCard } from "@/widgets/issue-document/issue-location-card";

const NONE = "__none__";
const CLOSED = ["resolved", "rejected"];

export default function IssueDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { user, can } = useSession();
  const canAssign = can("issues.assign");

  const issue = useIssue(params.id);
  // ⚠️RUXSAT BO'LMASA XODIMLAR SO'RALMAYDI: `issues.assign` siz
  // ijrochi tanlash tugmasi ko'rinmaydi, ya'ni ro'yxat ham kerak
  // emas va 403 olib konsolni to'ldirmaydi.
  const users = useAllUsers(undefined, { enabled: canAssign });
  const activeUsers = (users.data?.items ?? []).filter((u) => !u.isArchived && u.isActive);

  const assign = useAssignIssue();
  const resolve = useResolveIssue();
  const approveReject = useApproveIssueReject();
  const returnReject = useReturnIssueReject();
  const returnReply = useReturnReply();
  const [returnDraft, setReturnDraft] = useState(false);
  const [editedDraft, setEditedDraft] = useState<string | null>(null);
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const isViewer = user?.role === "viewer";
  const isOperatorOrHigher = user?.role === "operator" || user?.role === "admin" || user?.role === "owner";
  const reopen = useReopenIssue();
  const addComment = useAddComment();
  const updateTerritory = useUpdateIssueTerritory();
  const updateCategory = useUpdateIssueCategory();
  const categories = useActiveCategories();
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [autoAssignCategory, setAutoAssignCategory] = useState(true);

  const [resolution, setResolution] = useState("");
  const [commentBody, setCommentBody] = useState("");

  const [editingTerritory, setEditingTerritory] = useState(false);
  const [territoryDistrictId, setTerritoryDistrictId] = useState("");
  const [territoryMahallaId, setTerritoryMahallaId] = useState("");
  const [autoAssignTerritory, setAutoAssignTerritory] = useState(true);

  const districts = useDistricts();
  const dataDistrictId = issue.data?.mahalla?.district.id ?? "";
  const userDistrictId = user?.scopeKind === "district" ? (user.districtId ?? "") : "";
  const effectiveDistrictId = territoryDistrictId || dataDistrictId || userDistrictId;
  const mahallas = useMahallas(effectiveDistrictId ? { districtId: effectiveDistrictId } : {});

  /**
   * KO'RINISH: ish kartasi yoki rasmiy hujjat.
   *
   * ⚠️ URL'GA YOZILMAYDI (`?view=document` emas): hujjat — VAQTINCHA
   * ko'rinish (ochdi, chop etdi, yopdi), holat emas. URL'da qolsa,
   * operator keyin o'sha havolani ochib, nega amal tugmalari
   * yo'qligini tushunmasdi.
   */
  const [isDocument, setDocument] = useState(false);
  const [confirmGroupReply, setConfirmGroupReply] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [brokenPhotos, setBrokenPhotos] = useState<Record<string, boolean>>({});
  const sendGroupReply = useSendGroupReply();

  if (issue.isLoading) return <CardSkeleton count={3} />;

  if (issue.isError) {
    return (
      <ErrorState
        message={issue.error instanceof ApiError ? issue.error.message : undefined}
        onRetry={() => void issue.refetch()}
      />
    );
  }

  const data = issue.data;
  if (!data) return null;

  /*
   * ⚠️ HUJJAT — ALMASHTIRADI, YONIGA QO'SHMAYDI: ikkisi birga
   * ko'rsatilsa, AYNI ma'lumot sahifada ikki marta turardi va
   * operator qaysi biri "haqiqiy" ekanini o'ylab qolardi. Chop
   * etishda esa ikkalasi ham qog'ozga tushardi.
   */
  if (isDocument) {
    return <IssueDocument data={data} onClose={() => setDocument(false)} />;
  }

  const status = ISSUE_STATUS[data.status];
  const priority = ISSUE_PRIORITY[data.priority];
  const source = getIssueChannelDef(data.source, data.channel);
  const isClosed = CLOSED.includes(data.status);
  const groupComment = data.source === "signal";
  const commentOnHold = groupComment && Boolean(data.replyDraft || data.rejectPending || data.operatorTask);
  const commentText = commentBody.trim();
  const commentDisabled = commentText.length < 2 || addComment.isPending;
  const saveComment = (isPublic: boolean) => {
    if (commentDisabled || (isPublic && (commentOnHold || commentText.length > 3500))) return;
    addComment.mutate({ id: data.id, body: commentText, isPublic }, { onSuccess: () => setCommentBody("") });
  };

  /** Signaldan kelgan murojaatning manba ma'lumoti. */
  const meta = data.sourceMeta ?? {};
  const messageLink = typeof meta.messageLink === "string" ? meta.messageLink : null;
  const groupTitle = typeof meta.groupTitle === "string" ? meta.groupTitle : null;
  const deletedInGroup = meta.deletedInGroup === true;
  const sentAt = typeof meta.sentAt === "string" ? meta.sentAt : (data.occurredAt ?? null);
  const senderName =
    typeof meta.senderName === "string" ? meta.senderName : (data.signal?.senderName ?? null);
  const senderUsername =
    typeof meta.senderUsername === "string"
      ? meta.senderUsername
      : (data.signal?.senderUsername ?? data.citizen?.username ?? null);
  const senderPhone =
    typeof meta.senderPhone === "string"
      ? meta.senderPhone
      : (data.signal?.senderPhone ?? data.citizen?.phone ?? null);
  const originalText =
    typeof meta.originalText === "string" ? meta.originalText : (data.signal?.originalText ?? null);
  const isPrivateGroup =
    meta.isPrivateGroup === true ||
    (typeof meta.groupUsername === "string" ? !meta.groupUsername : data.source === "signal");
  const visibleDistricts =
    user?.scopeKind === "district" && user.districtId
      ? (districts.data ?? []).filter((d) => d.id === user.districtId)
      : (districts.data ?? []);
  const isTerritoryPickerOpen = canAssign && (!data.mahalla || editingTerritory);

  /**
   * ⚠️ AI TAKLIFI IMZOLANGAN (`sourceMeta.ai`): server uni
   * `signed-ref` bilan tekshirib yozgan — mijoz soxta foiz yoza
   * olmaydi. Faqat `confidence`/`categoryId` ko'rsatiladi.
   */
  const aiRaw = meta.ai;
  const ai =
    aiRaw && typeof aiRaw === "object"
      ? (aiRaw as {
          confidence?: number;
          priority?: string;
          /** Matndan chiqqan shoshilinchlik darajasi — muddat TAVSIYASI. */
          urgency?: string;
          dueHours?: number;
        })
      : null;

  /**
   * ── AI MUDDAT TAVSIYASI ───────────────────────────────
   *
   * ⚠️ TAVSIYA, QAROR EMAS. Muddat yo'nalish SLA'si yoki MFY
   * qoidasidan chiqadi; AI matnni o'qib shoshilinchlik DARAJASINI
   * beradi va u panelda ALOHIDA ko'rinadi. Xodim bir bosishda
   * qo'llaydi.
   *
   * ⚠️ AVTOMATIK QO'LLANMAYDI va bu ataylab: matnni fuqaro yozadi
   * va "SHOSHILINCH!!!" deb yozgan har kim navbatni oldinga surib
   * yuborardi. Aynan shu sabab "ustuvorlikni AI taklifi
   * o'zgartirmaydi" doktrinasida yozilgan — muddat ham o'sha
   * qatorda.
   */
  const aiDueAt =
    ai?.dueHours && data ? new Date(new Date(data.createdAt).getTime() + ai.dueHours * 3_600_000) : null;

  /** ⚠️ TAVSIYA MAVJUD MUDDATDAN QISQAROQ bo'lgandagina ma'noli. */
  const aiDueDiffers =
    aiDueAt !== null && (!data?.dueAt || aiDueAt.getTime() < new Date(data.dueAt).getTime() - 3_600_000);

  const titleStart = data.title.replace(/(?:\.{3}|…)$/, "").trim();
  const derivedTitle = Boolean(titleStart) && data.body.trim().startsWith(titleStart);
  const canRespond =
    can("issues.resolve") &&
    !data.operatorTask &&
    !data.replyDraft &&
    (!isViewer || user?.assignedCategoryIds?.includes(data.category.id) || data.assignee?.id === user?.id);
  const showSidebar =
    !groupComment || Boolean((canAssign && !isClosed && !data.operatorTask) || groupTitle || data.signal);
  return (
    <div className="mx-auto max-w-6xl space-y-4 [overflow-wrap:anywhere]">
      {/*
        ⚠️ "HUJJAT" TUGMASI YUQORIDA, O'NG CHETDA: u sahifaning
        KO'RINISHINI almashtiradi, murojaatga amal qilmaydi — ya'ni
        pastdagi "Hal qilindi" / "Rad etish" tugmalari bilan bir
        joyda turishi mumkin emas. Aks holda operator hujjat
        chiqarmoqchi bo'lib, murojaatni yopib qo'yardi.
      */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" size="sm" onClick={() => router.back()}>
          <ArrowLeft className="size-4" />
          Orqaga
        </Button>

        <Button variant="outline" size="sm" onClick={() => setDocument(true)}>
          <FileText className="size-4" />
          Hujjat
        </Button>
      </div>

      <section className="overflow-hidden rounded-2xl border bg-card shadow-sm">
        <div className="flex flex-wrap items-center gap-2 border-b bg-muted/35 px-4 py-3 sm:px-5">
          <code className="mr-1 text-sm font-semibold text-foreground">{data.publicNo}</code>
          {data.signal?.kind === "complaint" && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
              <AlertTriangle className="size-4" />
              Shikoyat
            </span>
          )}
          <Badge className={status.className}>{status.label}</Badge>
          {data.priority !== "normal" && <Badge className={priority.className}>{priority.label}</Badge>}
          {!groupComment && !isClosed && data.dueAt && (
            <span
              className={
                Date.parse(data.dueAt) < Date.now()
                  ? "text-xs font-semibold text-destructive"
                  : "text-xs text-muted-foreground"
              }
            >
              {Date.parse(data.dueAt) < Date.now() ? "Muddati o‘tgan" : "Muddat"} ·{" "}
              {formatDateTimeUz(data.dueAt)}
            </span>
          )}
          <Badge className={source.className}>{source.label}</Badge>
          <time className="ml-auto text-xs tabular-nums text-muted-foreground">
            {formatDateTimeUz(groupComment && sentAt ? sentAt : data.createdAt)}
          </time>
          {data.rejectPending && !isClosed ? (
            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              <Clock className="mr-1 size-3" />
              Tasdiqlash kutilmoqda
            </Badge>
          ) : null}

          {/*
            ⚠️ SHUBHA BELGISI SARLAVHADA: xodim murojaatni
            O'QIGUNICHA bilishi kerak — aks holda u mazmunsiz
            matnni tushunishga urinib vaqt sarflardi.
          */}
          {data.isSuspicious ? (
            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
              <AlertTriangle className="mr-0.5 size-3" />
              Shubhali
            </Badge>
          ) : null}

          {data.duplicateOf ? (
            <Badge className="bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300">
              Takroriy
            </Badge>
          ) : null}
        </div>

        <div className="space-y-4 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-3">
            <ServiceIcon name={data.category.name} />
            <div className="min-w-0 flex-1">
              <h1 className="text-lg font-semibold leading-snug tracking-tight sm:text-xl">
                {derivedTitle ? data.category.name : data.title}
              </h1>
              {!derivedTitle && <p className="mt-1 text-sm font-medium text-primary">{data.category.name}</p>}
            </div>
            {groupComment && (
              <div className="flex w-full min-w-0 items-center gap-2 rounded-xl bg-muted/60 px-3 py-2 text-sm sm:w-auto">
                <MapPin className="size-4 shrink-0 text-primary" />
                <span className="text-muted-foreground">Hudud</span>
                <strong className="font-semibold">
                  {data.mahalla ? data.mahalla.name + ", " + data.mahalla.district.name : "Belgilanmagan"}
                </strong>
              </div>
            )}
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xs font-semibold text-muted-foreground">Murojaat mazmuni</h2>
            <p className="max-w-[92ch] whitespace-pre-wrap text-[15px] leading-relaxed">{data.body}</p>
          </div>
          {data.signal && data.mass && data.mass.messages > 1 ? (
            <Mass id={data.signal.id} mass={data.mass} />
          ) : groupComment && originalText ? (
            <OriginalMessage text={originalText} at={sentAt} author={senderName} />
          ) : null}
          {groupComment && (groupTitle || messageLink) && (
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              {isPrivateGroup && <Lock className="size-3.5" />}
              {groupTitle}
              {messageLink && !deletedInGroup && (
                <a
                  className="ml-auto inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                  href={messageLink}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink className="size-3.5" />
                  Telegramda ochish
                </a>
              )}
            </div>
          )}
        </div>
      </section>
      {data.operatorTask ? (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <strong>
            {data.operatorTask === "transfer"
              ? "O‘tkazish uchun operator tasdig‘i kutilmoqda"
              : "Fuqaro muammo davom etayotganini bildirdi"}
          </strong>
          {data.operatorTargetId && (
            <p>
              {data.category.name} → {categories.data?.find((c) => c.id === data.operatorTargetId)?.name}
            </p>
          )}
          <p className="mt-2 whitespace-pre-wrap break-words">{data.operatorReason}</p>
          {user?.role === "operator" && (
            <Link className="mt-2 inline-block font-semibold text-primary" href="/approvals?tab=reviews">
              So‘rovni ko‘rib chiqish →
            </Link>
          )}
        </div>
      ) : isViewer &&
        user?.scopeKind === "district" &&
        data.assignee?.id === user.id &&
        can("issues.resolve") &&
        !isClosed &&
        !data.rejectPending &&
        !data.replyDraft ? (
        <Transfer key={data.id} id={data.id} categoryId={data.category.id} />
      ) : null}
      {data.replyDraft && !isClosed && (
        <Card id="reply-review" className="mb-4 scroll-mt-20 border-amber-400">
          <CardHeader>
            <CardTitle>Guruhga javob · tasdiqlash kutilmoqda</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm">{data.replyReviewReason}</p>
            {isOperatorOrHigher && can("issues.resolve") ? (
              <>
                <Textarea
                  maxLength={4000}
                  value={editedDraft ?? data.replyDraft}
                  onChange={(e) => setEditedDraft(e.target.value)}
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    disabled={
                      resolve.isPending || returnReply.isPending || !(editedDraft ?? data.replyDraft).trim()
                    }
                    onClick={() =>
                      resolve.mutate(
                        {
                          id: data.id,
                          resolution: (editedDraft ?? data.replyDraft ?? "").trim(),
                          approveDraft: data.replyDraft!,
                        },
                        { onSuccess: () => setEditedDraft(null) },
                      )
                    }
                  >
                    Tasdiqlash va yuborish
                  </Button>
                  <Button
                    variant="outline"
                    disabled={resolve.isPending || returnReply.isPending}
                    onClick={() => setReturnDraft(true)}
                  >
                    Tuzatishga qaytarish
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Bir nechta tashkilotga yuborilgan bo‘lsa, javoblar jamlanib guruhga yuboriladi.
                </p>
              </>
            ) : (
              <p className="whitespace-pre-wrap">{data.replyDraft}</p>
            )}
          </CardContent>
        </Card>
      )}
      {data.rejectPending && !isClosed ? (
        <div className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/90 p-4 dark:border-amber-800 dark:bg-amber-950/30">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200">
            <Clock className="size-4" />
            <span>Rad etish so&apos;rovi — Tasdiqlash kutilmoqda</span>
          </div>
          <p className="text-xs text-amber-800/90 dark:text-amber-300">
            So&apos;ragan:{" "}
            <span className="font-medium">
              {data.rejectRequestedUser
                ? `${data.rejectRequestedUser.firstName} ${data.rejectRequestedUser.lastName}`
                : "Kuzatuvchi"}
            </span>
            {data.rejectRequestedAt ? ` · ${formatDateTimeUz(data.rejectRequestedAt)}` : ""}
          </p>
          {data.rejectRequestReason ? (
            <blockquote className="rounded-lg bg-background/80 p-3 text-sm leading-relaxed whitespace-pre-wrap">
              {data.rejectRequestReason}
            </blockquote>
          ) : null}
          {isOperatorOrHigher && can("issues.resolve") ? (
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <Button
                size="sm"
                variant="destructive"
                onClick={() => approveReject.mutate(data.id)}
                disabled={approveReject.isPending || returnReject.isPending}
              >
                {approveReject.isPending ? <Spinner /> : <CheckCircle2 className="size-4" />}
                Rad etishni tasdiqlash
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setReturnModalOpen(true)}
                disabled={approveReject.isPending || returnReject.isPending}
              >
                <RotateCcw className="size-4" />
                Ishga qaytarish
              </Button>
            </div>
          ) : (
            <p className="text-xs text-muted-foreground">Tuman operatori qarorini kutmoqda.</p>
          )}
        </div>
      ) : null}

      <div
        className={
          showSidebar ? "grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,31%)]" : "grid gap-4"
        }
      >
        <div className="min-w-0 space-y-4">
          {data.isSuspicious ? (
            <div className="mt-3 flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs dark:border-amber-900 dark:bg-amber-950/30">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-500" />
              <div className="space-y-0.5">
                <p className="font-medium text-amber-900 dark:text-amber-200">
                  Tizim shubha qildi: {data.suspicionReason ?? "sabab yozilmagan"}
                </p>
                <p className="text-amber-800 dark:text-amber-300/80">
                  Murojaat rad etilmagan. Matn mazmunsiz bo&apos;lsa, fuqaroga aniqlashtirish so&apos;rovi
                  yuboring yoki rad etish sababini yozib yoping.
                </p>
              </div>
            </div>
          ) : null}
          {/* ── Yopilgan javob ─────────────────────────────── */}
          {data.resolution ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  {data.status === "rejected" ? "Rad etish sababi" : "Javob"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <p className="whitespace-pre-wrap text-sm leading-relaxed">{data.resolution}</p>
                <p className="text-xs text-muted-foreground">
                  {data.reviewer ? `${data.reviewer.firstName} ${data.reviewer.lastName} · ` : ""}
                  {formatDateTimeUz(data.reviewedAt)}
                </p>
              </CardContent>
            </Card>
          ) : null}

          {/* ── Izohlar ─────────────────────────────────────── */}
          <Card id="comments" className="scroll-mt-20 border">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <MessageCircle className="size-5 text-primary" />
                Izohlar {data.comments.length > 0 ? `(${data.comments.length})` : ""}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {data.comments.length === 0 ? (
                <p className="text-sm text-muted-foreground">Hali izoh yo&apos;q.</p>
              ) : (
                <div className="space-y-3">
                  {data.comments.map((comment) => (
                    <div
                      id={"comment-" + comment.id}
                      key={comment.id}
                      className="scroll-mt-20 space-y-1.5 rounded-xl border-l-2 bg-muted/40 p-3 target:border-primary target:bg-primary/10"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          {/* ⚠️ FUQARO QO'SHIMCHASI bo'lsa `user` null. */}
                          {comment.replyToId
                            ? "Murojaatchi"
                            : comment.citizen
                              ? `${comment.citizen.firstName} ${comment.citizen.lastName ?? ""} (fuqaro)`.trim()
                              : comment.user
                                ? `${comment.user.firstName} ${comment.user.lastName}`
                                : "—"}
                        </span>
                        <span>{formatDateTimeUz(comment.createdAt)}</span>

                        {/*
                          ⚠️ OMMAVIY IZOH AJRATIB KO'RSATILADI: u
                          botdagi muallifga KETGAN va bu
                          qaytarilmaydi (izoh append-only).
                        */}
                        {comment.replyToId ? (
                          <Badge>
                            {comment.delivery === "privateReply" ? "Bot orqali javob" : "Guruhdagi javob"}
                          </Badge>
                        ) : comment.isPublic ? (
                          <Badge className="bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300">
                            {comment.delivery === "failed"
                              ? "Telegramga yetkazilmadi"
                              : comment.delivery === "group"
                                ? "Guruhga yuborildi"
                                : comment.delivery === "bot"
                                  ? "Botga yuborildi"
                                  : "Ochiq izoh"}
                          </Badge>
                        ) : (
                          <Badge className="gap-1 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                            <Lock className="size-2.5" />
                            Ichki
                          </Badge>
                        )}
                      </div>

                      {comment.replyToId && (
                        <blockquote className="line-clamp-3 whitespace-pre-wrap rounded-md bg-muted p-2 text-xs">
                          {data.comments.find((c) => c.id === comment.replyToId)?.body}
                        </blockquote>
                      )}
                      <p className="whitespace-pre-wrap break-words text-sm">{comment.body}</p>
                    </div>
                  ))}
                </div>
              )}

              {can("issues.comment") ? (
                <div className="space-y-2 border-t pt-4">
                  <Textarea
                    aria-label="Izoh"
                    placeholder="Savol, telefon raqami yoki manzilni so‘rang…"
                    value={commentBody}
                    onChange={(event) => setCommentBody(event.target.value)}
                    disabled={addComment.isPending}
                    maxLength={4000}
                  />
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {commentOnHold
                      ? "Operator qarorigacha faqat ichki izoh saqlash mumkin."
                      : commentText.length > 3500
                        ? "Yuborish uchun izohni 3500 belgigacha qisqartiring."
                        : groupComment
                          ? "Qo‘shimcha savol, telefon raqami va h.k. so‘rash mumkin. Guruhga yuborilsa, xabar guruhda javob bo‘lib chiqadi — foydalanuvchi unga yana javob yozishi mumkin."
                          : "Qo‘shimcha savol, telefon raqami va h.k. so‘rash mumkin. Yuborilgan izoh murojaatchiga boradi — u yana javob yozishi mumkin."}
                  </p>
                  <div className="flex flex-wrap items-center justify-end gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={commentDisabled}
                      onClick={() => saveComment(false)}
                    >
                      {addComment.isPending && !addComment.variables?.isPublic ? (
                        <Spinner />
                      ) : (
                        <Lock className="size-3.5" />
                      )}
                      Ichki izoh saqlash
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={commentDisabled || commentOnHold || commentText.length > 3500}
                      onClick={() => saveComment(true)}
                    >
                      {addComment.isPending && addComment.variables?.isPublic ? (
                        <Spinner />
                      ) : (
                        <Send className="size-3.5" />
                      )}
                      {groupComment ? "Guruhga yuborish" : "Murojaatchiga yuborish"}
                    </Button>
                  </div>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {/* ── Yopish ───────────────────────────────────────── */}
          {canRespond ? (
            <Card id="answer" className="scroll-mt-20 border border-primary/20">
              <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <CheckCircle2 className="size-5 text-primary" />
                  {isClosed ? "Qayta ochish" : "Yakuniy javob"}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {isClosed ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Qayta ochilganda javob matni tozalanadi — tarix izohlarda qoladi.
                    </p>
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => reopen.mutate(data.id)}
                      disabled={reopen.isPending}
                    >
                      {reopen.isPending ? <Spinner /> : <RotateCcw className="size-4" />}
                      Qayta ochish
                    </Button>
                  </>
                ) : (
                  <>
                    <Textarea
                      aria-label="Yakuniy javob"
                      className="min-h-28 leading-relaxed"
                      placeholder="Qanday ish bajarildi? Natijani aniq yozing…"
                      value={resolution}
                      onChange={(event) => setResolution(event.target.value)}
                      maxLength={4000}
                    />

                    <div className="flex items-start justify-between gap-3 text-xs leading-relaxed text-muted-foreground">
                      <p>
                        {groupComment
                          ? "Javob guruhga yuboriladi. Tekshiruv kerak bo‘lsa, avval hudud operatoriga boradi."
                          : data.source === "bot"
                            ? "Javob Telegram orqali yuboruvchiga yetkaziladi. Kamida 10 belgi."
                            : "Javob tizimda saqlanadi. Kamida 10 belgi."}
                      </p>
                      <span className="shrink-0 tabular-nums">{resolution.length} / 4000</span>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <Button
                        className="w-full"
                        disabled={
                          resolution.trim().length < (data.source === "signal" ? 1 : 10) || resolve.isPending
                        }
                        onClick={() =>
                          resolve.mutate(
                            { id: data.id, resolution: resolution.trim() },
                            { onSuccess: () => setResolution("") },
                          )
                        }
                      >
                        {resolve.isPending ? <Spinner /> : <CheckCircle2 className="size-4" />}
                        Hal qilindi
                      </Button>

                      <Button
                        variant="outline"
                        className="w-full"
                        disabled={Boolean(data.rejectPending) || resolve.isPending}
                        onClick={() => setRejectModalOpen(true)}
                      >
                        <XCircle className="size-4" />
                        {data.rejectPending ? "Tasdiqlash kutilmoqda" : "Rad etish"}
                      </Button>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          ) : null}
          {/* ── OMMAVIY HODISA ────────────────────── */}
          {/*
            ⚠️ NIMA UCHUN BU KARTA BOR: transformator o'chganda
            20 kishi "svet yo'q" deb yozadi va ularning har
            biriga alohida javob yozish kerak bo'lardi. Endi
            ular SHU murojaatga ulangan va u yopilganda javob
            HAMMASIGA ketadi.
          */}
          {data.duplicates.length > 0 ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">
                  Shu hodisa bo&apos;yicha yana {data.duplicates.length} murojaat
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Bu murojaatni yopganingizda javob ularning HAMMASIGA ketadi — alohida yozish kerak emas.
                </p>
              </CardHeader>
              <CardContent className="space-y-1.5">
                {data.duplicates.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link
                      href={`/issues/${item.id}`}
                      className="font-mono text-xs text-muted-foreground hover:text-primary"
                    >
                      {item.publicNo}
                    </Link>
                    <span className="min-w-0 flex-1 truncate text-xs">
                      {item.citizen ? `${item.citizen.firstName} ${item.citizen.lastName ?? ""}`.trim() : "—"}
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatDateTimeUz(item.createdAt)}
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          ) : null}

          {/*
            ⚠️ TAKRORIYDA ASOSIYSIGA HAVOLA: xodim bu murojaatga
            ALOHIDA javob yozib, keyin asosiysi yopilganda
            fuqaro IKKI javob olardi.
          */}
          {data.duplicateOf ? (
            <Card>
              <CardContent className="py-4 text-sm">
                <p className="text-muted-foreground">
                  Bu murojaat boshqasiga ulangan — u bilan BIRGA yopiladi. Javobni asosiy murojaatda yozing:
                </p>
                <Link
                  href={`/issues/${data.duplicateOf.id}`}
                  className="mt-1 inline-flex items-center gap-2 font-medium hover:text-primary"
                >
                  <code className="text-xs">{data.duplicateOf.publicNo}</code>
                  {data.duplicateOf.title}
                </Link>
              </CardContent>
            </Card>
          ) : null}

          {/* ── Ilovadan kelgan dalil (surat/video) ─────────── */}
          {data.attachments.length > 0
            ? (() => {
                const fmtSize = (bytes: number) =>
                  bytes >= 1024 * 1024
                    ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
                    : `${Math.max(1, Math.round(bytes / 1024))} KB`;
                const photos = data.attachments.filter((f) => f.kind === "photo" && Boolean(fileUrl(f.path)));
                const videos = data.attachments.filter((f) => f.kind === "video" && Boolean(fileUrl(f.path)));
                const others = data.attachments.filter(
                  (f) => f.kind !== "photo" && f.kind !== "video" && Boolean(fileUrl(f.path)),
                );
                const activePhoto =
                  lightboxIndex !== null && lightboxIndex >= 0 && lightboxIndex < photos.length
                    ? photos[lightboxIndex]
                    : null;
                const activePhotoUrl = activePhoto ? fileUrl(activePhoto.path) : null;

                return (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Ilovalar ({data.attachments.length})</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        {photos.length > 0 ? (
                          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                            {photos.map((file, idx) => {
                              const url = fileUrl(file.path);
                              if (!url) return null;
                              const isBroken = Boolean(brokenPhotos[file.id]);
                              if (isBroken) {
                                return (
                                  <div
                                    key={file.id}
                                    className="flex flex-col justify-between rounded-lg border bg-muted/30 p-3 text-xs"
                                  >
                                    <div className="space-y-1">
                                      <FileText className="size-5 text-muted-foreground" />
                                      <p
                                        className="truncate font-medium"
                                        title={file.originalName ?? "Surat"}
                                      >
                                        {file.originalName ?? "Surat"}
                                      </p>
                                      <p className="text-muted-foreground">{fmtSize(file.size)}</p>
                                    </div>
                                    <a
                                      href={url}
                                      download={file.originalName ?? undefined}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="mt-2 inline-flex items-center gap-1 font-medium text-primary hover:underline"
                                    >
                                      <Download className="size-3.5" />
                                      Yuklab olish
                                    </a>
                                  </div>
                                );
                              }
                              return (
                                <button
                                  key={file.id}
                                  type="button"
                                  onClick={() => setLightboxIndex(idx)}
                                  className="group relative overflow-hidden rounded-lg border bg-muted/20 text-left focus:outline-none focus:ring-2 focus:ring-primary"
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={url}
                                    alt={file.originalName ?? `Surat ${idx + 1}`}
                                    onError={() => setBrokenPhotos((prev) => ({ ...prev, [file.id]: true }))}
                                    className="aspect-square w-full object-cover transition group-hover:scale-[1.02]"
                                  />
                                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/65 to-transparent px-2 py-1 text-[11px] text-white opacity-0 transition group-hover:opacity-100">
                                    {fmtSize(file.size)}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        ) : null}

                        {videos.length > 0 ? (
                          <div className="space-y-3">
                            {videos.map((file, idx) => {
                              const url = fileUrl(file.path);
                              if (!url) return null;
                              return (
                                <div key={file.id} className="overflow-hidden rounded-lg border bg-muted/20">
                                  <video
                                    src={url}
                                    controls
                                    playsInline
                                    preload="metadata"
                                    className="w-full max-h-80 rounded-t-md bg-black"
                                  />
                                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs">
                                    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                                      <Film className="size-3.5" />
                                      <span className="truncate font-medium text-foreground">
                                        {file.originalName ?? `Video ${idx + 1}`}
                                      </span>
                                      <span>· {fmtSize(file.size)}</span>
                                    </span>
                                    <a
                                      href={url}
                                      download={file.originalName ?? undefined}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                                    >
                                      <Download className="size-3.5" />
                                      Yuklab olish
                                    </a>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}

                        {others.length > 0 ? (
                          <div className="space-y-2">
                            {others.map((file) => {
                              const url = fileUrl(file.path);
                              if (!url) return null;
                              return (
                                <div
                                  key={file.id}
                                  className="flex items-center justify-between gap-3 rounded-lg border px-3 py-2 text-xs"
                                >
                                  <span className="inline-flex min-w-0 items-center gap-2">
                                    <FileText className="size-4 shrink-0 text-muted-foreground" />
                                    <span className="truncate font-medium">
                                      {file.originalName ?? "Biriktirilgan fayl"}
                                    </span>
                                    <span className="shrink-0 text-muted-foreground">
                                      {fmtSize(file.size)}
                                    </span>
                                  </span>
                                  <a
                                    href={url}
                                    download={file.originalName ?? undefined}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex shrink-0 items-center gap-1 font-medium text-primary hover:underline"
                                  >
                                    <Download className="size-3.5" />
                                    Yuklab olish
                                  </a>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}
                      </CardContent>
                    </Card>

                    <Dialog
                      open={Boolean(activePhoto && activePhotoUrl)}
                      onOpenChange={(open) => {
                        if (!open) setLightboxIndex(null);
                      }}
                    >
                      <DialogContent className="sm:max-w-4xl">
                        <DialogHeader>
                          <DialogTitle className="flex items-center justify-between gap-2 pr-6 text-sm">
                            <span className="truncate">{activePhoto?.originalName ?? "Surat"}</span>
                            {lightboxIndex !== null ? (
                              <span className="shrink-0 text-xs font-normal text-muted-foreground">
                                {lightboxIndex + 1} / {photos.length}
                              </span>
                            ) : null}
                          </DialogTitle>
                        </DialogHeader>
                        {activePhoto && activePhotoUrl ? (
                          <div className="flex items-center justify-center rounded-lg bg-muted/30 p-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={activePhotoUrl}
                              alt={activePhoto.originalName ?? "Surat"}
                              className="max-h-[75vh] w-auto max-w-full rounded object-contain"
                            />
                          </div>
                        ) : null}
                        <DialogFooter className="flex-row items-center justify-between gap-2 sm:justify-between">
                          <div className="flex items-center gap-2">
                            {photos.length > 1 && lightboxIndex !== null ? (
                              <>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() =>
                                    setLightboxIndex((lightboxIndex - 1 + photos.length) % photos.length)
                                  }
                                >
                                  <ChevronLeft className="size-4" />
                                  Oldingi
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={() => setLightboxIndex((lightboxIndex + 1) % photos.length)}
                                >
                                  Keyingi
                                  <ChevronRight className="size-4" />
                                </Button>
                              </>
                            ) : null}
                          </div>
                          {activePhotoUrl ? (
                            <a
                              href={activePhotoUrl}
                              download={activePhoto?.originalName ?? undefined}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-xs font-medium text-primary-foreground hover:bg-primary/90"
                            >
                              <Download className="size-3.5" />
                              Yuklab olish
                            </a>
                          ) : null}
                        </DialogFooter>
                      </DialogContent>
                    </Dialog>
                  </>
                );
              })()
            : null}

          {/*
            ── Joylashuv (xarita) ──────────────────────────────

            ⚠️ MANBAGA BOG'LIQ EMAS, KOORDINATAGA BOG'LIQ: karta
            `lat`/`lng` bo'lsa ko'rinadi (tekshiruv kartaning
            O'ZIDA). `source === "mobile"` sharti qo'yilsa, kelajakda
            boshqa yo'l bilan joy biriktirilganda xarita jim
            yo'qolardi.
          */}
          <IssueLocationCard data={data} />

          {/* ── Ilovadan kelgan murojaat tafsiloti ──────────── */}
          {data.source === "mobile" ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ilova ma&apos;lumotlari</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {/*
                  ⚠️ FUQARO VA TELEFON BU YERDAN OLIB TASHLANDI —
                  ular endi "Ma'lumot" kartasida, havola bilan. Sabab:
                  bu karta FAQAT `source === "mobile"` da ko'rinadi,
                  ya'ni botdan kelgan murojaatda yuboruvchi umuman
                  ko'rinmasdi. Ikki joyda ko'rsatish esa "qaysi birini
                  o'qiyman" degan savol tug'dirardi.
                */}
                {/*
                  ⚠️ MANZIL VA KOORDINATA BU YERDAN OLIB TASHLANDI —
                  ular endi "Joylashuv" kartasida, XARITA bilan
                  birga. Ikki joyda turganda, operator qaysi birini
                  o'qishini bilmasdi va bittasi yangilanmay qolardi.
                */}
                {data.occurredAt ? (
                  <Row label="Sodir bo'lgan" value={formatDateTimeUz(data.occurredAt)} />
                ) : null}

                {/* ⚠️ FUQARO BAYROQLARI — TAXMIN: ustuvorlikni
                    o'zgartirmaydi, faqat ko'rsatiladi (CLAUDE.md). */}
                {data.isHazard || data.isLongStanding || data.isRepeatAppeal ? (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {data.isHazard ? (
                      <Badge className="bg-destructive/10 text-destructive">Xavfli</Badge>
                    ) : null}
                    {data.isLongStanding ? (
                      <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                        Uzoqdan davom etmoqda
                      </Badge>
                    ) : null}
                    {data.isRepeatAppeal ? (
                      <Badge className="bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300">
                        Takroriy
                      </Badge>
                    ) : null}
                  </div>
                ) : null}

                {ai && typeof ai.confidence === "number" ? (
                  <p className="pt-1 text-xs text-muted-foreground">
                    AI yo&apos;nalishni {ai.confidence}% ishonch bilan taklif qilgan
                    {ai.priority ? ` (${ai.priority})` : ""}.
                  </p>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {/* ── Birgalikdagi mas'ul tashkilotlar ──────────── */}
          {data.source === "signal" &&
          ((data.siblingIssues?.length ?? 0) > 1 || (data.openSiblingSignals?.length ?? 0) > 0)
            ? (() => {
                const sibIssues = data.siblingIssues ?? [];
                const openSigs = data.openSiblingSignals ?? [];
                const replySentAt =
                  data.groupReplySentAt ??
                  sibIssues.find((s) => s.groupReplySentAt)?.groupReplySentAt ??
                  null;
                const hasResolved =
                  data.status === "resolved" || sibIssues.some((s) => s.status === "resolved");
                const canForceSend =
                  !replySentAt && hasResolved && user?.role !== "viewer" && can("issues.resolve");

                return (
                  <Card>
                    <CardHeader className="pb-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <CardTitle className="flex items-center gap-2 text-sm">
                          <Layers className="size-4 text-primary" />
                          Birgalikdagi mas&apos;ul tashkilotlar
                        </CardTitle>
                        {replySentAt ? (
                          <Badge className="bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                            Guruhga umumiy javob yuborilgan · {formatDateTimeUz(replySentAt)}
                          </Badge>
                        ) : null}
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div className="space-y-2">
                        {sibIssues.map((sib) => {
                          const isCurrent = sib.id === data.id;
                          const statusBadge =
                            sib.status === "resolved"
                              ? {
                                  label: "Hal qilindi",
                                  cls: "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200",
                                }
                              : sib.status === "rejected"
                                ? {
                                    label: "Rad etildi",
                                    cls: "bg-stone-100 text-stone-700 dark:bg-zinc-800 dark:text-zinc-300",
                                  }
                                : {
                                    label: "Aktiv",
                                    cls: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
                                  };
                          return (
                            <div
                              key={sib.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/80 bg-secondary/30 px-3 py-2 text-sm"
                            >
                              <div className="min-w-0">
                                <Link
                                  href={`/issues/${sib.id}`}
                                  className="font-medium text-foreground hover:text-primary hover:underline"
                                >
                                  {sib.organizationName || sib.categoryName}
                                </Link>
                                <p className="text-xs text-muted-foreground">
                                  {sib.categoryName} · {sib.publicNo}
                                  {isCurrent ? " (joriy)" : ""}
                                </p>
                              </div>
                              <Badge className={statusBadge.cls}>{statusBadge.label}</Badge>
                            </div>
                          );
                        })}

                        {openSigs.map((sig) => (
                          <div
                            key={sig.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-dashed border-amber-400/60 bg-amber-50/40 px-3 py-2 text-sm dark:bg-amber-950/20"
                          >
                            <div className="min-w-0">
                              <p className="font-medium">{sig.categoryName ?? "Yo'nalish aniqlanmagan"}</p>
                              <p className="text-xs text-muted-foreground">
                                Hali murojaatga aylantirilmagan signal
                              </p>
                            </div>
                            <Badge className="bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200">
                              Signal ochiq
                            </Badge>
                          </div>
                        ))}
                      </div>

                      {!replySentAt && hasResolved ? (
                        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300/70 bg-amber-50/70 px-3 py-2.5 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200">
                          <p className="leading-relaxed">
                            Javob saqlandi — boshqa mas&apos;ul tashkilot(lar) javobi kutilmoqda. Barchasi
                            yopilgach guruhga yagona umumiy javob yuboriladi.
                          </p>
                          {canForceSend ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              className="shrink-0"
                              disabled={sendGroupReply.isPending}
                              onClick={() => setConfirmGroupReply(true)}
                            >
                              Hozir yuborish
                            </Button>
                          ) : null}
                        </div>
                      ) : null}

                      <Dialog
                        open={confirmGroupReply}
                        onOpenChange={(open) => {
                          if (!open && !sendGroupReply.isPending) {
                            setConfirmGroupReply(false);
                          }
                        }}
                      >
                        <DialogContent className="sm:max-w-md">
                          <DialogHeader>
                            <DialogTitle>Guruhga umumiy javobni hozir yuborish</DialogTitle>
                            <DialogDescription>
                              Boshqa mas&apos;ul tashkilotlar hali yakunlamagan bo&apos;lsa ham, tayyor
                              javoblar asosida Telegram guruhiga umumiy javob yuborilsinmi?
                            </DialogDescription>
                          </DialogHeader>
                          <DialogFooter>
                            <Button
                              type="button"
                              variant="outline"
                              disabled={sendGroupReply.isPending}
                              onClick={() => setConfirmGroupReply(false)}
                            >
                              Bekor qilish
                            </Button>
                            <Button
                              type="button"
                              disabled={sendGroupReply.isPending}
                              onClick={() => {
                                sendGroupReply.mutate(data.id, {
                                  onSuccess: () => setConfirmGroupReply(false),
                                });
                              }}
                            >
                              {sendGroupReply.isPending ? "Yuborilmoqda..." : "Hozir yuborish"}
                            </Button>
                          </DialogFooter>
                        </DialogContent>
                      </Dialog>
                    </CardContent>
                  </Card>
                );
              })()
            : null}
        </div>

        <aside className="min-w-0 space-y-4">
          {(!groupComment || (!data.mahalla && canAssign && !data.operatorTask)) && (
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Ma&apos;lumot</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <Row
                  label="Hudud"
                  value={
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <span>
                        {data.mahalla
                          ? `${data.mahalla.name}, ${data.mahalla.district.name}`
                          : "Belgilanmagan"}
                      </span>
                      {canAssign && !data.operatorTask && data.mahalla && !editingTerritory ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-6 px-2 text-xs"
                          onClick={() => {
                            setTerritoryDistrictId(data.mahalla?.district.id ?? "");
                            setTerritoryMahallaId(data.mahalla?.id ?? "");
                            setAutoAssignTerritory(!data.assignee);
                            setEditingTerritory(true);
                          }}
                        >
                          <Pencil className="size-3" />
                          Tahrirlash
                        </Button>
                      ) : null}
                    </div>
                  }
                />

                {isTerritoryPickerOpen ? (
                  <div className="space-y-2 rounded-lg border bg-muted/30 p-3">
                    <p className="text-xs font-medium text-muted-foreground">Hududni biriktirish</p>
                    <div className="space-y-2">
                      <Select
                        value={effectiveDistrictId}
                        onValueChange={(value) => {
                          setTerritoryDistrictId(value);
                          setTerritoryMahallaId("");
                        }}
                      >
                        <SelectTrigger className="h-8 w-full text-xs">
                          <SelectValue placeholder="Tuman tanlang" />
                        </SelectTrigger>
                        <SelectContent>
                          {visibleDistricts.map((district) => (
                            <SelectItem key={district.id} value={district.id}>
                              {district.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <Select
                        value={territoryMahallaId}
                        onValueChange={setTerritoryMahallaId}
                        disabled={!effectiveDistrictId}
                      >
                        <SelectTrigger className="h-8 w-full text-xs">
                          <SelectValue
                            placeholder={effectiveDistrictId ? "MFY tanlang" : "Avval tumanni tanlang"}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {(mahallas.data ?? []).map((mahalla) => (
                            <SelectItem key={mahalla.id} value={mahalla.id}>
                              {mahalla.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                        <input
                          type="checkbox"
                          checked={autoAssignTerritory}
                          onChange={(event) => setAutoAssignTerritory(event.target.checked)}
                          className="size-3.5 rounded border-input accent-primary"
                        />
                        <span>Ijrochini avtomatik biriktirish</span>
                      </label>

                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          size="sm"
                          className="h-8 flex-1 text-xs"
                          disabled={!territoryMahallaId || updateTerritory.isPending}
                          onClick={() =>
                            updateTerritory.mutate(
                              {
                                id: data.id,
                                mahallaId: territoryMahallaId,
                                autoAssign: autoAssignTerritory,
                              },
                              { onSuccess: () => setEditingTerritory(false) },
                            )
                          }
                        >
                          {updateTerritory.isPending ? <Spinner /> : "Saqlash"}
                        </Button>
                        {editingTerritory ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            className="h-8 text-xs"
                            onClick={() => setEditingTerritory(false)}
                          >
                            Bekor qilish
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}

                {!groupComment && (
                  <>
                    {/* ⚠️ RAIS MA'LUMOTI: muammo bo'yicha kim bilan
                  gaplashish kerakligi darhol ko'rinishi uchun. */}
                    {data.mahalla?.chairmanName ? (
                      <Row
                        label="MFY raisi"
                        value={`${data.mahalla.chairmanName}${
                          data.mahalla.chairmanPhone ? ` · ${data.mahalla.chairmanPhone}` : ""
                        }`}
                      />
                    ) : null}

                    {/*
                ── YUBORGAN ──────────────────────────────────

                ⚠️ FUQARO ISMI — HAVOLA, oddiy matn emas: operator
                "bu odam yana nima yozgan, bloklanganmi, nechta
                murojaati bor" degan savolga javobni FUQARO
                sahifasidan oladi. Avval ism shunchaki matn edi va
                uni qidirish uchun Fuqarolar bo'limiga o'tib, nomini
                qo'lda yozish kerak bo'lardi — bir xil ismlar esa
                ko'p.

                ⚠️ XODIM (`author`) UCHUN HAVOLA YO'Q: panelda xodim
                sahifasi yo'q va bo'lishi ham shart emas — u
                "Adminlar" ro'yxatida.
              */}
                    <Row
                      label="Yuborgan"
                      value={
                        // ⚠️ MOBIL MUROJAATDA MUALLIF — FUQARO (`author` null).
                        data.citizen ? (
                          <Link
                            href={`/citizens/${data.citizen.id}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {`${data.citizen.firstName} ${data.citizen.lastName ?? ""}`.trim()}
                          </Link>
                        ) : data.author ? (
                          `${data.author.firstName} ${data.author.lastName}`
                        ) : (
                          "—"
                        )
                      }
                    />

                    {/*
                ⚠️ TELEFON SHU YERDA, "Ilova ma'lumotlari" KARTASIDA
                EMAS: u karta FAQAT `source === "mobile"` da
                ko'rinadi, ya'ni botdan kelgan murojaatda raqam
                umuman ko'rinmasdi — holbuki xodimga aynan o'sha
                kerak. Telefon endi majburiy (`Settings.requirePhone`)
                va u murojaatning ASOSIY ma'lumotlaridan biri.

                ⚠️ `tel:` HAVOLASI: panel ko'pincha telefonli
                kompyuterda ochiladi va bir bosishda qo'ng'iroq
                qilish operatorning ishini tezlashtiradi.
              */}
                    {data.citizen?.phone ? (
                      <Row
                        label="Telefon"
                        value={
                          <a
                            href={`tel:${data.citizen.phone}`}
                            className="font-medium text-primary hover:underline"
                          >
                            {data.citizen.phone}
                          </a>
                        }
                      />
                    ) : data.citizen ? (
                      <Row label="Telefon" value="Ko'rsatilmagan" />
                    ) : null}

                    {/*
                ── MUDDAT VA UNING MANBASI ──────────────────────

                ⚠️ SANA YOLG'IZ TURGANDA U "TIZIM O'YLAB TOPGAN" dek
                ko'rinardi: qayerdan kelgani (yo'nalish SLA'simi,
                MFY qoidasimi, odam qo'yganmi) hech qayerda
                yozilmasdi — va kech qolganda ham sababini hech kim
                izlamasdi.
              */}
                    {data.dueAt ? (
                      <Row
                        label="Muddat"
                        value={
                          <span>
                            {formatDateUz(data.dueAt)}
                            {data.dueSource ? (
                              <span className="block text-xs font-normal text-muted-foreground">
                                {DUE_SOURCE_LABELS[data.dueSource] ?? data.dueSource}
                              </span>
                            ) : null}
                          </span>
                        }
                      />
                    ) : null}
                  </>
                )}
              </CardContent>
            </Card>
          )}
          {/* ── Ijrochi ──────────────────────────────────────── */}
          {can("issues.assign") && !data.operatorTask && !isClosed ? (
            <details className="group rounded-2xl border bg-card shadow-sm">
              <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-sm font-semibold">
                <Settings2 className="size-4 text-primary" />
                Ijrochi va yo‘nalish
                <ChevronDown className="ml-auto size-4 group-open:rotate-180" />
              </summary>
              <CardContent className="space-y-3">
                {(() => {
                  const opts: SearchableOption[] = [];
                  if (data.assignee && !activeUsers.some((u) => u.id === data.assignee?.id)) {
                    opts.push({
                      value: data.assignee.id,
                      label: `${data.assignee.firstName} ${data.assignee.lastName}`,
                    });
                  }
                  for (const u of activeUsers) {
                    const hint = [u.district?.name, u.username ? `@${u.username}` : null]
                      .filter(Boolean)
                      .join(" · ");
                    opts.push({
                      value: u.id,
                      label: `${u.firstName} ${u.lastName}`,
                      hint: hint || undefined,
                    });
                  }
                  return (
                    <SearchableSelect
                      value={data.assignee?.id ?? null}
                      onValueChange={(value) =>
                        assign.mutate({
                          id: data.id,
                          assigneeId: value,
                        })
                      }
                      options={opts}
                      placeholder="Ijrochini tanlang..."
                      clearLabel="— Tayinlanmagan —"
                      searchPlaceholder="Ism, familiya yoki login bo'yicha qidirish..."
                      emptyLabel="Xodim topilmadi"
                      disabled={assign.isPending}
                    />
                  );
                })()}

                {user?.role !== "viewer" ? (
                  <div className="space-y-2 border-t pt-3">
                    <Label htmlFor="issue-category">Yo&apos;nalish</Label>
                    <Select
                      value={selectedCategoryId || data.category.id}
                      onValueChange={setSelectedCategoryId}
                      disabled={updateCategory.isPending}
                    >
                      <SelectTrigger id="issue-category">
                        <SelectValue placeholder="Yo'nalish tanlang" />
                      </SelectTrigger>
                      <SelectContent>
                        {data.category && !(categories.data ?? []).some((c) => c.id === data.category.id) ? (
                          <SelectItem value={data.category.id}>{data.category.name}</SelectItem>
                        ) : null}
                        {(categories.data ?? []).map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {c.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <label className="flex cursor-pointer items-center gap-2 text-xs text-muted-foreground">
                      <input
                        type="checkbox"
                        className="size-3.5 rounded border"
                        checked={autoAssignCategory}
                        onChange={(e) => setAutoAssignCategory(e.target.checked)}
                      />
                      Ijrochini avtomatik almashtirish
                    </label>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="w-full"
                      disabled={
                        updateCategory.isPending ||
                        !selectedCategoryId ||
                        selectedCategoryId === data.category.id
                      }
                      onClick={() =>
                        updateCategory.mutate(
                          {
                            id: data.id,
                            categoryId: selectedCategoryId,
                            autoAssign: autoAssignCategory,
                          },
                          {
                            onSuccess: () => setSelectedCategoryId(""),
                          },
                        )
                      }
                    >
                      {updateCategory.isPending ? "Saqlanmoqda..." : "Yo'nalishni saqlash"}
                    </Button>
                  </div>
                ) : null}

                {!groupComment && (
                  <div className="space-y-1.5">
                    <Label htmlFor="due">Muddat</Label>
                    <Input
                      id="due"
                      type="date"
                      defaultValue={toInputDate(data.dueAt)}
                      onChange={(event) =>
                        assign.mutate({
                          id: data.id,
                          assigneeId: data.assignee?.id ?? null,
                          // ⚠️ BO'SH QIYMAT `null` SIFATIDA ketadi:
                          // `""` serverda `@IsISO8601` da yiqilardi.
                          dueAt: event.target.value ? new Date(event.target.value).toISOString() : null,
                        })
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      Muddat — mo&apos;ljal. Tizim u o&apos;tganda avtomatik hech narsa qilmaydi.
                      {data.dueSource ? (
                        <>
                          {" "}
                          Hozirgi qiymat:{" "}
                          <strong>{DUE_SOURCE_LABELS[data.dueSource] ?? data.dueSource}</strong>.
                        </>
                      ) : null}
                    </p>

                    {/*
                    ── AI TAVSIYASI ────────────────────────────

                    ⚠️ TUGMA, AVTOMATIK QO'LLASH EMAS. Matnni FUQARO
                    yozadi va "SHOSHILINCH!!!" deb yozgan har kim
                    navbatni oldinga surib yuborardi. Doktrina
                    ("ustuvorlikni AI taklifi o'zgartirmaydi")
                    muddatga ham tegishli — qaror ODAMDA qoladi.

                    ⚠️ FAQAT MUDDATNI QISQARTIRADIGAN TAVSIYA
                    KO'RSATILADI: uzaytirish tavsiyasi xodimga
                    "kechiksa ham bo'ladi" degan signal berardi.
                  */}
                    {ai?.urgency && aiDueAt && aiDueDiffers ? (
                      <div className="rounded-lg border border-dashed p-2.5">
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <span className="text-muted-foreground">AI tahlili:</span>
                          <Badge
                            className={
                              URGENCY_LABELS[ai.urgency]?.className ??
                              "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300"
                            }
                          >
                            {URGENCY_LABELS[ai.urgency]?.label ?? ai.urgency}
                          </Badge>
                          <span className="text-muted-foreground">— {ai.dueHours} soat</span>
                        </div>

                        <Button
                          variant="outline"
                          size="sm"
                          className="mt-2 w-full"
                          disabled={assign.isPending}
                          onClick={() =>
                            assign.mutate({
                              id: data.id,
                              assigneeId: data.assignee?.id ?? null,
                              dueAt: aiDueAt.toISOString(),
                            })
                          }
                        >
                          {formatDateUz(aiDueAt.toISOString())} ga qo&apos;yish
                        </Button>
                      </div>
                    ) : null}
                  </div>
                )}
              </CardContent>
            </details>
          ) : null}
          {/* ── Manba (signaldan kelgan bo'lsa) ─────────────── */}
          {data.signal || groupTitle ? (
            <details className="group rounded-2xl border bg-card shadow-sm">
              <summary className="flex cursor-pointer list-none items-center gap-2 p-4 text-sm font-semibold">
                <Send className="size-4 text-primary" />
                Telegram ma’lumotlari <ChevronDown className="ml-auto size-4 group-open:rotate-180" />
              </summary>
              <CardContent className="space-y-2 text-sm">
                {/*
                  ⚠️ BU QISM NIMA UCHUN BOR: signaldan kelgan
                  murojaatda MUALLIF — biriktirgan xodim, haqiqiy
                  gap egasi esa guruhdagi aholi. Bu ajratish
                  ko'rsatilmasa, javob noto'g'ri odamga yo'llanardi.
                */}
                {data.source === "signal" && sentAt ? (
                  <Row label="Guruhda yozilgan" value={formatDateTimeUz(sentAt)} />
                ) : null}
                {data.source === "signal" ? (
                  <Row label="Murojaatga aylantirilgan" value={formatDateTimeUz(data.createdAt)} />
                ) : null}
                {groupTitle ? (
                  <Row
                    label="Guruh"
                    value={
                      <span className="inline-flex flex-wrap items-center gap-1.5">
                        <span>{groupTitle}</span>
                        {isPrivateGroup ? (
                          <Badge
                            className="gap-1 border border-border bg-muted/40 text-[11px] font-normal text-muted-foreground"
                            title="t.me/c havolalari faqat shu yopiq guruh a'zolari uchun ochiladi; asl xabar matni saqlangan"
                          >
                            <Lock className="size-3" />
                            Yopiq guruh
                          </Badge>
                        ) : null}
                        {deletedInGroup ? (
                          <Badge
                            className="gap-1 border border-amber-500/30 bg-amber-500/10 text-[11px] font-normal text-amber-700 dark:text-amber-400"
                            title="Asl xabar Telegram guruhidan o'chirilgan; saqlangan matn shu yerda ko'rinadi"
                          >
                            Xabar guruhdan o&apos;chirilgan
                          </Badge>
                        ) : null}
                      </span>
                    }
                  />
                ) : null}
                {senderName ? <Row label="Guruhda yozgan" value={senderName} /> : null}
                {senderUsername ? (
                  <Row
                    label="Telegram"
                    value={
                      <a
                        href={`https://t.me/${senderUsername}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-primary hover:underline"
                      >
                        @{senderUsername}
                      </a>
                    }
                  />
                ) : null}
                {senderPhone ? (
                  <Row
                    label="Muallif telefoni"
                    value={
                      <a
                        href={`tel:${senderPhone}`}
                        className="inline-flex items-center gap-1 font-medium text-emerald-700 hover:underline dark:text-emerald-300"
                      >
                        <Phone className="size-3.5" />
                        {senderPhone}
                      </a>
                    }
                  />
                ) : null}

                {data.signal ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Badge className={SIGNAL_KIND[data.signal.kind].className}>
                      {SIGNAL_KIND[data.signal.kind].label}
                    </Badge>
                    <Badge className={SIGNAL_SEVERITY[data.signal.severity].className}>
                      AI bahosi: {SIGNAL_SEVERITY[data.signal.severity].label}
                    </Badge>
                  </div>
                ) : null}

                {messageLink ? (
                  <Button variant="outline" size="sm" asChild className="mt-1">
                    <a href={messageLink} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="size-3.5" />
                      Telegramdagi xabarni ochish
                    </a>
                  </Button>
                ) : null}
              </CardContent>
            </details>
          ) : null}
        </aside>
      </div>

      <ReasonDialog
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title={isViewer ? "Rad etish so'rovini yuborish" : "Murojaatni rad etish"}
        description={
          data.source === "signal"
            ? "Rad etish sababi tizimda saqlanadi va Telegram guruhga yuborilmaydi."
            : "Murojaatni rad etish sababini batafsil yozing."
        }
        previewText={`${data.publicNo} — ${data.title}`}
        notice={
          isViewer
            ? "Kuzatuvchi sifatida so'rovingiz tuman operatoriga tasdiqlash uchun yuboriladi. Operator tasdiqlamaguncha murojaat ochiq qoladi."
            : undefined
        }
        label="Rad etish sababi"
        placeholder="Kamida 15 ta belgidan iborat asosli sabab yozing..."
        minLength={15}
        submitLabel={isViewer ? "Tasdiqlashga yuborish" : "Rad etish"}
        submitVariant="destructive"
        isSubmitting={resolve.isPending}
        onSubmit={(reason) =>
          resolve.mutate(
            { id: data.id, resolution: reason, rejected: true },
            {
              onSuccess: () => {
                setRejectModalOpen(false);
                setResolution("");
              },
            },
          )
        }
      />

      <ReasonDialog
        open={returnDraft}
        onClose={() => setReturnDraft(false)}
        title="Javobni tuzatishga qaytarish"
        description="Izoh ijrochiga yuboriladi."
        label="Izoh"
        placeholder="Nimani tuzatish kerak?"
        minLength={5}
        submitLabel="Qaytarish"
        isSubmitting={returnReply.isPending}
        onSubmit={(note) =>
          returnReply.mutate(
            { id: data.id, note },
            {
              onSuccess: () => {
                setReturnDraft(false);
                setEditedDraft(null);
              },
            },
          )
        }
      />
      <ReasonDialog
        open={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        title="Murojaatni ishga qaytarish"
        description="Rad etish so'rovi bekor qilinadi va ichki izoh sifatida saqlanadi."
        previewText={`${data.publicNo} — ${data.title}`}
        label="Qaytarish izohi"
        placeholder="Nima uchun ishga qaytarilayotganini yozing (kamida 5 belgi)..."
        minLength={5}
        submitLabel="Ishga qaytarish"
        isSubmitting={returnReject.isPending}
        onSubmit={(note) =>
          returnReject.mutate({ id: data.id, note }, { onSuccess: () => setReturnModalOpen(false) })
        }
      />
    </div>
  );
}

/**
 * ⚠️ `value` ENDI `ReactNode`, `string` EMAS: ayrim qatorlar
 * HAVOLA bo'ldi (fuqaro profili, `tel:`). Matnga cheklab qo'yilsa,
 * havolani qo'yish uchun qatorni qo'lda qayta yozish kerak bo'lardi
 * — va ikki xil ko'rinishdagi qator paydo bo'lardi.
 */
const Row = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="flex items-start justify-between gap-3">
    <span className="shrink-0 text-muted-foreground">{label}</span>
    <span className="text-right font-medium">{value}</span>
  </div>
);
