"use client";

import {
  CheckCircle2,
  CopyPlus,
  Layers,
  Clock,
  ExternalLink,
  Lock,
  MessageSquare,
  Phone,
  ArrowRightLeft,
  RotateCcw,
  XCircle,
} from "lucide-react";

import type { Signal } from "@/shared/api/types";
import { SIGNAL_KIND, SIGNAL_SEVERITY, SIGNAL_STATUS } from "@/shared/config/labels";
import { formatDateTimeUz, formatRelativeUz } from "@/shared/lib/date";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";

interface Props {
  signal: Signal;
  canAttach: boolean;
  canDismiss: boolean;
  canActOnCategory?: boolean;
  disabledActionReason?: string;
  canReviewDismiss?: boolean;
  onAttach: (signal: Signal) => void;
  onDismiss: (signal: Signal) => void;
  onApproveDismiss?: (signal: Signal) => void;
  onReturnDismiss?: (signal: Signal) => void;
  canDuplicate?: boolean;
  onDuplicate?: (signal: Signal) => void;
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
  onApproveDismiss,
  onReturnDismiss,
  canDuplicate = false,
  onDuplicate,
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
        signal.severity === "high" &&
          isNew &&
          "overflow-hidden border-l-4 border-l-destructive",
        isPending && "overflow-hidden border-l-4 border-l-amber-500",
      )}
    >
      <CardContent className="space-y-3.5 p-5">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge className={kind.className}>{kind.label}</Badge>
          <Badge className={severity.className}>{severity.label}</Badge>

          {signal.category ? (
            <Badge
              className="border-transparent"
              style={
                signal.category.color
                  ? {
                      backgroundColor: `${signal.category.color}1a`,
                      color: signal.category.color,
                    }
                  : undefined
              }
            >
              {signal.category.parentName
                ? `${signal.category.parentName} → ${signal.category.name}`
                : signal.category.name}
            </Badge>
          ) : (
            <Badge className="bg-muted text-muted-foreground">
              Yo&apos;nalish aniqlanmagan
            </Badge>
          )}

          {!isNew ? <Badge className={status.className}>{status.label}</Badge> : null}

          <span className="ml-auto text-xs text-muted-foreground">
            {formatRelativeUz(signal.createdAt)}
          </span>
        </div>

        <blockquote className="rounded-xl border-l-[3px] border-l-primary/40 bg-muted/60 py-3 pl-4 pr-3 text-sm leading-relaxed">
          {signal.summary}
        </blockquote>

        {signal.originalText && signal.originalText.trim() !== signal.summary.trim() ? (
          <div className="rounded-lg border bg-muted/30 px-3 py-2 text-xs">
            <p className="mb-1 font-medium text-muted-foreground">Guruhdagi asl xabar</p>
            <p className="whitespace-pre-wrap leading-relaxed text-foreground/90">
              {signal.originalText}
            </p>
          </div>
        ) : null}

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
              <span>&laquo;Muammo emas&raquo; so&apos;rovi — tasdiqlash kutilmoqda</span>
              {signal.dismissRequestedBy ? (
                <span className="font-normal text-amber-700/90 dark:text-amber-400">
                  · {signal.dismissRequestedBy.firstName} {signal.dismissRequestedBy.lastName}
                  {signal.dismissRequestedAt
                    ? ` · ${formatDateTimeUz(signal.dismissRequestedAt)}`
                    : ""}
                </span>
              ) : null}
            </div>
            {pendingReason ? (
              <p className="whitespace-pre-wrap text-xs leading-relaxed text-foreground/90">
                <span className="font-medium">Sabab: </span>
                {pendingReason}
              </p>
            ) : null}
            {canReviewDismiss && onApproveDismiss && onReturnDismiss ? (
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <Button
                  size="sm"
                  onClick={() => onApproveDismiss(signal)}
                  disabled={isBusy}
                >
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
              <p className="text-xs text-muted-foreground">
                Tuman operatori qarorini kutmoqda.
              </p>
            )}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="font-medium text-foreground">{signal.group.title}</span>

          {!signal.group.username ? (
            <Badge
              className="gap-1 border border-border bg-muted/40 text-[11px] font-normal text-muted-foreground"
              title="t.me/c havolalari faqat shu yopiq guruh a'zolari uchun ochiladi; asl xabar matni shu kartada saqlangan"
            >
              <Lock className="size-3" />
              Yopiq guruh
            </Badge>
          ) : null}

          {signal.group.mahalla ? (
            <span>
              {signal.group.mahalla.name} · {signal.group.mahalla.district.name}
            </span>
          ) : (
            <span className="text-amber-600 dark:text-amber-400">
              MFY biriktirilmagan
            </span>
          )}

          {signal.senderName ? <span>Yozgan: {signal.senderName}</span> : null}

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

          {signal.sentAt ? <span>{formatDateTimeUz(signal.sentAt)}</span> : null}

          {signal.messageCount > 1 ? (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3" />
              {signal.messageCount}
            </span>
          ) : null}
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
                <Badge
                  key={sib.id}
                  className="bg-secondary text-[11px] font-normal text-foreground"
                >
                  {sib.categoryName ?? "Yo'nalish aniqlanmagan"}
                </Badge>
              ),
            )}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {signal.messageLink ? (
            <Button variant="outline" size="sm" asChild>
              <a href={signal.messageLink} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5" />
                Xabarni ochish
              </a>
            </Button>
          ) : null}

          {isNew && canAttach ? (
            <span
              className="inline-flex"
              title={!canActOnCategory ? disabledActionReason : undefined}
            >
              <Button
                size="sm"
                onClick={() => onAttach(signal)}
                disabled={isBusy || !canActOnCategory}
                title={!canActOnCategory ? disabledActionReason : undefined}
              >
                <CheckCircle2 className="size-3.5" />
                Murojaatga aylantirish
              </Button>
            </span>
          ) : null}

          {isNew && canDismiss ? (
            <span
              className="inline-flex"
              title={!canActOnCategory ? disabledActionReason : undefined}
            >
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
          ) : null}

          {isNew && canDismiss && canReroute && onReroute ? (
            <span
              className="inline-flex"
              title={!canActOnCategory ? disabledActionReason : undefined}
            >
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

          {canDuplicate &&
          onDuplicate &&
          (signal.status === "new" || signal.status === "attached") ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDuplicate(signal)}
              disabled={isBusy}
            >
              <CopyPlus className="size-3.5" />
              2-yo&apos;nalishga nusxalash
            </Button>
          ) : null}

          {signal.issue ? (
            <span className="text-xs text-muted-foreground">
              Murojaat:{" "}
              <a
                href={`/issues/${signal.issue.id}`}
                className="font-medium text-primary hover:underline"
              >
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
      </CardContent>
    </Card>
  );
};
