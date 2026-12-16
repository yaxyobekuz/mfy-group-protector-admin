"use client";

import {
  CheckCircle2,
  Layers,
  Clock,
  ExternalLink,
  Lock,
  MapPin,
  AlertTriangle,
  Phone,
  ArrowRightLeft,
  RotateCcw,
  Trash2,
  XCircle,
} from "lucide-react";

import { ServiceIcon, OriginalMessage } from "@/shared/ui/queue";
import { Mass } from "./mass";
import type { Signal } from "@/shared/api/types";
import { SIGNAL_KIND, SIGNAL_SEVERITY, SIGNAL_STATUS } from "@/shared/config/labels";
import { formatDateTimeUz, formatRelativeUz } from "@/shared/lib/date";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { Spinner } from "@/shared/ui/states";

interface Props {
  signal: Signal;
  canAttach: boolean;
  canDismiss: boolean;
  canActOnCategory?: boolean;
  disabledActionReason?: string;
  canReviewDismiss?: boolean;
  onAttach: (signal: Signal) => void;
  onDismiss: (signal: Signal) => void;
  instantDelete?: boolean;
  onDelete?: (signal: Signal) => void;
  isDeleting?: boolean;
  onApproveDismiss?: (signal: Signal) => void;
  onReturnDismiss?: (signal: Signal) => void;
  canReroute?: boolean;
  onReroute?: (signal: Signal) => void;
  isBusy?: boolean;
}

