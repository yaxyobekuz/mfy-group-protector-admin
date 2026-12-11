"use client";

/**
 * BOSHQARUV PANELI — BITTA EKRAN, MIJOZ MAKETI BO'YICHA.
 *
 * ── NIMA UCHUN TABLAR OLIB TASHLANDI ──────────────────────────
 *
 * ⚠️ AVVAL SAHIFA UCH TABDAN IBORAT EDI ("Asosiy", "Murojaatlar",
 * "Signallar"). Mijoz `dashboard.PNG` maketini berib, "tungi
 * mavzuda AYNAN shunday bo'lsin" dedi — maketda esa tab qatori
 * YO'Q: sarlavha bannerining ostidan darhol ko'rsatkich
 * kartalari boshlanadi.
 *
 * ⚠️ TAB QATORI QOLDIRILSA, u ~34px joy egallab, maketdagi to'rt
 * qatorni bitta ekrandan pastga surib yuborardi — ya'ni
 * maketning asosiy sharti buzilardi.
 *
 * ⚠️ LEKIN TAB MAZMUNI O'CHIRILMADI: "Murojaatlar" va
 * "Signallar" chuqur kesimlari `/analytics` sahifasiga
 * ko'chirildi va yon menyuda "Tahlil" bandi bilan ochiladi.
 * Ular shunchaki o'chirilsa, AI signallarining kundalik
 * ko'rsatkichlari panelda umuman ko'rinmay qolardi.
 *
 * ⚠️ ESKI HAVOLALAR BUZILMAYDI: `/?tab=issues` ko'rinishidagi
 * manzil `/analytics?tab=issues` ga YO'NALTIRILADI. Xodimlar
 * bunday havolalarni bir-biriga yuborgan bo'lishi mumkin va
 * ular bo'sh ekran ochsa, "panel ishlamayapti" deb
 * o'ylashardi.
 */

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useSession } from "@/entities/session/auth-provider";
import { EmptyState } from "@/shared/ui/states";
import { HeroBanner } from "@/widgets/dashboard/hero-banner";
import { DirectionBreakdownCard } from "@/features/reports/direction-breakdown-card";
import { OverviewTab } from "@/widgets/dashboard/overview-tab";

export default function DashboardPage() {
  const { can } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const legacyTab = searchParams.get("tab");

  useEffect(() => {
    /**
     * ⚠️ `replace`, `push` EMAS: eski manzil tarixda qolmasligi
     * kerak — aks holda "orqaga" tugmasi odamni yana shu
     * yo'naltirishga qaytarib, halqa hosil qilardi.
     */
    if (legacyTab === "issues" || legacyTab === "signals") {
      router.replace(`/analytics?tab=${legacyTab}`);
    }
  }, [legacyTab, router]);

  /**
   * ⚠️ HECH QANDAY RUXSAT BO'LMASA — ANIQ XABAR. Bo'sh ekran
   * ko'rsatilsa, xodim "tizim buzilgan" deb o'ylardi; aslida
   * ma'muriyat unga hali ruxsat bermagan.
   */
  const hasAnyAccess =
    can("signals.view") || can("issues.view") || can("groups.view");

  if (!hasAnyAccess) {
    return (
      <EmptyState
        title="Sizga hali hech qanday bo'lim ochilmagan"
        hint="Ma'muriyatga murojaat qiling — ular ruxsatlarni Adminlar bo'limida beradi."
      />
    );
  }

  return (
    <div className="space-y-3">
      <HeroBanner />
      <OverviewTab />
      <DirectionBreakdownCard />
    </div>
  );
}
