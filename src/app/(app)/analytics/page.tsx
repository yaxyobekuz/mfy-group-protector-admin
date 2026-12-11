"use client";

/**
 * CHUQUR TAHLIL — MUROJAATLAR VA SIGNALLAR KESIMI.
 *
 * ── NIMA UCHUN ALOHIDA SAHIFA ─────────────────────────────────
 *
 * ⚠️ BU BLOKLAR AVVAL BOSHQARUV PANELINING TABLARI EDI. Mijoz
 * bergan maketda (`dashboard.PNG`) tab qatori yo'q va panel
 * bitta ekranga sig'ishi kerak — tab qatori esa maketdagi
 * to'rtinchi qatorni ekrandan chiqarib yuborardi.
 *
 * ⚠️ SHUNCHAKI O'CHIRIB TASHLANMADI: bu yerdagi ko'rsatkichlar
 * (AI tahlili qanday ketyapti, qaysi yo'nalishda qancha
 * murojaat yopilmagan) panelning boshqa HECH QAYERIDA yo'q.
 * Ular o'chirilsa, tizimning yarmi ko'rinmas bo'lib qolardi.
 *
 * ⚠️ TAB URL'DA SAQLANADI (`?tab=`): havola ulashilganda yoki
 * sahifa yangilanganda xodim O'SHA kesimda qoladi. Faqat
 * `useState` bo'lsa, murojaatni ochib, orqaga qaytgan odam yana
 * birinchi tabdan boshlardi.
 *
 * ⚠️ FAOL TAB O'Z HOOKLARINI O'ZI OLADI: Radix faol bo'lmagan
 * tabni UMUMAN chizmaydi, ya'ni uning so'rovlari ham faqat
 * ochilganda ketadi.
 *
 * ⚠️ RUXSATI YO'Q TAB KO'RSATILMAYDI, lekin himoya SERVERDA:
 * menyuni yashirish — qulaylik, xavfsizlik emas.
 */

import { useMemo } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

import { useSession } from "@/entities/session/auth-provider";
import { EmptyState } from "@/shared/ui/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { IssuesTab } from "@/widgets/dashboard/issues-tab";
import { SignalsTab } from "@/widgets/dashboard/signals-tab";
import { DirectionBreakdownCard } from "@/features/reports/direction-breakdown-card";
import { SvodDownloadButton } from "@/features/reports/svod-download";
import { PageHeader } from "@/widgets/page-header/page-header";

interface AnalyticsTab {
  value: string;
  label: string;
  permission: string;
}

const TABS: AnalyticsTab[] = [
  { value: "issues", label: "Murojaatlar", permission: "issues.view" },
  { value: "signals", label: "Signallar", permission: "signals.view" },
];

export default function AnalyticsPage() {
  const { can } = useSession();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const visible = useMemo(
    () => TABS.filter((tab) => can(tab.permission)),
    [can],
  );

  /**
   * ⚠️ URL'DAGI NOTANISH YOKI YOPIQ TAB — BIRINCHI OCHIQ TABGA
   * TUSHADI: aks holda havola bo'sh ekran ochib, u "tizim
   * buzilgan" dek ko'rinardi.
   */
  const requested = searchParams.get("tab");
  const active =
    visible.find((tab) => tab.value === requested)?.value ??
    visible[0]?.value ??
    "issues";

  /**
   * ⚠️ `replace` va `scroll: false`: tab almashtirish —
   * ko'rinish o'zgarishi, navigatsiya emas.
   */
  const select = (value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    next.set("tab", value);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };

  if (visible.length === 0) {
    return (
      <EmptyState
        title="Sizda tahlil bo'limiga ruxsat yo'q"
        hint="Ma'muriyatga murojaat qiling — ular ruxsatlarni Adminlar bo'limida beradi."
      />
    );
  }

  return (
    <>
      <PageHeader title="Tahlil" actions={<SvodDownloadButton />} />

      <Tabs value={active} onValueChange={select}>
        <TabsList className="mb-3 max-w-full overflow-x-auto overflow-y-hidden">
          {visible.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {can("issues.view") ? (
          <TabsContent value="issues">
            <IssuesTab />
          </TabsContent>
        ) : null}

        {can("signals.view") ? (
          <TabsContent value="signals">
            <SignalsTab />
          </TabsContent>
        ) : null}
      </Tabs>
      <div className="mt-6">
        <DirectionBreakdownCard />
      </div>
    </>
  );
}
