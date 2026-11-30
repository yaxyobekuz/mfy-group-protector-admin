"use client";

/**
 * "MUROJAATLAR" TABI — RASMIY NAVBAT QANDAY KETYAPTI.
 *
 * ⚠️ "ASOSIY" TABDAN FARQI — CHUQURLIK, TAKRORLASH EMAS. Asosiy
 * tab "hozir nima kutyapti" degan savolga javob beradi (holatlar
 * va sonlar); bu yerda esa navbatning SIFATI o'lchanadi: javob
 * tezligi, muddatda bajarilgani, murojaat QAYERDAN kelayotgani va
 * kim ko'p yozayotgani.
 *
 * ⚠️ MANBA KESIMI — SHU TABNING ASOSIY QO'SHIMCHASI: "51 murojaat"
 * degan son qayerdan kelgani bilan BOSHQACHA o'qiladi. Hammasi
 * paneldan kiritilgan bo'lsa, demak fuqaro ilovani ishlatmayapti
 * va tarqatma kerak; hammasi signaldan bo'lsa, demak odamlar
 * to'g'ridan-to'g'ri yozmayapti.
 *
 * ⚠️ MANBA SONLARI RO'YXAT SO'ROVIDAN OLINADI (`limit: 1` →
 * `total`), `IssueStats` dan emas: unda bunday kesim yo'q va
 * bitta son uchun yangi endpoint yozish ortiqcha bo'lardi.
 * Qamrov esa ayni (`/issues` xodim qamrovi bilan kesadi), ya'ni
 * son ro'yxatdagi bilan HAR DOIM bir xil.
 */

import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Copy,
  Gauge,
  Hourglass,
  Keyboard,
  MapPinOff,
  MessageSquareWarning,
  Percent,
  Radio as RadioIcon,
  Smartphone,
  TrendingUp,
  TriangleAlert,
  Trophy,
} from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import { useIssueStats, useIssues } from "@/features/issues/api";
import {
  useCategoryReport,
  useDailyReport,
  useMobileReport,
} from "@/features/reports/api";
import { ChartFrame } from "@/widgets/dashboard/chart-frame";
import { CategoryBars } from "@/widgets/dashboard/category-bars";
import { MiniStat, NoData, StatRow } from "@/widgets/dashboard/parts";
import { StatusDonut } from "@/widgets/dashboard/status-donut";
import { TrendChart } from "@/widgets/dashboard/trend-chart";
import { StatTile } from "@/widgets/stat-tile/stat-tile";

/**
 * ⚠️ `limit: 1` — FAQAT SON KERAK: ro'yxatning o'zi bu yerda
 * ko'rsatilmaydi va 50 ta murojaatni tashish bekorga trafik
 * bo'lardi.
 */
const COUNT_ONLY = { limit: 1 } as const;