export const SignalCard = ({
  signal,
  canAttach,
  canDismiss,
  canActOnCategory = true,
  disabledActionReason = "Faqat o'z yo'nalishingizdagi signallarga amal qila olasiz",
  canReviewDismiss = false,
  onAttach,
  onDismiss,
  instantDelete = false,
  onDelete,
  isDeleting = false,
  onApproveDismiss,
  onReturnDismiss,
  canReroute = false,
  onReroute,
  isBusy,
}: Props) => {
  const kind = SIGNAL_KIND[signal.kind];
  const severity = SIGNAL_SEVERITY[signal.severity];
  const status = SIGNAL_STATUS[signal.status];

  const isNew = signal.status === "new";
  const isPending = signal.status === "dismiss_pending";
  const pendingReason = signal.dismissReason ?? signal.dismissedReason;

  return (
    <Card
      className={cn(
        "min-w-0 overflow-hidden rounded-2xl border bg-card shadow-sm [overflow-wrap:anywhere]",
        isPending
          ? "border-amber-400/70"
          : isNew && signal.severity === "high"
            ? "border-red-400/60"
            : "border-border/80",
      )}
    >
      <CardContent className="p-0">
        <div
          className={cn(
            "flex flex-wrap items-center gap-x-2 gap-y-2 border-b px-4 py-2.5 sm:px-5",
            isPending
              ? "bg-amber-500/[.06]"
              : signal.kind === "complaint"
                ? "bg-rose-500/[.045]"
                : "bg-muted/25",
          )}
        >
          {signal.kind === "complaint" ? (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white">
              <AlertTriangle aria-hidden className="size-4" />
              {kind.label}
            </span>
          ) : (
            <Badge className={kind.className}>{kind.label}</Badge>
          )}
          {signal.severity !== "normal" && (
            <Badge className={severity.className}>
              {signal.severity === "high" ? "Yuqori jiddiylik" : severity.label}
            </Badge>
          )}
          {!isNew && <Badge className={status.className}>{status.label}</Badge>}
          <span
            className="ml-auto text-xs tabular-nums text-muted-foreground"
            title={formatDateTimeUz(signal.createdAt)}
          >
            {formatRelativeUz(signal.createdAt)}
          </span>
        </div>
        <div className="space-y-3.5 p-4 sm:px-5">
          <div className="flex items-start gap-3">
            <ServiceIcon name={signal.category?.name} />
            <div className="min-w-0 flex-1 space-y-1">
              <h3 className="text-base font-semibold leading-snug">
                {signal.category?.name ?? "Yo‘nalish aniqlanmagan"}
              </h3>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                <span className="inline-flex min-w-0 items-center gap-1 font-medium text-foreground/80">
                  <MapPin className="size-3.5 shrink-0" />
                  {signal.group.mahalla
                    ? signal.group.mahalla.name + ", " + signal.group.mahalla.district.name
                    : "MFY biriktirilmagan"}
                </span>
                <span className="inline-flex min-w-0 items-center gap-1">
                  {!signal.group.username && <Lock aria-label="Yopiq guruh" className="size-3 shrink-0" />}
                  {signal.group.title}
                </span>
              </div>
            </div>
          </div>
          <p className="text-[15px] font-medium leading-relaxed">{signal.summary}</p>
          {signal.mass && signal.mass.messages > 1 ? (
            <Mass id={signal.id} mass={signal.mass} />
          ) : (
            signal.originalText && (
              <OriginalMessage text={signal.originalText} at={signal.sentAt} author={signal.senderName} />
            )
          )}
          {isNew && signal.dismissReviewNote ? (
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 px-3 py-2 text-xs text-sky-900 dark:border-sky-900 dark:bg-sky-950/30 dark:text-sky-200">
              <span className="font-medium">Operator qaytardi: </span>
              {signal.dismissReviewNote}
            </div>
          ) : null}

          {isPending ? (
            <div className="space-y-2.5 rounded-lg border border-amber-300 bg-amber-50/80 p-3.5 text-sm dark:border-amber-800 dark:bg-amber-950/30">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-300">
                <Clock className="size-3.5" />
                <span>
                  {signal.suggestedCategoryId
                    ? "Yo‘nalishni o‘zgartirish so‘rovi"
                    : "Muammo emas deb belgilash so‘rovi"}
                </span>
                {signal.dismissRequestedBy ? (
                  <span className="font-normal text-amber-700/90 dark:text-amber-400">
                    · {signal.dismissRequestedBy.firstName} {signal.dismissRequestedBy.lastName}
                    {signal.dismissRequestedAt ? ` · ${formatDateTimeUz(signal.dismissRequestedAt)}` : ""}
                  </span>
                ) : null}
              </div>
              {pendingReason ? (
                <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                  <span className="font-medium">Sabab: </span>
                  {pendingReason}
                </p>
              ) : null}
              {signal.suggestedCategoryId ? (
                canReviewDismiss ? (
                  <a href="/approvals?tab=signals" className="text-sm font-medium underline">
                    Tasdiqlash bo‘limida ko‘rish
                  </a>
                ) : (
                  <p className="text-xs">Operator qarori kutilmoqda</p>
                )
              ) : canReviewDismiss && onApproveDismiss && onReturnDismiss ? (
                <div className="flex flex-wrap items-center gap-2 border-t pt-3">
                  <Button size="sm" onClick={() => onApproveDismiss(signal)} disabled={isBusy}>
                    <CheckCircle2 className="size-3.5" />
                    Tasdiqlash (Muammo emas)
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onReturnDismiss(signal)}
                    disabled={isBusy}
                  >
                    <RotateCcw className="size-3.5" />
                    Qaytarish (Yangi)
                  </Button>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Tuman operatori qarorini kutmoqda.</p>
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground empty:hidden">
            {signal.senderName && (!signal.originalText || signal.mass) ? (
              <span>Yozgan · {signal.senderName}</span>
            ) : null}

            {signal.senderUsername ? (
              <a
                href={`https://t.me/${signal.senderUsername}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-medium text-primary hover:underline"
              >
                @{signal.senderUsername}
              </a>
            ) : null}
            {signal.senderPhone ? (
              <a
                href={`tel:${signal.senderPhone}`}
                className="inline-flex items-center gap-1 rounded-md border border-emerald-500/30 bg-emerald-500/10 px-1.5 py-0.5 font-medium text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
              >
                <Phone className="size-3" />
                {signal.senderPhone}
              </a>
            ) : null}

            {!signal.originalText && signal.sentAt ? <span>{formatDateTimeUz(signal.sentAt)}</span> : null}
          </div>

          {signal.siblings && signal.siblings.length > 0 ? (
            <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-border/70 bg-secondary/40 px-2.5 py-1.5 text-xs">
              <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
                <Layers className="size-3.5" />
                Birgalikda:
              </span>
              {signal.category?.name ? (
                <Badge className="border border-border bg-background text-[11px] font-medium text-foreground">
                  {signal.category.name}
                </Badge>
              ) : null}
              {signal.siblings.map((sib) =>
                sib.issue ? (
                  <a
                    key={sib.id}
                    href={`/issues/${sib.issue.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-0.5 text-[11px] font-medium hover:border-primary/50 hover:text-primary"
                  >
                    <span>{sib.categoryName ?? "Yo'nalish"}</span>
                    <span className="text-muted-foreground">· {sib.issue.publicNo}</span>
                  </a>
                ) : (
                  <Badge key={sib.id} className="bg-secondary text-[11px] font-normal text-foreground">
                    {sib.categoryName ?? "Yo'nalish aniqlanmagan"}
                  </Badge>
                ),
              )}
            </div>
          ) : null}

          <div className="flex flex-wrap items-center gap-2 border-t pt-3 empty:hidden">
            {isNew && canAttach ? (
              <span
                className="inline-flex w-full sm:w-auto"
                title={!canActOnCategory ? disabledActionReason : undefined}
              >
                <Button
                  size="sm"
                  className="h-10 w-full sm:h-9"
                  onClick={() => onAttach(signal)}
                  disabled={isBusy || !canActOnCategory}
                  title={!canActOnCategory ? disabledActionReason : undefined}
                >
                  <CheckCircle2 className="size-3.5" />
                  Murojaatga aylantirish
                </Button>
              </span>
            ) : null}

            {signal.messageLink ? (
              <Button variant="outline" size="sm" asChild>
                <a href={signal.messageLink} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-3.5" />
                  Xabarni ochish
                </a>
              </Button>
            ) : null}

            {isNew && canDismiss ? (
              instantDelete && onDelete ? (
                <span className="inline-flex" title="Signalni darhol o‘chirish">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => onDelete(signal)}
                    disabled={isBusy || isDeleting || !canActOnCategory}
                    title="Signalni darhol o‘chirish"
                  >
                    {isDeleting ? <Spinner /> : <Trash2 className="size-3.5" />}
                    O‘chirish
                  </Button>
                </span>
              ) : (
                <span className="inline-flex" title={!canActOnCategory ? disabledActionReason : undefined}>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDismiss(signal)}
                    disabled={isBusy || !canActOnCategory}
                    title={!canActOnCategory ? disabledActionReason : undefined}
                  >
                    <XCircle className="size-3.5" />
                    Muammo emas
                  </Button>
                </span>
              )
            ) : null}

            {isNew && canDismiss && canReroute && onReroute ? (
              <span className="inline-flex" title={!canActOnCategory ? disabledActionReason : undefined}>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onReroute(signal)}
                  disabled={isBusy || !canActOnCategory}
                  title={!canActOnCategory ? disabledActionReason : undefined}
                >
                  <ArrowRightLeft className="size-3.5" />
                  Boshqa yo&apos;nalish
                </Button>
              </span>
            ) : null}

            {signal.issue ? (
              <span className="text-xs text-muted-foreground">
                Murojaat:{" "}
                <a href={`/issues/${signal.issue.id}`} className="font-medium text-primary hover:underline">
                  {signal.issue.publicNo}
                </a>
              </span>
            ) : null}

            {signal.status === "dismissed" ? (
              <span className="text-xs text-muted-foreground">
                {signal.dismissedBy
                  ? `${signal.dismissedBy.firstName} ${signal.dismissedBy.lastName}`
                  : "Kimdir"}{" "}
                e&apos;tiborsiz qoldirdi
                {signal.dismissedReason ? `: ${signal.dismissedReason}` : ""}
              </span>
            ) : null}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
