"use client";

/**
 * PANEL QOBIG'I — YON MENYU (RELS) VA KIRISH NAZORATI.
 *
 * ⚠️ KIRISH NAZORATI SHU YERDA, `middleware.ts` DA EMAS. Sabab:
 * token `localStorage` da yashaydi va Next middleware uni KO'RA
 * OLMAYDI (u server tomonida ishlaydi va faqat cookie'ni o'qiydi).
 * Bu "himoya" emas, QULAYLIK: haqiqiy himoya serverda.
 *
 * ── YON MENYU: MIJOZ MAKETIDAN (`dashboard.PNG`) ──────────────
 *
 * ⚠️ RELS MAVZUGA ERGASHMAYDI. U `--rail-*` tokenlaridan rang
 * oladi va kunduzi ham, tunda ham AYNI ko'rinishda qoladi —
 * xuddi rasmiy blanka kabi. Sababi: relsda davlat gerbi va
 * hokimiyat binosi surati bor; oq fonli menyuda ular
 * "qirqilgan rasm" bo'lib ko'rinardi.
 *
 * ⚠️ RELS EKRAN CHETIGA YOPISHGAN (yumaloq burchak va chetdagi
 * bo'shliq yo'q): maketda shunday va bu to'g'ri — rels
 * navigatsiya, "karta" emas. Suzuvchi karta bo'lsa, u sahifa
 * mazmuni bilan bir darajaga tushib qolardi.
 *
 * ⚠️ MENYU RO'YXATI O'ZI AYLANADI (`overflow-y-auto`): tizimda
 * o'n beshdan ortiq bo'lim bor va noutbuk ekranida ular
 * sig'maydi. Aylanish FAQAT ro'yxatda — gerb tepada, shior va
 * profil pastda QIMIRLAMAY qoladi, aks holda ular surilib
 * ketib, menyu "tugamaydigan ro'yxat" bo'lib ko'rinardi.
 */

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LogOut, Menu, Moon, Sun, UserCog, X } from "lucide-react";
import { useTheme } from "next-themes";
import { useQuery } from "@tanstack/react-query";

import { useOperatorReviews } from "@/features/issues/operator-reviews";
import { useReminders } from "@/features/broadcasts/reminders";
import { useSession } from "@/entities/session/auth-provider";
import { useSettings } from "@/features/reports/api";
import { api, tokens } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { IssueStats, SignalCounts } from "@/shared/api/types";
import { NAV_ITEMS } from "@/shared/config/nav";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { Spinner } from "@/shared/ui/states";

