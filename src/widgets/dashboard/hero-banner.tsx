"use client";

/**
 * BOSHQARUV PANELINING SARLAVHA BANNERI.
 *
 * ⚠️ TASHKILOT NOMI SOZLAMADAN (`Settings.orgName`), KODDA EMAS:
 * tizim bitta viloyat uchun yozilgan, lekin nom o'sha viloyatning
 * o'zida ham o'zgarishi mumkin ("hokimligi" / "hokimligi devoni")
 * va uni deploy bilan tuzatish kerak bo'lardi.
 *
 * ⚠️ SOAT MIJOZDA EMAS, SERVER KUNIDA EMAS — TOSHKENT DEVOR
 * SOATIDA (`shared/lib/date.ts`): brauzer zonasi boshqa bo'lsa
 * (chet elda turgan rahbar), banner uning mahalliy vaqtini
 * ko'rsatib, panel raqamlari bilan ziddiyat chiqarardi.
 *
 * ⚠️ SOAT HAR DAQIQADA YANGILANADI, HAR SONIYADA EMAS: soniya
 * ko'rsatilmaydi, ya'ni har soniya qayta chizish butun sahifani
 * bekorga band qilardi.
 *
 * ⚠️ "ONLAYN" — HAQIQIY BELGI, BEZAK EMAS: u serverdan javob
 * kelayotganini bildiradi (`isError` bo'lsa — "Aloqa yo'q").
 * Doim yashil turadigan nuqta birinchi uzilishdayoq yolg'onga
 * aylanardi.
 */

import { useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import { useSettings } from "@/features/reports/api";
import { cn } from "@/shared/lib/cn";
import { formatDateTimeUz } from "@/shared/lib/date";
import { Card } from "@/shared/ui/card";

export const HeroBanner = () => {
  const { user } = useSession();
  const settings = useSettings();

  /*
   * ⚠️ HOLAT BANNERNING O'Z SO'ROVIDAN: "Onlayn" belgisi uchun
   * alohida ping endpoint'i kerak emas — sozlamalar baribir
   * yuklanadi va uning xatosi serverga yetib bormaganini
   * bildiradi.
   */
  const online = !settings.isError;

  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    // ⚠️ BIRINCHI QIYMAT EFFEKTDA: serverda chizilganda vaqt
    // boshqa bo'lib, React "hydration mismatch" ogohlantirishini
    // berardi.
    setNow(new Date());

    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <Card className="overflow-hidden border-transparent bg-primary text-primary-foreground">
      {/*
        ⚠️ SURAT EMAS, GRADIENT: maketdagi bino surati fayl
        sifatida kerak bo'lardi va u yorug'/to'q rejimda ikki xil
        tayyorlanishi, mobil tarmoqda esa har ochilishda
        yuklanishi kerak edi. Gradient ayni ta'sirni beradi va
        mavzu bilan birga o'zgaradi.
      */}
      <div className="relative flex flex-wrap items-center justify-between gap-4 p-5">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-primary-foreground/15 to-transparent"
        />

        <div className="relative flex min-w-0 items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary-foreground/15">
            <ShieldCheck className="size-7" />
          </span>

          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight lg:text-2xl">
              {settings.data?.orgName ?? "E Murojaat"}
            </h1>
            <p className="mt-0.5 truncate text-sm text-primary-foreground/80">
              Xalq murojaatlari bilan ishlash yagona tizimi
            </p>
          </div>
        </div>

        <div className="relative flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs font-medium">
            <span
              className={cn(
                "size-2 rounded-full",
                online ? "bg-emerald-300" : "bg-red-300",
              )}
            />
            {online ? "Onlayn" : "Aloqa yo'q"}
          </span>

          {/* ⚠️ VAQT YUKLANMAGUNCHA JOY BAND QILINADI: `null`
              bo'lsa qator qisqarib, yonidagi elementlar
              "sakrab" ketardi. */}
          <span className="tabular rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs font-medium">
            {now ? formatDateTimeUz(now) : "—"}
          </span>

          {/*
            ⚠️ LOGIN KO'RSATILADI, ISM EMAS: `MeResponse` da ism
            YO'Q (u faqat `/users` ro'yxatida bor) va uni shu
            yerda olish butun banner uchun yana bitta so'rov
            bo'lardi.
          */}
          {user ? (
            <span className="rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs font-medium">
              {user.username}
            </span>
          ) : null}
        </div>
      </div>
    </Card>
  );
};