export const IssuesTab = () => {
  const { can } = useSession();

  const stats = useIssueStats();
  const suspicious = useIssues({ ...COUNT_ONLY, suspicious: true });
  const duplicates = useIssues({ ...COUNT_ONLY, duplicates: true });

  const fromMobile = useIssues({ ...COUNT_ONLY, source: "mobile" });
  const fromBot = useIssues({ ...COUNT_ONLY, source: "bot" });
  const fromSignal = useIssues({ ...COUNT_ONLY, source: "signal" });
  const fromPanel = useIssues({ ...COUNT_ONLY, source: "manual" });

  // ⚠️ `/reports/*` — `reports.view` TALAB QILADI.
  const daily = useDailyReport(30);
  const categories = useCategoryReport({});
  const mobile = useMobileReport({});

  const totals = daily.data?.reduce(
    (acc, point) => ({
      total: acc.total + point.total,
      resolved: acc.resolved + point.resolved,
    }),
    { total: 0, resolved: 0 },
  );

  const monthRate =
    totals && totals.total > 0
      ? `${Math.round((totals.resolved / totals.total) * 100)}%`
      : "—";

  return (
    <div className="grid auto-rows-min items-start gap-3 lg:grid-cols-12">
      {/* ══ 1. KECHIKKANLAR + OXIRGI OY ══════════════════════ */}
      {/*
        ⚠️ TO'LDIRILGAN PLITKA — KECHIKKANLAR, "YANGI" EMAS: yangi
        murojaat kelishi NORMAL hol va u "Asosiy" tabda allaqachon
        birinchi o'rinda turadi. Bu tabning savoli esa boshqa —
        navbat yomon ketyaptimi; unga javob beradigan yagona raqam
        muddati o'tganlar soni.
      */}
      <div className="self-stretch lg:col-span-3">
        <StatTile
          label="Muddati o'tib ketgan"
          value={stats.data?.overdue ?? "—"}
          icon={AlertTriangle}
          featured
          hint={
            stats.data?.open
              ? `${stats.data.open} ta murojaat hali yopilmagan`
              : undefined
          }
          href="/issues?overdue=true"
        />
      </div>

      <ChartFrame title="Oxirgi 30 kunda" className="lg:col-span-9">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <MiniStat
            icon={TrendingUp}
            label="Kelgan murojaat"
            value={totals?.total ?? "—"}
          />
          <MiniStat
            icon={CheckCircle2}
            label="Hal qilingan"
            value={totals?.resolved ?? "—"}
            tone="primary"
          />
          <MiniStat
            icon={Gauge}
            label="Kuniga o'rtacha"
            value={
              totals && daily.data?.length
                ? Math.round(totals.total / daily.data.length)
                : "—"
            }
          />
          <MiniStat icon={Percent} label="Nechi foizi hal qilingan" value={monthRate} />
          {/*
            ⚠️ JAVOB TEZLIGI ULUSH BILAN YONMA-YON: "400 ta kelgan,
            380 tasi hal qilingan" degan juftlik yaxshi ko'rinadi,
            lekin javob to'qqiz kunda berilgan bo'lsa — xizmat yomon
            ishlayapti. Ikkisi ajralsa, bu farq ko'rinmasdi.
          */}
          <MiniStat
            icon={Clock}
            label="O'rtacha javob vaqti"
            value={
              mobile.data?.avgResponseHours != null
                ? `${mobile.data.avgResponseHours} soat`
                : "—"
            }
          />
          <MiniStat
            icon={Hourglass}
            label="Muddatida bajarilgani"
            value={
              mobile.data?.slaOnTimeRate != null
                ? `${mobile.data.slaOnTimeRate}%`
                : "—"
            }
            tone="primary"
          />
        </div>
      </ChartFrame>

      {/* ══ 2. OQIM + HOLATLAR ═══════════════════════════════ */}
      {can("reports.view") ? (
        <ChartFrame title="Murojaat oqimi" className="lg:col-span-8">
          {daily.data && daily.data.length > 0 ? (
            <TrendChart data={daily.data} />
          ) : (
            <NoData />
          )}
        </ChartFrame>
      ) : null}

      <ChartFrame
        title="Holat taqsimoti"
        href="/issues"
        hrefLabel="Ro'yxat"
        className="lg:col-span-4"
      >
        <StatusDonut counts={stats.data} />
      </ChartFrame>

      {/* ══ 3. YO'NALISH + MANBA ═════════════════════════════ */}
      {can("reports.view") ? (
        <ChartFrame title="Eng ko'p yo'nalishlar" className="lg:col-span-6">
          {/*
            ⚠️ OTA YO'NALISH NOMI SHU TABDA QOLADI ("Asosiy" da
            yo'q): bu to'liq kenglikdagi tahlil ro'yxati va u yerda
            "Ichimlik suvi" bilan "Issiqlik ta'minoti" ni ajratish
            kerak bo'ladi — ikkisi ikki boshqa tashkilot.

            ⚠️ QIZIL ROZETKA — MUDDATI O'TGANLARI: "400 ta murojaat"
            yo'nalish yomon ishlayotganini bildirmaydi, "400 tadan
            120 tasi muddatdan o'tgan" esa bildiradi.
          */}
          <CategoryBars
            rows={(categories.data ?? []).map((row) => ({
              id: row.categoryId,
              name: row.parentName ? `${row.parentName} → ${row.name}` : row.name,
              color: row.color,
              icon: row.icon,
              count: row.count,
              overdue: row.overdue,
            }))}
            limit={7}
          />
        </ChartFrame>
      ) : null}

      <ChartFrame title="Murojaat qayerdan kelgan" className="lg:col-span-6">
        <div className="grid grid-cols-2 gap-2">
          <MiniStat
            icon={Smartphone}
            label="Ilovadan"
            value={fromMobile.data?.total ?? "—"}
            tone="primary"
            href="/issues?source=mobile"
          />
          <MiniStat
            icon={Bot}
            label="Bot orqali"
            value={fromBot.data?.total ?? "—"}
            href="/issues?source=bot"
          />
          {/*
            ⚠️ SIGNALDAN KELGANI ALOHIDA: uni fuqaro emas, XODIM
            ochgan — AI guruhda topgan gapni ko'rib, murojaatga
            aylantirgan. Ilovadan kelgani bilan bitta songa
            qo'shilsa, "aholi o'zi yozyapti" degan noto'g'ri
            xulosa chiqardi.
          */}
          <MiniStat
            icon={RadioIcon}
            label="Guruhdagi signaldan"
            value={fromSignal.data?.total ?? "—"}
            href="/issues?source=signal"
          />
          <MiniStat
            icon={Keyboard}
            label="Panelda qo'lda kiritilgan"
            value={fromPanel.data?.total ?? "—"}
            href="/issues?source=manual"
          />
        </div>
      </ChartFrame>

      {/* ══ 4. FAOL FUQAROLAR + TEKSHIRUV ════════════════════ */}
      {can("citizens.view") && can("reports.view") ? (
        <ChartFrame
          title="Eng ko'p murojaat yozganlar"
          href="/rating"
          hrefLabel="Reyting"
          className="lg:col-span-6"
        >
          {(mobile.data?.topCitizens.length ?? 0) === 0 ? (
            <NoData text="Hali murojaat yozilmagan" />
          ) : (
            <div className="space-y-0.5">
              {mobile.data?.topCitizens.slice(0, 6).map((citizen) => (
                <StatRow
                  key={citizen.id}
                  label={citizen.name}
                  value={`${citizen.appeals} ta`}
                  href={`/citizens/${citizen.id}`}
                />
              ))}
            </div>
          )}
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ UCHALASI BIR XIL YO'L BILAN HAL QILINMAYDI, shuning
        uchun uchta alohida havola:
          hududsiz  →  MFY biriktirish (tuman xodimi uni ko'rmaydi)
          shubhali  →  o'qib ko'rish (matni mazmunsiz)
          takroriy  →  bittasini hal qilish (javob hammasiga boradi)

        ⚠️ KARTA FAQAT SON BO'LSA KO'RINADI: hammasi nol bo'lgan
        toza navbatda bu bo'lim panelni bekorga uzaytirardi.
      */}
      {(stats.data?.unassignedMahalla ?? 0) > 0 ||
      (suspicious.data?.total ?? 0) > 0 ||
      (duplicates.data?.total ?? 0) > 0 ? (
        <ChartFrame title="Admin tekshiruvi kerak" className="lg:col-span-6">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {stats.data?.unassignedMahalla ? (
              <MiniStat
                icon={MapPinOff}
                label="Qaysi MFY ekani noma'lum"
                value={stats.data.unassignedMahalla}
                tone="warning"
                href="/issues"
              />
            ) : null}

            {suspicious.data?.total ? (
              <MiniStat
                icon={TriangleAlert}
                label="Matni mazmunsiz"
                value={suspicious.data.total}
                tone="warning"
                href="/issues?suspicious=true"
              />
            ) : null}

            {duplicates.data?.total ? (
              <MiniStat
                icon={Copy}
                label="Takroriy — bitta hodisa"
                value={duplicates.data.total}
                href="/issues?duplicates=true"
              />
            ) : null}
          </div>
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ ILOVA KESIMI ENG PASTDA: u butun navbatning emas, faqat
        fuqaro yo'lining o'lchovi. Tepada tursa, "jami" raqamlar
        bilan aralashib, ikkisi bitta narsa deb o'qilardi.
      */}
      {can("citizens.view") && can("reports.view") ? (
        <ChartFrame title="Ilova va bot orqali kelganlar" className="lg:col-span-6">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat
              icon={Smartphone}
              label="Jami"
              value={mobile.data?.total ?? "—"}
              href="/issues?source=mobile"
            />
            <MiniStat
              icon={MessageSquareWarning}
              label="Hali yopilmagan"
              value={mobile.data?.open ?? "—"}
            />
            <MiniStat
              icon={AlertTriangle}
              label="Muddati o'tib ketgan"
              value={mobile.data?.overdue ?? "—"}
              tone={mobile.data?.overdue ? "danger" : "default"}
            />
            <MiniStat
              icon={Trophy}
              label="Faol fuqarolar"
              value={mobile.data?.citizens.recent ?? "—"}
              href="/citizens"
            />
          </div>
        </ChartFrame>
      ) : null}
    </div>
  );
};
