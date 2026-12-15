"use client";

/**
 * BOSHQARUV PANELI — MIJOZ MAKETI (`dashboard.PNG`) BO'YICHA.
 *
 * ── TARTIB MAKETDAN, "yaxshiroq" dan EMAS ────────────────────
 *
 * ⚠️ TO'RT QATOR, 12 USTUNLI TO'R:
 *
 *   1) 3+3+3+3  — to'rt ko'rsatkich kartasi
 *   2) 8+4      — dinamika grafigi | viloyat reytingi
 *   3) 3+3+2+4  — halqa | tumanlar | muhim | tezkor
 *   4) 7+5      — so'nggi murojaatlar | targ'ibot
 *
 * Bu nisbatlar maketdan PIKSEL BO'YICHA o'lchab olingan. Ular
 * "chiroyliroq" ko'ringani uchun yaxlitlanmaydi: mijoz aynan shu
 * ekranni tasdiqlagan.
 *
 * ⚠️ MAKETDAGI TO'RT QATOR BITTA EKRANGA SIG'ADI va bu shart:
 * panel "hozir nima kutib turibdi" degan savolga javob beradi.
 * Javobni ko'rish uchun pastga surish kerak bo'lsa, u javob
 * bo'lishdan to'xtaydi.
 *
 * ⚠️ MAKETDAN TASHQARIDAGI BLOKLAR PASTDA QOLDI (qamrov,
 * xavfsizlik qalqoni, auditoriya, admin tekshiruvi). Ular
 * maketda yo'q, lekin ULAR BO'LMASA tizimning yarmi — AI
 * signallari, guruh qamrovi, zararli xabarlar — panelda
 * umuman ko'rinmay qolardi. Shuning uchun ular O'CHIRILMADI,
 * birinchi ekrandan PASTGA tushirildi: maketdagi ekran
 * buzilmaydi, ma'lumot esa yo'qolmaydi.
 *
 * ⚠️ HAR BLOK O'Z RUXSATINI O'ZI TEKSHIRADI (`can`): menyuni
 * yashirish — qulaylik, xavfsizlik emas. Himoya serverda.
 */

import { useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Flame,
  Hourglass,
  ListOrdered,
  Mail,
  MapPin,
  MapPinOff,
  Megaphone,
  MessageSquare,
  MessagesSquare,
  Network,
  Radio as RadioIcon,
  Send,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  TriangleAlert,
  UserCircle,
  Users,
  Zap,
} from "lucide-react";
import { useTheme } from "next-themes";

import { useSession } from "@/entities/session/auth-provider";
import { useCoverageReport } from "@/features/coverage/api";
import { useGroupStats } from "@/features/groups/api";
import { useIssueStats, useIssues } from "@/features/issues/api";
import { useSecurityStats } from "@/features/security/api";
import { useSignalCounts } from "@/features/signals/api";
import {
  useCategoryReport,
  useDailyReport,
  useDistrictMap,
  useMobileReport,
} from "@/features/reports/api";
import { chartColors } from "@/shared/config/chart-colors";
import { formatPeople } from "@/shared/config/labels";
import { CategoryBars } from "@/widgets/dashboard/category-bars";
import { CategoryDonut } from "@/widgets/dashboard/category-donut";
import { ChartFrame } from "@/widgets/dashboard/chart-frame";
import { KpiCard } from "@/widgets/dashboard/kpi-card";
import { DotRow, MiniStat, NoData, StatRow, TileStat } from "@/widgets/dashboard/parts";
import { PeriodSelect } from "@/widgets/dashboard/period-select";
import { PromoCard } from "@/widgets/dashboard/promo-card";
import { RankTable } from "@/widgets/dashboard/rank-table";
import { RecentIssues } from "@/widgets/dashboard/recent-issues";
import { TrendChart } from "@/widgets/dashboard/trend-chart";

/** ⚠️ `limit: 1` — faqat JAMI kerak, ro'yxat emas. */
const COUNT_ONLY = { limit: 1 } as const;

/**
 * ⚠️ 60 KUN, 30 EMAS: "o'tgan oyga nisbatan" degan savol uchun
 * IKKI oy kerak — oxirgi 30 kun va undan oldingi 30 kun. Bitta
 * so'rov ikkalasini ham beradi; ikki so'rov yuborilsa, chegara
 * sanasi ikki joyda hisoblanib, ular albatta ajralib ketardi.
 */
