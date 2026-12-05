"use client";

/**
 * SARLAVHA BANNERI — MIJOZ MAKETIDAN (`dashboard.PNG`).
 *
 * ── NIMA UCHUN SURAT ──────────────────────────────────────────
 *
 * ⚠️ SURAT BEZAK EMAS, MANZIL BELGISI: panelni Andijon viloyati
 * hokimligi xodimi ochadi va bannerdagi tog'lar bilan hokimiyat
 * binosi "siz o'z idorangiz tizimidasiz" deb aytadi. Avvalgi
 * yashil tekis banner har qanday idoraga mos kelardi — ya'ni
 * hech qaysisiga mos kelmasdi.
 *
 * ⚠️ SURAT `public/images/` DAN, maket PNG sidan KESIB OLINGAN.
 * Boshqa surat qidirilmadi: mijoz aynan SHU ko'rinishni
 * tasdiqlagan va "shunga o'xshash" surat boshqa narsa bo'lardi.
 *
 * ⚠️ SURAT USTIDA PARDA (`hero-shade`) SHART: oq sarlavha
 * tog'larning ochiq osmoniga tushsa, o'qilmay qolardi. Parda
 * chapdan to'q, o'ngga qarab shaffof — matn chapda, surat
 * o'ngda.
 *
 * ⚠️ BANNER MAVZUGA ERGASHMAYDI (fon — `--rail-*` tokenlari):
 * u surat bilan bitta butun va kunduzi oq fonli banner ichida
 * tungi surat "teshik" bo'lib ko'rinardi.
 */

import { useEffect, useState } from "react";
import { CalendarDays, ChevronDown, User } from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import { useSettings } from "@/features/reports/api";
import { cn } from "@/shared/lib/cn";
import { formatDateNumericUz, formatTimeUz } from "@/shared/lib/date";
import { FlagRibbon, UzFlagMark } from "@/shared/ui/uz-flag";

