"use client";

/**
 * SIGNAL KARTASI.
 *
 * ── NIMA UCHUN KARTA, JADVAL EMAS ─────────────────────────────────────
 *
 * ⚠️ Signalning ASOSIY mazmuni — MATN (aholi yozgan gap) va u bir
 * necha qatorga cho'ziladi. Jadvalda u bitta yacheykaga siqilib,
 * kesilib ketardi — operator esa aynan o'sha matnni o'qib qaror
 * qabul qiladi. Murojaatlar JADVALDA ko'rsatiladi, chunki ularda
 * sarlavha qisqa va holat/ijrochi/muddat ustunlari muhimroq.
 *
 * ── MATN AI'NING EMAS, ODAMNING ───────────────────────────────────────
 *
 * ⚠️ `summary` — XABARNING O'Z MATNI. Shuning uchun u kartada
 * IQTIBOS sifatida ko'rsatiladi (chap chiziq bilan): operator buni
 * "AI shunday deb o'yladi" emas, "odam shunday yozdi" deb o'qishi
 * kerak.
 */

import { CheckCircle2, ExternalLink, Lock, MessageSquare, Phone, XCircle } from "lucide-react";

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
  onAttach: (signal: Signal) => void;
  onDismiss: (signal: Signal) => void;
  isBusy?: boolean;
}

export const SignalCard = ({
  signal,
  canAttach,
  canDismiss,
  onAttach,
  onDismiss,
  isBusy,
}: Props) => {
  const kind = SIGNAL_KIND[signal.kind];
  const severity = SIGNAL_SEVERITY[signal.severity];
  const status = SIGNAL_STATUS[signal.status];

  const isNew = signal.status === "new";

  return (
    <Card
      className={cn(
        // ⚠️ YUQORI JIDDIYLIK CHAP CHIZIQ BILAN ajratiladi, butun
        // kartani qizil qilish emas: ro'yxatda bir nechta shunday
        // karta bo'lsa, ekran butunlay qizil bo'lib, ajratish
        // ma'nosi yo'qolardi.
        // ⚠️ `overflow-hidden`: chiziq kartaning YUMALOQ burchagiga
        // moslashadi. Usiz u to'g'ri burchakli bo'lib, radiusdan
        // tashqariga chiqib turardi.
        signal.severity === "high" &&
          isNew &&
          "overflow-hidden border-l-4 border-l-destructive",
      )}
    >
      <CardContent className="space-y-3.5 p-5">
        {/* ── Yorliqlar ───────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge className={kind.className}>{kind.label}</Badge>
          <Badge className={severity.className}>{severity.label}</Badge>

          {/*
            ── YO'NALISH (AI TAXMINI) ──────────────────────────────

            ⚠️ YO'NALISH O'Z RANGI BILAN, `Badge` ning tayyor
            variantlari bilan EMAS: panelda bu yo'nalish hamma
            joyda (xarita, hisobot, ilova) AYNI rang bilan
            ko'rinadi va kartada boshqa rang bersa, operator
            ikkisini bog'lay olmasdi.

            ⚠️ RANG YO'Q BO'LSA — NEYTRAL FON. Yo'nalishga rang
            tanlanmagan bo'lishi mumkin (`color` — `String?`) va
            `undefined` uslub yorliqni KO'RINMAS qilardi.

            ⚠️ "ANIQLANMAGAN" HOLATI HAM KO'RSATILADI, jim
            o'tkazilmaydi: yorliq yo'qligi operatorga "yo'nalish
            Boshqa" deb o'qilardi. Aniqlanmagani esa ALOHIDA
            ma'lumot — u biriktirish oynasida qo'lda tanlash
            kerakligini oldindan aytadi.
          */}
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

          {/* ⚠️ `new` holati KO'RSATILMAYDI: ro'yxat standart holda
              faqat yangilarini ko'rsatadi, ya'ni yorliq hamma
              kartada takrorlanib, shovqin bo'lardi. */}
          {!isNew ? <Badge className={status.className}>{status.label}</Badge> : null}

          <span className="ml-auto text-xs text-muted-foreground">
            {formatRelativeUz(signal.createdAt)}
          </span>
        </div>

        {/* ── Xabar matni (IQTIBOS) ───────────────────────────── */}
        {/*
          ⚠️ FONLI IQTIBOS: chiziqning o'zi yirik radiusli kartada
          zaif qolardi. Fon matnni "aholi aytgan gap" sifatida
          ajratib, kartaning qolgan qismidan uzadi.
        */}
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

      {/* — Manba ------------------------------------------------------- */}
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
          // ⚠️BIRIKTIRILMAGAN GURUH AJRATIB KO'RSATILADI: bu
          // "MFY biriktirish ishi qoldi" degan signalning o'zi.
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

        {signal.senderTgId ? (
          <a
            href={`tg://user?id=${signal.senderTgId}`}
            className="text-muted-foreground hover:underline"
          >
            ID: {signal.senderTgId}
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

          {/* ⚠️ QAMROV: AI nechta xabarni ko'rib shu xulosaga
              kelgan. Bu "bir gapdan" va "o'ttiz gapdan" chiqqan
              signalni ajratadi. */}
          {signal.messageCount > 1 ? (
            <span className="inline-flex items-center gap-1">
              <MessageSquare className="size-3" />
              {signal.messageCount}
            </span>
          ) : null}
        </div>

        {/* ── Amallar ─────────────────────────────────────────── */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {/*
            ⚠️ HAVOLA BIRINCHI: operator qaror qabul qilishdan OLDIN
            xabarni kontekstda ko'rishi kerak ("bu hazilmi yoki
            haqiqiy shikoyat").

            ⚠️ `t.me/c/...` havolasi faqat O'SHA GURUH A'ZOSIGA
            ochiladi. Bu kamchilik emas: guruhda bo'lmagan odam
            xabarni ko'rmasligi to'g'ri.
          */}
          {signal.messageLink ? (
            <Button variant="outline" size="sm" asChild>
              <a href={signal.messageLink} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="size-3.5" />
                Xabarni ochish
              </a>
            </Button>
          ) : null}

          {isNew && canAttach ? (
            <Button size="sm" onClick={() => onAttach(signal)} disabled={isBusy}>
              <CheckCircle2 className="size-3.5" />
              Murojaatga aylantirish
            </Button>
          ) : null}

          {isNew && canDismiss ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDismiss(signal)}
              disabled={isBusy}
            >
              <XCircle className="size-3.5" />
              Muammo emas
            </Button>
          ) : null}

          {/* ── Yopilgan signalning izi ───────────────────────── */}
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