const COMPARE_DAYS = 60;

export const OverviewTab = () => {
  const { can, isProvinceWide, user } = useSession();
  const singleDirection = user?.role === "viewer" && isProvinceWide && !!user.assignedCategoryIds?.length;
  const { resolvedTheme } = useTheme();
  const palette = chartColors(resolvedTheme === "dark");

  /**
   * ⚠️ ZAXIRA RANG SHART: TypeScript shkaladagi indeksni
   * `string | undefined` deb biladi (`noUncheckedIndexedAccess`)
   * va shkala qisqartirilsa, nuqta RANGSIZ qolib, ko'rinmay
   * ketardi — ya'ni bu tekshiruv xayoliy emas.
   */
  const dot = (index: number) => palette[index % palette.length] ?? "#3b9eff";

  const [days, setDays] = useState<number>(30);

  const issueStats = useIssueStats();
  const signalCounts = useSignalCounts();
  const groupStats = useGroupStats(can("groups.view"));

  const daily = useDailyReport(days);
  const compare = useDailyReport(COMPARE_DAYS);
  const mobile = useMobileReport({});
  const categories = useCategoryReport({});
  const districts = useDistrictMap({});
  const coverage = useCoverageReport(can("reports.view") && !singleDirection);
  const security = useSecurityStats(can("security.view"));

  const suspicious = useIssues({ ...COUNT_ONLY, suspicious: true });
  const duplicates = useIssues({ ...COUNT_ONLY, duplicates: true });

  const fromMobile = useIssues({ ...COUNT_ONLY, source: "mobile" });
  const fromBot = useIssues({ ...COUNT_ONLY, source: "bot" });
  const fromSignal = useIssues({ ...COUNT_ONLY, source: "signal" });
  const fromPanel = useIssues({ ...COUNT_ONLY, source: "manual" });

  const recent = useIssues({ limit: 4 });

  const stats = issueStats.data;
  const totalIssues = stats
    ? stats.new + stats.in_progress + stats.resolved + stats.rejected
    : null;

  /** Jamidagi ulush — maketdagi "84.5%". */
  const share = (part: number | undefined, whole: number | null): number | null =>
    part != null && whole && whole > 0
      ? Math.round((part / whole) * 1000) / 10
      : null;

  // ── O'tgan oyga solishtirish ──────────────────────────────
  const half = Math.floor(COMPARE_DAYS / 2);
  const points = compare.data ?? [];
  const sum = (rows: typeof points, pick: (row: (typeof points)[number]) => number) =>
    rows.reduce((acc, row) => acc + pick(row), 0);

  const recentHalf = points.slice(half);
  const earlierHalf = points.slice(0, half);

  /**
   * ⚠️ MA'LUMOT TO'LIQ BO'LMASA — `null`, NOL EMAS: tizim
   * yangi o'rnatilgan bo'lsa, 60 kunlik tarix yo'q va "−100%"
   * ko'rsatish mutlaqo yolg'on bo'lardi.
   */
  const growth = (pick: (row: (typeof points)[number]) => number): number | null => {
    if (points.length < COMPARE_DAYS) return null;
    const before = sum(earlierHalf, pick);
    if (before === 0) return null;
    return Math.round(((sum(recentHalf, pick) - before) / before) * 1000) / 10;
  };

  const prevTotal = points.length >= COMPARE_DAYS ? sum(earlierHalf, (r) => r.total) : null;
  const prevResolved =
    points.length >= COMPARE_DAYS ? sum(earlierHalf, (r) => r.resolved) : null;
  const prevOverdue =
    points.length >= COMPARE_DAYS ? sum(earlierHalf, (r) => r.overdue) : null;

  const lastMonth = (value: number | null) =>
    value !== null ? `O'tgan oy: ${value.toLocaleString("ru-RU")}` : undefined;

  const districtRows = (districts.data?.districts ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    value: row.issues,
  }));

  const guardTotal = security.data?.totalGroups ?? 0;
  const coverageRate = coverage.data?.totals.coverageRate;

  /**
   * O'RTACHA JAVOB VAQTI — KUNDA.
   *
   * ⚠️ MAKETDA "4.8 kun", server esa SOATDA beradi. Soatda
   * ko'rsatilsa ("115 soat"), odam uni kunga o'zi bo'lishi
   * kerak bo'lardi — holbuki muddatlar panelda KUN bilan
   * o'lchanadi.
   */
  const answerDays =
    mobile.data?.avgResponseHours != null
      ? `${(Math.round((mobile.data.avgResponseHours / 24) * 10) / 10).toFixed(1)} kun`
      : "—";

  const answered =
    stats != null ? stats.resolved + stats.rejected : null;

  return (
    /*
      ⚠️ UCH POG'ONA: 1 → 2 → 12 USTUN. Maketdagi 12 ustunli
      to'r faqat KATTA ekranda ma'noga ega. Planshetda u ikkiga
      tushadi, telefonda bitta ustun qoladi — aks holda
      "Tezkor ma'lumotlar" ning to'rt plitkasi 90px ga siqilib,
      raqamlar o'qilmay qolardi.

      ⚠️ ORALIQ POG'ONADA `sm:col-span-1/2` ISHLATILADI,
      `sm:col-span-6` EMAS: ikki ustunli to'rda 6 ta ustunni
      so'rash brauzerda YASHIRIN ustunlar yaratib, qatorlarni
      siljitib yuborardi.
    */
    <div className="grid auto-rows-min grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
      {/* ══ 1-QATOR: TO'RT KO'RSATKICH ══════════════════════ */}
      {can("issues.view") ? (
        <>
          <div className="sm:col-span-1 lg:col-span-3">
            <KpiCard
              label="Jami murojaatlar"
              value={totalIssues}
              icon={Mail}
              tone="blue"
              caption={lastMonth(prevTotal)}
              delta={growth((row) => row.total)}
              href="/issues"
            />
          </div>
          <div className="sm:col-span-1 lg:col-span-3">
            <KpiCard
              label="Hal qilingan"
              value={stats?.resolved}
              icon={CheckCircle2}
              tone="green"
              caption={lastMonth(prevResolved)}
              share={share(stats?.resolved, totalIssues)}
              href="/issues?status=resolved"
            />
          </div>
          <div className="sm:col-span-1 lg:col-span-3">
            <KpiCard
              label="Jarayonda"
              value={stats?.in_progress}
              icon={Hourglass}
              tone="amber"
              /*
                ⚠️ BU YERDA "O'TGAN OY" YO'Q: server jarayondagi
                murojaatlarning TARIXINI saqlamaydi (faqat joriy
                holat). Taxminiy raqam yozilsa, u maketdagi
                boshqa uchta kartaga o'xshab ishonchli
                ko'rinardi — lekin yolg'on bo'lardi.
              */
              caption={`Hali yopilmagan: ${stats?.open ?? 0}`}
              share={share(stats?.in_progress, totalIssues)}
              href="/issues?status=in_progress"
            />
          </div>
          <div className="sm:col-span-1 lg:col-span-3">
            <KpiCard
              label="Muddati o'tgan"
              value={stats?.overdue}
              icon={Clock}
              tone="red"
              caption={lastMonth(prevOverdue)}
              share={share(stats?.overdue, totalIssues)}
              href="/issues?overdue=true"
            />
          </div>
        </>
      ) : null}

      {/* ══ 2-QATOR: DINAMIKA | VILOYAT REYTINGI ════════════ */}
      {can("reports.view") ? (
        <ChartFrame
          title="Murojaatlar dinamikasi"
          icon={BarChart3}
          tone="sky"
          className="sm:col-span-2 lg:col-span-8"
          action={<PeriodSelect value={days} onChange={setDays} />}
        >
          {daily.data && daily.data.length > 0 ? (
            <TrendChart data={daily.data} />
          ) : (
            <NoData />
          )}
        </ChartFrame>
      ) : null}

      {can("reports.view") ? (
        <ChartFrame
          title={isProvinceWide ? "Viloyat bo‘yicha murojaatlar" : "Yo‘nalishlar bo‘yicha murojaatlar"}
          icon={ListOrdered}
          tone="sky"
          href="/map"
          hrefLabel="Barchasi"
          className="sm:col-span-2 lg:col-span-4"
        >
          <RankTable rows={isProvinceWide ? districtRows : (categories.data ?? []).map(row => ({id:row.categoryId, name:row.name, value:row.count}))} nameHeader={isProvinceWide ? "Tuman / Shahar" : "Yo‘nalish"} limit={7} />
        </ChartFrame>
      ) : null}

      {/* ══ 3-QATOR: HALQA | TUMANLAR | MUHIM | TEZKOR ══════ */}
      {can("reports.view") ? (
        <ChartFrame
          title="Murojaatlarning yo'nalishlari"
          icon={Send}
          tone="blue"
          className="sm:col-span-1 lg:col-span-3"
        >
          <CategoryDonut
            rows={(categories.data ?? []).map((row) => ({
              id: row.categoryId,
              name: row.name,
              color: row.color,
              count: row.count,
            }))}
            limit={4}
          />
        </ChartFrame>
      ) : null}

      {!isProvinceWide ? (
        <ChartFrame title="Ijro muddatlari" icon={ListOrdered} tone="blue" href="/issues" hrefLabel="Barchasi" className="sm:col-span-1 lg:col-span-3">
          <dl className="divide-y divide-border text-sm">
            {[
              ["Muddati o‘tgan", issueStats.data?.overdue],
              ["24 soat ichida muddati tugaydi", issueStats.data?.dueSoon],
              ["Javob tasdiqlanishi kerak", issueStats.data?.replyPending],
              ["Jami ochiq", issueStats.data?.open],
            ].map(([label, count]) => (
              <div key={label} className="flex items-center justify-between gap-3 py-3">
                <dt>{label}</dt><dd className="text-lg font-semibold tabular-nums">{count ?? "—"}</dd>
              </div>
            ))}
          </dl>
        </ChartFrame>
      ) : can("reports.view") ? (
        <ChartFrame
          title="Tumanlar kesimida"
          icon={MapPin}
          tone="blue"
          href={singleDirection ? "/map" : "/coverage"}
          hrefLabel={null}
          className="sm:col-span-1 lg:col-span-3"
        >
          <CategoryBars
            rows={(districts.data?.districts ?? []).map((row) => ({
              id: row.id,
              name: row.name,
              color: null,
              icon: null,
              count: row.issues,
            }))}
            limit={6}
            hideIcon
            hrefBase="/issues?districtId="
          />
        </ChartFrame>
      ) : null}

      {can("issues.view") ? (
        /*
          ⚠️ MAKETDAGI SARLAVHA SAQLANDI ("Muhim ko'rsatkichlar"),
          mazmun esa HAQIQIY ma'lumotga almashtirildi: maketda bu
          blokda "1-qavat / 2-qavat / 3-qavat" degan namuna
          qatorlar bor va ularning tizimda mos keladigan narsasi
          YO'Q. Eng yaqin haqiqiy kesim — murojaat qaysi kanaldan
          kelgani: to'rt qator, rangli nuqta, o'ngda raqam —
          maketdagi shakl aynan saqlanadi.
        */
        <ChartFrame
          title="Muhim ko'rsatkichlar"
          icon={Flame}
          tone="amber"
          className="sm:col-span-1 lg:col-span-2"
        >
          <div>
            <DotRow
              color={dot(2)}
              label="Ilovadan"
              value={fromMobile.data?.total ?? "—"}
              href="/issues?source=mobile"
            />
            <DotRow
              color={dot(6)}
              label="Bot orqali"
              value={fromBot.data?.total ?? "—"}
              href="/issues?source=bot"
            />
            <DotRow
              color={dot(1)}
              label="Guruh signalidan"
              value={fromSignal.data?.total ?? "—"}
              href="/issues?source=signal"
            />
            <DotRow
              color={dot(5)}
              label="Panelda qo'lda"
              value={fromPanel.data?.total ?? "—"}
              href="/issues?source=manual"
            />
          </div>
        </ChartFrame>
      ) : null}

      <ChartFrame
        title="Tezkor ma'lumotlar"
        icon={Zap}
        tone="yellow"
        className="sm:col-span-1 lg:col-span-4"
      >
        <div className="grid grid-cols-2 gap-2">
          <TileStat
            icon={Thermometer}
            label="O'rtacha javob vaqti"
            value={answerDays}
            tone="warning"
          />
          <TileStat
            icon={AlertTriangle}
            label="Muddati o'tgan"
            value={stats?.overdue ?? "—"}
            tone="danger"
            href="/issues?overdue=true"
          />
          <TileStat
            icon={Check}
            label="Ijobiy natija"
            value={
              share(stats?.resolved, totalIssues) !== null
                ? `${share(stats?.resolved, totalIssues)}%`
                : "—"
            }
            tone="primary"
          />
          <TileStat
            icon={MessageSquare}
            label="Jami javoblar"
            value={answered ?? "—"}
            href="/issues?status=resolved"
          />
        </div>
      </ChartFrame>

      {/* ══ 4-QATOR: SO'NGGI MUROJAATLAR | TARG'IBOT ════════ */}
      {can("issues.view") ? (
        <ChartFrame
          title="So'nggi murojaatlar"
          icon={MessageSquare}
          tone="blue"
          href="/issues"
          hrefLabel="Barchasi"
          className="sm:col-span-2 lg:col-span-7"
        >
          <RecentIssues rows={recent.data?.items ?? []} />
        </ChartFrame>
      ) : null}

      <div className="sm:col-span-2 lg:col-span-5">
        <PromoCard />
      </div>

      {/* ══════════════════════════════════════════════════════
          MAKETDAN TASHQARIDAGI BLOKLAR — BIRINCHI EKRANDAN
          PASTDA. Fayl boshidagi izohga qarang: ular tizimning
          AI, qamrov va xavfsizlik qismlarini ko'rsatadigan
          yagona joy.
          ══════════════════════════════════════════════════════ */}
      {!singleDirection && (can("reports.view") || can("groups.view")) ? (
        <ChartFrame
          title="Qamrov va kuzatuv"
          icon={Network}
          tone="sky"
          href={can("reports.view") ? "/coverage" : "/groups"}
          hrefLabel={can("reports.view") ? "Qamrov" : "Guruhlar"}
          className="sm:col-span-1 lg:col-span-4"
        >
          <div className="space-y-0.5">
            {can("reports.view") && coverage.data ? (
              <>
                <StatRow
                  label="Viloyatdagi MFY soni"
                  value={coverage.data.totals.mahallaTotal}
                />
                <StatRow
                  label="Bot qo'shilgan MFY"
                  value={coverage.data.totals.covered}
                  tone="primary"
                />
                <StatRow
                  label="Bot yo'q MFY"
                  value={coverage.data.totals.notAttached}
                  tone={coverage.data.totals.notAttached ? "warning" : "default"}
                  href="/coverage"
                />
              </>
            ) : null}

            {can("groups.view") ? (
              <>
                <StatRow
                  label="Jami guruh va kanal"
                  value={groupStats.data?.total ?? "—"}
                />
                <StatRow
                  label="Bot o'qiydigan chat"
                  value={groupStats.data?.official ?? "—"}
                  tone="primary"
                  href="/groups?official=true"
                />
                <StatRow
                  label="AI tahlilini kutayotgan xabar"
                  value={groupStats.data?.pendingMessages ?? "—"}
                />
              </>
            ) : null}
          </div>
        </ChartFrame>
      ) : null}

      {can("security.view") ? (
        <ChartFrame
          title="Xavfsizlik qalqoni"
          icon={ShieldCheck}
          tone="green"
          href="/security"
          hrefLabel="Hodisalar"
          className="sm:col-span-1 lg:col-span-4"
        >
          <div className="grid grid-cols-2 gap-2">
            <MiniStat
              icon={ShieldCheck}
              label="O'chirilgan zararli xabar"
              value={security.data?.deleted ?? "—"}
              tone="primary"
            />
            <MiniStat
              icon={Clock}
              label="Oxirgi 24 soatda"
              value={security.data?.last24h ?? "—"}
            />
            <MiniStat
              icon={ShieldCheck}
              label="Himoya yoqilgan chat"
              value={
                security.data ? `${security.data.guardedGroups} / ${guardTotal}` : "—"
              }
            />
            <MiniStat
              icon={ShieldAlert}
              label="Yoqilgan, lekin ishlamayapti"
              value={security.data?.blindGroups ?? "—"}
              tone={security.data?.blindGroups ? "danger" : "default"}
              href="/groups"
            />
          </div>
        </ChartFrame>
      ) : null}

      {can("groups.view") || can("citizens.view") ? (
        <ChartFrame
          title="Auditoriya"
          icon={Users}
          tone="blue"
          className="sm:col-span-1 lg:col-span-4"
        >
          <div className="grid grid-cols-2 gap-2">
            {can("groups.view") ? (
              <>
                <MiniStat
                  icon={MessagesSquare}
                  label="Guruhlardagi odamlar"
                  value={
                    groupStats.data ? formatPeople(groupStats.data.groupMembers) : "—"
                  }
                  tone="primary"
                />
                {groupStats.data?.channels ? (
                  <MiniStat
                    icon={Megaphone}
                    label="Kanallarga obuna bo'lganlar"
                    value={formatPeople(groupStats.data.channelMembers)}
                    tone="primary"
                  />
                ) : null}
              </>
            ) : null}

            {can("citizens.view") && can("reports.view") ? (
              <>
                <MiniStat
                  icon={UserCircle}
                  label="Ilova va botdan foydalanayotganlar"
                  value={mobile.data?.citizens.total ?? "—"}
                  href="/citizens"
                />
                <MiniStat
                  icon={Users}
                  label="Oxirgi 30 kunda faol"
                  value={mobile.data?.citizens.recent ?? "—"}
                />
              </>
            ) : null}
          </div>
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ BU BLOK FAQAT ISH BO'LSA KO'RINADI: hammasi nol
        bo'lganda "Admin tekshiruvi kerak" sarlavhasi bo'sh
        karta bilan turib, har kuni "nimadir buzilganmi?" degan
        savol tug'dirardi.
      */}
      {can("issues.view") &&
      ((stats?.unassignedMahalla ?? 0) > 0 ||
        (suspicious.data?.total ?? 0) > 0 ||
        (duplicates.data?.total ?? 0) > 0 ||
        (groupStats.data?.unassigned ?? 0) > 0) ? (
        <ChartFrame
          title="Admin tekshiruvi kerak"
          icon={TriangleAlert}
          tone="red"
          className="sm:col-span-2 lg:col-span-12"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {stats?.unassignedMahalla ? (
              <MiniStat
                icon={MapPinOff}
                label="Qaysi MFY ekani noma'lum"
                value={stats.unassignedMahalla}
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
            {can("groups.view") && groupStats.data?.unassigned ? (
              <MiniStat
                icon={MessagesSquare}
                label="MFY si belgilanmagan chat"
                value={groupStats.data.unassigned}
                tone="warning"
                href="/groups?unassigned=true"
              />
            ) : null}
          </div>
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ YANGI SIGNAL — ALOHIDA QATOR EMAS, PASTDAGI ESLATMA:
        maketda signallar bloki yo'q, lekin yangi signal —
        xodim UCHUN ish. U "Tezkor ma'lumotlar" dagi plitkaga
        sig'maydi (u yerda to'rtta joy bor va to'rttasi ham
        maketdan), shuning uchun shu yerda turadi.
      */}
      {can("signals.view") && (signalCounts.data?.new ?? 0) > 0 ? (
        <ChartFrame
          title="AI signallari"
          icon={RadioIcon}
          tone="amber"
          href="/signals"
          hrefLabel="Signallar"
          className="sm:col-span-2 lg:col-span-12"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat
              icon={RadioIcon}
              label="Ko'rilmagan yangi signal"
              value={signalCounts.data?.new ?? "—"}
              tone="warning"
              href="/signals?status=new"
            />
            <MiniStat
              icon={Network}
              label={singleDirection ? "24 soat ichida muddat" : "MFY qamrovi"}
              value={singleDirection ? issueStats.data?.dueSoon ?? "—" : coverageRate != null ? `${coverageRate}%` : "—"}
              tone={(coverageRate ?? 100) < 80 ? "warning" : "default"}
              href={singleDirection ? "/issues" : "/coverage"}
            />
            <MiniStat
              icon={CheckCircle2}
              label="Muddatida bajarilgan"
              value={
                mobile.data?.slaOnTimeRate != null
                  ? `${mobile.data.slaOnTimeRate}%`
                  : "—"
              }
              tone="primary"
            />
            <MiniStat
              icon={MessagesSquare}
              label="AI tahlilini kutayotgan xabar"
              value={groupStats.data?.pendingMessages ?? "—"}
            />
          </div>
        </ChartFrame>
      ) : null}
    </div>
  );
};
