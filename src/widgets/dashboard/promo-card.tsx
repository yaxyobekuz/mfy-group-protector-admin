"use client";

/**
 * TARG'IBOT KARTASI — MAKETNING O'NG PASTKI BURCHAGI.
 *
 * ⚠️ BU BLOKDA RAQAM YO'Q va bu ATAYLAB. Panel butunlay
 * raqamlardan iborat; maketdagi bu karta — "nafas olish"
 * joyi. Uning o'rniga yana bitta jadval qo'yilsa, pastki
 * qator ikki barobar zichlashib, "So'nggi murojaatlar" ham
 * o'qilmay qolardi.
 *
 * ⚠️ SURAT MAKET PNG SIDAN KESIB OLINGAN (`public/images/`):
 * mijoz aynan shu ko'rinishni tasdiqlagan.
 *
 * ⚠️ SURAT USTIDA PARDA (`promo-shade`) CHAPDAN O'NGGA: matn
 * chapda, surat o'ngda. Usiz oq sarlavha osmonning ochiq
 * ko'kiga tushib, yo'qolardi.
 *
 * ⚠️ HUDUD NOMI SOZLAMADAN OLINADI: maketda "Andijon" yozilgan,
 * lekin panel boshqa viloyatga ham o'rnatiladi. Qattiq yozilsa,
 * Namangandagi xodim o'z panelida begona shahar nomini
 * ko'rardi.
 */

import { Check } from "lucide-react";

import { useSettings } from "@/features/reports/api";

export const PromoCard = () => {
  const settings = useSettings();

  /**
   * ⚠️ BIRINCHI SO'Z: "Andijon Viloyati Hokimligi" → "Andijon".
   * To'liq nom qo'yilsa, jumla "Birgalikda yanada yaxshi
   * Andijon Viloyati Hokimligi uchun!" bo'lib, ma'nosini
   * yo'qotardi.
   */
  const region = (settings.data?.orgName ?? "Andijon").trim().split(/\s+/)[0];

  return (
    <div className="promo-card relative h-full min-h-[11rem] overflow-hidden rounded-2xl border border-[hsl(var(--rail-border))] shadow-card">
      {/*
        ⚠️ SURAT O'Z NISBATIDAGI KONTEYNERDA
        (`aspect-[562/605]`): ravoq — TIK surat va u butun
        kartaga "cover" bilan solinsa, cho'qqisi ham, poydevori
        ham qirqilib, o'rtadagi ustunlargina qolardi. O'z
        nisbatida esa ravoq butun ko'rinadi va kartaning o'ng
        chekkasini egallaydi — maketdagi kabi.

        ⚠️ AYNI SHU KONTEYNER chetni yumshatuvchi niqobga ham
        kerak: niqob FOIZDA o'lchanadi va butun kartaga
        qo'yilsa, o'tish suratdan chapda tugab, keskin chet
        qolardi.
      */}
      <div
        aria-hidden
        className="photo-fade-x pointer-events-none absolute inset-y-0 right-0 aspect-[562/605] bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url(/images/promo-arch.jpg)" }}
      />
      <div aria-hidden className="promo-shade absolute inset-0" />
      <div aria-hidden className="promo-vignette absolute inset-0 rounded-2xl" />

      <div className="relative flex h-full items-center gap-4 p-4 sm:gap-5 sm:p-5">
        {/*
          ⚠️ HALQA ICHIDAGI BELGI, to'ldirilgan doira EMAS:
          maketdagi kabi. To'ldirilgan yashil doira surat ustida
          "tugma" bo'lib ko'rinib, bosilmagani uchun odamni
          chalg'itardi.

          ⚠️ YONISH EFFEKTI (`shadow`) — maketdan: u belgini
          suratdan AJRATADI. Usiz halqa daraxtlar fonida
          yo'qolardi.
        */}
        <span className="grid size-16 shrink-0 place-items-center rounded-full border-[5px] border-green-500 text-green-400 shadow-[0_0_28px_rgba(34,197,94,0.55)] sm:size-[4.5rem]">
          <Check className="size-8 sm:size-9" strokeWidth={3.5} />
        </span>

        <div className="min-w-0">
          <p className="text-lg font-bold leading-snug text-white sm:text-xl">
            Xalq murojaatlariga
            <br />
            doimiy e&apos;tibor!
          </p>
          <p className="mt-2 text-xs text-white/80 sm:text-sm">
            Birgalikda yanada yaxshi {region} uchun!
          </p>
        </div>
      </div>
    </div>
  );
};