export const AppShell = ({ children }: { children: ReactNode }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoading, can, logout } = useSession();
  const [isMobileOpen, setMobileOpen] = useState(false);
  const settings = useSettings();

  /**
   * ⚠️ TOKEN YO'QLIGI DARHOL TEKSHIRILADI, `user` ni kutmasdan:
   * `useSession` so'rov yuborganda `isLoading` bo'lib turadi va
   * tokensiz odam o'sha paytda spinner ko'rib qolardi.
   */
  useEffect(() => {
    if (!tokens.access()) router.replace("/login");
  }, [router]);

  /**
   * MENYUDAGI RAQAMLAR.
   *
   * ⚠️ RUXSAT BO'LMASA SO'ROV YUBORILMAYDI (`enabled`): aks holda
   * `viewer` roli menyuda ko'rinmaydigan bo'lim uchun 403 olib,
   * konsolni to'ldirardi.
   */
  const { data: signalCounts } = useQuery({
    queryKey: queryKeys.signals.counts(),
    queryFn: () => api.get<SignalCounts>("/signals/counts"),
    enabled: Boolean(user) && can("signals.view"),
    // ⚠️ 60 SEKUND: bu menyudagi raqam, ro'yxat emas.
    staleTime: 60_000,
  });

  const { data: issueStats } = useQuery({
    queryKey: queryKeys.issues.stats(),
    queryFn: () => api.get<IssueStats>("/issues/stats"),
    enabled: Boolean(user) && can("issues.view"),
    staleTime: 60_000,
  });

  // ── Yuklanish / kirish ────────────────────────────────────────
  const inboxEnabled=user?.scopeKind==="district" && (user.role==="operator" || user.role==="viewer") && can("issues.view");
  const unread=useQuery({queryKey:["feedback",user?.id,"count"],enabled:inboxEnabled,
    queryFn:()=>api.get<{unread:number}>("/issues/citizen-replies",{limit:1}),refetchInterval:30000});
  const reviews=useOperatorReviews();
  const reminders=useReminders(user?.role==="operator" && user.scopeKind==="district" && can("broadcast.district_remind"));
  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner className="size-6 text-muted-foreground" />
      </div>
    );
  }

  const badges = {
    feedback:unread.data?.unread??0,
    signals: signalCounts?.new ?? 0,
    issues: issueStats?.open ?? 0,
    approvals:
      (signalCounts?.dismissPending ?? signalCounts?.dismiss_pending ?? 0) +
      (issueStats?.rejectPending ?? 0) + (issueStats?.replyPending ?? 0) + (reminders.data?.items.length??0) + reviews.count,
  };

  /**
   * ⚠️ MENYU RUXSAT BO'YICHA FILTRLANADI — bu KO'RINISH uchun.
   * `anyOf` — bandni ko'rsatish uchun ro'yxatdagi BIRORTA
   * ruxsat yetarli ("Tahlil" bandi: murojaat YOKI signal
   * tahlilini ko'ra oladigan har kimga kerak).
   */
  const items = NAV_ITEMS.filter((item) => {
    if (user.role === "viewer" && user.scopeKind === "province" && user.assignedCategoryIds?.length && item.href === "/coverage") return false;
    if (item.href==="/feedback") return inboxEnabled;
    if (item.href==="/broadcasts" && user.role==="viewer") return user.scopeKind==="district" && !!user.assignedCategoryIds?.length;
    if (item.excludeRoles && item.excludeRoles.includes(user.role)) return false;
    if (item.permission && !can(item.permission)) return false;
    if (item.anyOf && !item.anyOf.some((permission) => can(permission))) return false;
    return true;
  });

  const orgName = settings.data?.orgName ?? "Andijon Viloyati Hokimligi";

  const sidebar = (
    <nav className="rail flex h-full flex-col text-[hsl(var(--rail-fg))]">
      {/*
        ── BREND: GERB VA TASHKILOT NOMI ─────────────────────
        ⚠️ GERB — `public/gerb.svg`, rasmiy vektor fayl (uning
        yonidagi README ga qarang). Komponent ichiga chizilmaydi:
        138 KB vektor ma'lumot JS to'plamiga tushib, gerb kerak
        bo'lmagan har sahifada ham yuklanardi.
      */}
      <div className="shrink-0 px-4 pb-4 pt-5 text-center">
        {/*
          ⚠️ `unoptimized` SHART: Next rasm optimizatori SVG ni
          QAYTA ISHLAMAYDI (`dangerouslyAllowSVG` yoqilmagan) va
          usiz `/_next/image` so'rovi 400 qaytarib, gerb o'rnida
          buzilgan rasm belgisi turardi. SVG ni siqishning
          ma'nosi ham yo'q — u allaqachon vektor.
        */}
        <Image
          src="/gerb.svg"
          alt="O'zbekiston Respublikasi Davlat gerbi"
          width={678}
          height={714}
          priority
          unoptimized
          className="mx-auto h-16 w-auto drop-shadow-[0_2px_10px_rgba(0,0,0,0.45)]"
        />
        <p className="mt-2 text-[0.9375rem] font-bold leading-tight tracking-tight">
          {orgName}
        </p>
      </div>

      {/* ── MENYU ────────────────────────────────────────────── */}
      <div className="thin-scroll min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-2">
        {items.map((item) => {
          // ⚠️ `startsWith` ILDIZ UCHUN ISHLATILMAYDI: `/` hamma
          // yo'lga mos kelib, barcha bandlar faol bo'lib ko'rinardi.
          const isActive =
            item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

          const count = item.badge ? badges[item.badge] : 0;

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              // ⚠️ `aria-current`: ko'rish qobiliyati cheklangan
              // foydalanuvchiga faol bandni RANG emas, dastur aytadi.
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-colors",
                isActive
                  ? "rail-active font-semibold text-white shadow-[0_6px_18px_-6px_rgba(10,82,184,0.9)]"
                  : "text-[hsl(var(--rail-muted))] hover:bg-white/10 hover:text-[hsl(var(--rail-fg))]",
              )}
            >
              <item.icon className="size-[1.125rem] shrink-0" />
              <span className="flex-1 truncate">{item.label}</span>

              {/*
                ⚠️ NOL KO'RSATILMAYDI: "0" yorlig'i e'tiborni
                tortadi, lekin hech narsa bildirmaydi.

                ⚠️ YORLIQ QIZIL VA DOIRA (maketdagi kabi): u
                "kutib turgan ish" ni bildiradi va faol bandda
                ham, oddiy bandda ham AYNI ko'rinadi — rang
                menyu holatiga emas, ISHGA bog'liq.
              */}
              {count > 0 ? (
                <span className="tabular grid size-5 shrink-0 place-items-center rounded-full bg-[hsl(var(--rail-badge))] px-1 text-[0.6875rem] font-bold text-white">
                  {count > 99 ? "99+" : count}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      {/* ── PASTKI QISM: SURAT, SHIOR, PROFIL ────────────────── */}
      <div className="shrink-0">
        {/*
          ⚠️ SURAT TEPADAN FONGA SINGIB KETADI: u menyu
          ro'yxatining davomida turadi va keskin chegara bilan
          boshlansa, "yarmi kesilgan rasm" bo'lib ko'rinardi.

          ⚠️ `aria-hidden` + bo'sh `alt`: surat ma'lumot
          tashimaydi va ekran o'quvchisi uni o'qisa, menyuni
          navigatsiya qilayotgan odamni chalg'itardi.
        */}
        <div className="photo-fade-y relative h-36 w-full overflow-hidden">
          {/*
            ⚠️ `object-[center_40%]`, `object-top` EMAS: surat
            TIK (606×702), joy esa yotiq — ya'ni balandligining
            uchdan biri baribir qirqiladi. Tepadan qirqilsa,
            faqat osmon qolib, bino ko'rinmay qolardi; 40% esa
            bino peshtoqi va daraxtlarni kadrda ushlab turadi.
          */}
          <Image
            src="/images/sidebar-building.jpg"
            alt=""
            fill
            sizes="17rem"
            className="select-none object-cover object-[center_40%]"
          />
          {/*
            ⚠️ GRADIYENT NIQOBDAN KEYIN HAM KERAK, lekin
            YENGILROQ: niqob suratni shaffof qiladi, gradiyent
            esa uning RANGINI rels foniga tortadi. Faqat
            niqob qolsa, yorqin ko'k osmon to'q ko'k relsda
            "yorug' dog'" bo'lib turardi.
          */}
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-b from-[hsl(var(--rail-mid))]/45 via-transparent to-[hsl(var(--rail-bottom))]/45"
          />
        </div>

        <div className="px-4 pb-3">
          <p className="text-center text-[0.8125rem] font-medium italic leading-snug text-[hsl(var(--rail-fg))]/90">
            Xalq manfaatlari —
            <br />
            bizning bosh maqsadimiz!
          </p>

          {/* Maketdagi romb bilan ajratgich. */}
          <div aria-hidden className="my-2 flex items-center gap-2">
            <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[hsl(var(--rail-fg))]/30" />
            <span className="size-1.5 rotate-45 bg-[hsl(var(--rail-fg))]/60" />
            <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[hsl(var(--rail-fg))]/30" />
          </div>

          {/*
            PROFIL VA AMALLAR.

            ⚠️ MAKETDA BU QATOR YO'Q, lekin u SHART: maketda
            chiqish tugmasi sarlavhadagi "Admin ⌄" ichida
            ko'zda tutilgan, sarlavha esa FAQAT boshqaruv
            panelida bor. Qolgan o'n besh sahifada chiqish va
            mavzu almashtirish boshqa hech qayerda bo'lmasdi.
          */}
          <div className="flex items-center gap-1.5">
            <Link
              href="/profile"
              onClick={() => setMobileOpen(false)}
              title="Profil va parol"
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2 rounded-lg px-1.5 py-1 transition-colors hover:bg-white/10",
                pathname.startsWith("/profile") && "bg-white/15",
              )}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15 text-xs font-bold uppercase">
                {(user.firstName || user.username).slice(0, 1)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-xs font-medium">
                  {user.firstName ? `${user.firstName} ${user.lastName ?? ""}`.trim() : user.username}
                </span>
                <span className="block truncate text-[10px] text-[hsl(var(--rail-muted))]">
                  Profil va parol
                </span>
              </span>
              <UserCog className="size-3.5 shrink-0 text-[hsl(var(--rail-muted))]" />
            </Link>
            <ThemeToggle />
            <button
              type="button"
              onClick={() => void logout()}
              aria-label="Chiqish"
              title="Chiqish"
              className="grid size-8 shrink-0 place-items-center rounded-lg text-[hsl(var(--rail-muted))] transition-colors hover:bg-white/10 hover:text-red-300"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );

  return (
    /**
     * ⚠️ `h-screen` + `overflow-hidden`: rels QIMIRLAMAYDI,
     * faqat asosiy maydon aylanadi. Butun sahifa birga
     * aylanganda uzun jadvalda menyu ekrandan chiqib ketardi.
     */
    <div className="flex h-screen overflow-hidden">
      <aside className="hidden w-[16.5rem] shrink-0 lg:block">{sidebar}</aside>

      {/*
        Mobil rels.

        ⚠️ `Dialog` ISHLATILMAYDI, oddiy overlay: Radix Dialog
        fokusni qulflaydi va relsdagi havolaga bosilganda sahifa
        o'zgarsa-da, fokus modalda qolib, klaviatura bilan
        navigatsiya buzilardi.
      */}
      {isMobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Menyuni yopish"
            className="absolute inset-0 bg-black/70"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative h-full w-[17rem] shadow-lift">
            {sidebar}
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Yopish"
              className="absolute right-2 top-2 grid size-8 place-items-center rounded-lg text-[hsl(var(--rail-muted))] transition-colors hover:bg-white/10"
            >
              <X className="size-4" />
            </button>
          </aside>
        </div>
      ) : null}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/*
          MENYU TUGMASI — FAQAT MOBILDA.

          ⚠️ `z-40`: mobil overlay (`z-50`) dan PASTDA turadi —
          aks holda menyu ochiqligida tugma uning ustida
          ko'rinib qolardi.
        */}
        <div className="z-40 flex shrink-0 items-center gap-2 border-b border-border px-3 py-2 lg:hidden">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setMobileOpen(true)}
            aria-label="Menyu"
          >
            <Menu className="size-5" />
          </Button>
          <span className="truncate text-sm font-semibold">{orgName}</span>
        </div>

        {/*
          ⚠️ `min-w-0`: usiz keng jadval flex konteynerni cho'zib,
          relsni ekrandan chiqarib yuborardi.

          ⚠️ AYLANISH SHU YERDA (`overflow-y-auto`), sahifada emas.
        */}
        <main className="thin-scroll min-w-0 flex-1 overflow-y-auto p-3 lg:p-4">
          {children}
        </main>
      </div>
    </div>
  );
};

/**
 * MAVZU ALMASHTIRGICH.
 *
 * ⚠️ `mounted` TEKSHIRILADI: `next-themes` joriy mavzuni faqat
 * mijozda biladi va serverda `theme` har doim `undefined`. Shu
 * sababli to'g'ridan-to'g'ri belgi ko'rsatilsa, server "quyosh"
 * chizib, mijoz "oy" ga almashtirib, hydration xatosi berardi.
 */
const ThemeToggle = () => {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  const className =
    "grid size-8 shrink-0 place-items-center rounded-lg text-[hsl(var(--rail-muted))] transition-colors hover:bg-white/10 hover:text-[hsl(var(--rail-fg))]";

  if (!mounted) {
    return <span className={className} aria-hidden />;
  }

  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Yorug' rejim" : "Tungi rejim"}
      title={isDark ? "Yorug' rejim" : "Tungi rejim"}
      className={className}
    >
      {isDark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
};