export const HeroBanner = () => {
  const { user } = useSession();
  const settings = useSettings();
  const online = !settings.isError;

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // ⚠️ BIRINCHI QIYMAT EFFEKTDA: serverda chizilganda vaqt
    // boshqa bo'lib, React "hydration mismatch" ogohlantirishini
    // berardi.
    setNow(new Date());
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="relative overflow-hidden rounded-2xl border border-[hsl(var(--rail-border))] bg-[hsl(var(--rail-top))] text-[hsl(var(--rail-fg))] shadow-card">
      {/*
        SURAT — CSS FONI, `next/image` EMAS.

        ⚠️ SURAT O'Z KONTEYNERIDA (`aspect-[24/5]`, o'ng
        chetga yopishgan), butun banner bo'ylab EMAS. Ikki
        sabab bor:

        1) Butun banner bo'ylab `cover` qilinsa, surat
           KENGLIKKA cho'zilib, undan faqat ingichka gorizontal
           tasma ko'rinardi — tog' cho'qqilari ham, minora ham
           qirqilib ketardi.

        2) Chetni yumshatuvchi niqob (`photo-fade-x`) FOIZDA
           o'lchanadi. U butun bannerga qo'yilsa, o'tish joyi
           suratdan ancha CHAPDA tugab, surat yana keskin chet
           bilan boshlanardi. Konteyner suratning o'zi bo'lgach,
           niqob aynan uning ustiga tushadi.

        ⚠️ NISBAT SURATNIKIDAN YOTIQROQ (4.8 : 3.04) va
        shuning uchun `bg-cover` uni tikkasiga biroz qirqadi.
        Bu ataylab: aniq nisbatda surat 92px balandlikda atigi
        280px kenglikni egallab, maketdagi keng panorama
        o'rniga o'ng chekkadagi tor tasmaga aylanardi.

        ⚠️ `no-repeat`: takrorlansa, tog' tizmasi ko'rinadigan
        chok bilan ikki marta chizilardi.
      */}
      <div
        aria-hidden
        className="photo-fade-x pointer-events-none absolute inset-y-0 right-0 aspect-[24/5] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url(/images/header-panorama.jpg)" }}
      />
      <div aria-hidden className="hero-shade absolute inset-0" />
      {/*
        ⚠️ VINYETKA PARDADAN KEYIN: parda suratni chapga qarab
        qoraytiradi, vinyetka esa uning TEPA VA PAST chetini
        karta rangiga olib boradi. Tartib almashtirilsa, parda
        vinyetkani yuvib yuborardi.
      */}
      <div aria-hidden className="photo-vignette absolute inset-0 rounded-2xl" />

      {/* Bayroq tasmasi — maketdagidek, pastki o'ng burchakda. */}
      <FlagRibbon className="pointer-events-none absolute bottom-0 right-0 h-5 w-2/5 opacity-90" />

      <div className="relative flex min-h-[5rem] flex-wrap items-center justify-between gap-3 px-3 py-3 sm:px-5">
        {/* ── CHAP: ramz va nom ─────────────────────────────── */}
        <div className="flex min-w-0 items-center gap-3">
          <UzFlagMark className="h-8 w-16 shrink-0 drop-shadow-[0_2px_6px_rgba(0,0,0,0.45)] sm:h-9 sm:w-[4.5rem]" />
          <div className="min-w-0">
            {/*
              ⚠️ TASHKILOT NOMI SOZLAMADAN: maketda "Andijon
              Viloyati Hokimligi" yozilgan, lekin panel boshqa
              viloyatga ham o'rnatiladi. Nom `--orgName` dan
              keladi, maketdagi matn esa faqat ZAXIRA qiymat.
            */}
            <h1 className="truncate text-base font-bold tracking-tight sm:text-xl lg:text-2xl">
              {settings.data?.orgName ?? "Andijon Viloyati Hokimligi"}
            </h1>
            <p className="truncate text-[0.6875rem] text-[hsl(var(--rail-muted))] sm:text-xs">
              Xalq murojaatlari bilan ishlash yagona tizimi
            </p>
          </div>
        </div>

        {/* ── O'NG: holat, vaqt, profil ─────────────────────── */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/*
            ⚠️ "ONLAYN" — SERVER BILAN ALOQA, foydalanuvchi
            holati EMAS: xodim raqamlarga ishonishdan oldin
            ularning YANGI ekanini bilishi kerak.
          */}
          <span
            className={cn(
              "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
              online
                ? "bg-emerald-500/15 text-emerald-400"
                : "bg-red-500/15 text-red-400",
            )}
          >
            <span
              className={cn(
                "size-2 rounded-full",
                online ? "bg-emerald-400" : "bg-red-400",
              )}
            />
            {online ? "Onlayn" : "Aloqa yo'q"}
          </span>

          <span
            aria-hidden
            className="hidden h-6 w-px bg-[hsl(var(--rail-fg))]/20 sm:block"
          />

          <span className="tabular hidden items-center gap-2 text-xs font-medium sm:flex">
            <CalendarDays className="size-4 text-[hsl(var(--rail-active-from))]" />
            {/*
              ⚠️ SANA VA VAQT AJRATILGAN: ular yonma-yon tursa
              ham, vaqt har 30 soniyada yangilanadi va sana
              o'zgarmaydi — maketdagi ikki blok ham shundan.
            */}
            {now ? (
              <>
                <span>{formatDateNumericUz(now)}</span>
                <span className="text-[hsl(var(--rail-muted))]">
                  {formatTimeUz(now)}
                </span>
              </>
            ) : (
              <span>—</span>
            )}
          </span>

          <span
            aria-hidden
            className="hidden h-6 w-px bg-[hsl(var(--rail-fg))]/20 sm:block"
          />

          <div className="flex items-center gap-2">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[hsl(var(--rail-active-to))] text-[hsl(var(--rail-fg))] sm:size-9">
              <User className="size-5" />
            </span>
            <span className="hidden text-sm font-semibold sm:inline">
              {user?.username ?? "—"}
            </span>
            {/*
              ⚠️ BELGI BOSILMAYDI: maketda shunchaki bezak.
              Haqiqiy chiqish tugmasi yon menyuda va uni IKKI
              joyga qo'yish "qaysi biri ishlaydi?" degan savol
              tug'dirardi.
            */}
            <ChevronDown
              aria-hidden
              className="hidden size-4 text-[hsl(var(--rail-muted))] sm:block"
            />
          </div>
        </div>
      </div>
    </header>
  );
};
