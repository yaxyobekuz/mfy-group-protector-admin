"use client";

/**
 * "ASOSIY" TAB — PLATFORMA BIR QARASHDA.
 *
 * ── TUZILMA MIJOZ MAKETIDAN ──────────────────────────────────
 *
 *   1. To'rtta yirik ko'rsatkich  — jami / hal qilingan /
 *      jarayonda / muddati o'tgan, o'sish foizi bilan
 *   2. Dinamika (uch chiziq) + viloyat kesimi jadvali
 *   3. Yo'nalish halqasi · tumanlar ustuni · manba · tezkor
 *   4. So'nggi murojaatlar + chaqiriq kartasi
 *   5. Shu tizimning o'z kesimlari — qamrov, qalqon, auditoriya
 *
 * ⚠️ RANG MAVZUDAN, MAKETDAN EMAS: maket to'q ko'k va gradientli
 * edi; panelda esa yorug' va tungi rejim bor va unga ikkinchi
 * palitra qo'shilsa, bitta sahifa qolganlaridan butunlay ajralib
 * turardi. Tuzilma — maketdek, ranglar — mavzudan.
 *
 * ⚠️ YIRIK RAQAM — HOZIRGI JAMI, PASTDAGI QATOR — OQIM: "3 928 ta
 * hal qilingan" butun davr bo'yicha, "oxirgi 30 kunda 412" esa shu
 * oyniki. O'sish foizi OQIM bo'yicha hisoblanadi — jami son
 * kamaymaydi, ya'ni undan "o'sish" chiqarish ma'nosiz bo'lardi.
 *
 * ⚠️ HAR BLOK O'Z RUXSATINI O'ZI TEKSHIRADI: hooklar ham shunga
 * qarab ishga tushadi, aks holda 403 qaytardi.
 */

import { useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Hourglass,
  MapPinOff,
  Megaphone,
  MessagesSquare,
  Network,
  Radio as RadioIcon,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
  UserCircle,
  Users,
} from "lucide-react";
import Link from "next/link";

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
import { formatPeople } from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
import { CategoryBars } from "@/widgets/dashboard/category-bars";
import { CategoryDonut } from "@/widgets/dashboard/category-donut";
import { ChartFrame } from "@/widgets/dashboard/chart-frame";
import { KpiCard } from "@/widgets/dashboard/kpi-card";
import { MiniStat, NoData, StatRow } from "@/widgets/dashboard/parts";
import { RankTable } from "@/widgets/dashboard/rank-table";
import { RecentIssues } from "@/widgets/dashboard/recent-issues";
import { TrendChart } from "@/widgets/dashboard/trend-chart";

/** ⚠️ `limit: 1` — faqat `total` kerak, ro'yxatning o'zi emas. */
const COUNT_ONLY = { limit: 1 } as const;

/**
 * DAVR TANLOVI.
 *
 * ⚠️ UCHTA QIYMAT, ERKIN SANA EMAS: boshqaruv panelida sana
 * tanlagich ikki qadam qo'shardi (ochish, ikki sana), holbuki
 * savol doim bir xil — "oxirgi hafta / oy / chorak".
 */
const PERIODS = [
  { days: 7, label: "7 kun" },
  { days: 30, label: "30 kun" },
  { days: 90, label: "90 kun" },
] as const;

/**
 * ⚠️ TAQQOSLASH UCHUN 60 KUN: oxirgi 30 kunni oldingi 30 kun
 * bilan solishtirish uchun ikkalasi BITTA so'rovda keladi. Davr
 * tanlovidan ALOHIDA — xodim grafikni 7 kunga qo'yganda ham
 * yuqoridagi "o'tgan oyga nisbatan" raqami o'zgarmasligi kerak.
 */
const COMPARE_DAYS = 60;

export const OverviewTab = () => {
  const { can } = useSession();

  const [days, setDays] = useState<number>(30);

  const issueStats = useIssueStats();
  const signalCounts = useSignalCounts();
  const groupStats = useGroupStats();

  // ⚠️ `/reports/*` — `reports.view` TALAB QILADI.
  const daily = useDailyReport(days);
  const compare = useDailyReport(COMPARE_DAYS);
  const mobile = useMobileReport({});
  const categories = useCategoryReport({});
  const districts = useDistrictMap({});
  const coverage = useCoverageReport(can("reports.view"));

  const security = useSecurityStats(can("security.view"));

  const suspicious = useIssues({ ...COUNT_ONLY, suspicious: true });
  const duplicates = useIssues({ ...COUNT_ONLY, duplicates: true });

  const fromMobile = useIssues({ ...COUNT_ONLY, source: "mobile" });
  const fromBot = useIssues({ ...COUNT_ONLY, source: "bot" });
  const fromSignal = useIssues({ ...COUNT_ONLY, source: "signal" });
  const fromPanel = useIssues({ ...COUNT_ONLY, source: "manual" });

  /**
   * ⚠️ TO'RTTA QATOR, BESHTA EMAS: boshqaruv paneli BITTA
   * EKRANGA sig'ishi kerak (mijoz maketidagi asosiy talab) va
   * beshinchi qator aynan shu chegaradan chiqarib yuborardi.
   * To'liq ro'yxat bir bosish narida — sarlavhadagi "Barchasi".
   */
  const recent = useIssues({ limit: 4 });

  /**
   * ⚠️ JAMI TO'RT HOLATDAN YIG'ILADI, serverdan alohida son
   * KELMAYDI: `IssueStats` da "jami" maydoni yo'q va uni qo'shish
   * uchun server o'zgartirilishi kerak bo'lardi. Yig'indi esa
   * AYNI ma'noni beradi — holatlar bir-birini istisno qiladi.
   */
  const stats = issueStats.data;
  const totalIssues = stats
    ? stats.new + stats.in_progress + stats.resolved + stats.rejected
    : null;

  const pct = (part: number | undefined, whole: number | null) =>
    part != null && whole && whole > 0 ? `${Math.round((part / whole) * 1000) / 10}%` : null;

  /**
   * IKKI YARIM OY — OXIRGISI VA UNDAN OLDINGISI.
   *
   * ⚠️ TENG BO'LAKKA BO'LINADI (30 + 30): har xil uzunlikdagi
   * ikki davrni solishtirish o'sishni o'ylab topardi.
   */
  const half = Math.floor(COMPARE_DAYS / 2);
  const points = compare.data ?? [];

  const sum = (rows: typeof points, pick: (row: (typeof points)[number]) => number) =>
    rows.reduce((acc, row) => acc + pick(row), 0);

  const recentHalf = points.slice(half);
  const earlierHalf = points.slice(0, half);

  /**
   * ⚠️ OLDINGI DAVR NOL BO'LSA FOIZ HISOBLANMAYDI: nolga bo'lish
   * `Infinity` beradi va panelda "∞%" chiqardi — yangi
   * o'rnatishda bu ODATIY hol.
   */
  const growth = (pick: (row: (typeof points)[number]) => number): number | null => {
    if (points.length < COMPARE_DAYS) return null;
    const before = sum(earlierHalf, pick);
    if (before === 0) return null;
    return Math.round(((sum(recentHalf, pick) - before) / before) * 1000) / 10;
  };

  const flowTotal = sum(recentHalf, (row) => row.total);
  const flowResolved = sum(recentHalf, (row) => row.resolved);
  const flowOverdue = sum(recentHalf, (row) => row.overdue);

  /** ⚠️ NOLGA BO'LISHDAN HIMOYA: yangi o'rnatishda hamma son nol. */
  const guardTotal = security.data?.totalGroups ?? 0;
  const coverageRate = coverage.data?.totals.coverageRate;

  const districtRows = (districts.data?.districts ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    value: row.issues,
  }));

  return (
    <div className="grid auto-rows-min items-start gap-2 lg:grid-cols-12">
      {/* ══ 1. TO'RTTA YIRIK KO'RSATKICH ═════════════════════ */}
      {can("issues.view") ? (
        <>
          <div className="self-stretch sm:col-span-1 lg:col-span-3">
            <KpiCard
              label="Jami murojaatlar"
              value={totalIssues}
              icon={FileText}
              tone="neutral"
              caption={`Oxirgi 30 kunda: ${flowTotal}`}
              delta={growth((row) => row.total)}
              href="/issues"
            />
          </div>

          <div className="self-stretch lg:col-span-3">
            <KpiCard
              label="Hal qilingan"
              value={stats?.resolved}
              icon={CheckCircle2}
              tone="success"
              share={pct(stats?.resolved, totalIssues)}
              caption={`Oxirgi 30 kunda: ${flowResolved}`}
              delta={growth((row) => row.resolved)}
              href="/issues?status=resolved"
            />
          </div>

          <div className="self-stretch lg:col-span-3">
            <KpiCard
              label="Jarayonda"
              value={stats?.in_progress}
              icon={Hourglass}
              tone="warning"
              share={pct(stats?.in_progress, totalIssues)}
              caption={`Hali yopilmagan: ${stats?.open ?? 0}`}
              href="/issues?status=in_progress"
            />
          </div>

          <div className="self-stretch lg:col-span-3">
            {/*
              ⚠️ `invert`: kechikkanlar soni OSHGANI yomon holat va
              uni yashil o'q bilan ko'rsatish panelning eng xavfli
              yolg'oni bo'lardi.
            */}
            <KpiCard
              label="Muddati o'tgan"
              value={stats?.overdue}
              icon={AlertTriangle}
              tone="danger"
              share={pct(stats?.overdue, totalIssues)}
              caption={`Oxirgi 30 kunda kelgani: ${flowOverdue}`}
              delta={growth((row) => row.overdue)}
              invert
              href="/issues?overdue=true"
            />
          </div>
        </>
      ) : null}

      {/* ══ 2. DINAMIKA + VILOYAT KESIMI ═════════════════════ */}
      {can("reports.view") ? (
        <ChartFrame
          title="Murojaatlar dinamikasi"
          className="lg:col-span-8"
          action={
            <div className="flex shrink-0 gap-1">
              {PERIODS.map((period) => (
                <button
                  key={period.days}
                  type="button"
                  onClick={() => setDays(period.days)}
                  className={cn(
                    "rounded-lg px-2.5 py-1 text-xs font-medium transition-colors",
                    days === period.days
                      ? "bg-primary text-primary-foreground"
                      : "bg-secondary text-muted-foreground hover:text-foreground",
                  )}
                >
                  {period.label}
                </button>
              ))}
            </div>
          }
        >
          {daily.data && daily.data.length > 0 ? (
            <TrendChart data={daily.data} />
          ) : (
            <NoData />
          )}
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ SARLAVHADA HAVOLA YO'Q: uchdan bir ustunda "Viloyat
        bo'yicha murojaatlar" + "Barchasi →" bitta qatorga
        sig'masdi va sarlavha IKKI QATORGA bo'linib, kartani
        20px cho'zardi. Qamrov havolasi yonidagi kartada
        ("Tumanlar kesimida") allaqachon bor.
      */}
      {can("reports.view") ? (
        <ChartFrame
          title="Viloyat bo'yicha murojaatlar"
          className="lg:col-span-4"
        >
          <RankTable rows={districtRows} limit={5} unit="Soni" />
        </ChartFrame>
      ) : null}

      {/* ══ 3. YO'NALISH · TUMAN · MANBA · TEZKOR ════════════ */}
      {can("reports.view") ? (
        <ChartFrame title="Murojaatlarning yo'nalishlari" className="lg:col-span-3">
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

      {can("reports.view") ? (
        <ChartFrame
          title="Tumanlar kesimida"
          href="/coverage"
          hrefLabel="Qamrov"
          className="lg:col-span-3"
        >
          {/*
            ⚠️ YONIDAGI JADVAL BILAN AYNI MA'LUMOT, LEKIN BOSHQA
            SAVOL: jadval "qancha va necha foiz" deydi (hisobotga
            ko'chiriladigan raqam), ustunlar esa "qaysi biri
            kattaroq" deydi — buni raqamlar ustunidan ko'z bilan
            o'qib bo'lmaydi.
          */}
          <CategoryBars
            rows={(districts.data?.districts ?? []).map((row) => ({
              id: row.id,
              name: row.name,
              color: null,
              icon: null,
              count: row.issues,
            }))}
            limit={4}
            hideIcon
          />
        </ChartFrame>
      ) : null}

      {can("issues.view") ? (
        <ChartFrame title="Murojaat qayerdan kelgan" className="lg:col-span-3">
          <div className="space-y-0.5">
            <StatRow
              label="Ilovadan"
              value={fromMobile.data?.total ?? "—"}
              tone="primary"
              href="/issues?source=mobile"
            />
            <StatRow
              label="Bot orqali"
              value={fromBot.data?.total ?? "—"}
              href="/issues?source=bot"
            />
            {/*
              ⚠️ SIGNALDAN KELGANI ALOHIDA: uni fuqaro emas, XODIM
              ochgan — AI guruhda topgan gapni ko'rib, murojaatga
              aylantirgan.
            */}
            <StatRow
              label="Guruhdagi signaldan"
              value={fromSignal.data?.total ?? "—"}
              href="/issues?source=signal"
            />
            <StatRow
              label="Panelda qo'lda"
              value={fromPanel.data?.total ?? "—"}
              href="/issues?source=manual"
            />
          </div>
        </ChartFrame>
      ) : null}

      <ChartFrame title="Tezkor ma'lumotlar" className="lg:col-span-3">
        <div className="grid grid-cols-2 gap-2">
          {/*
            ⚠️ YORLIQLAR QISQA: bu kartada ular IKKI QATORGA
            bo'linib, katakchani ikki barobar baland qilardi va
            butun qatorni (to'rtta karta) cho'zib yuborardi.
          */}
          <MiniStat
            icon={Clock}
            label="Javob vaqti"
            value={
              mobile.data?.avgResponseHours != null
                ? `${mobile.data.avgResponseHours} soat`
                : "—"
            }
          />
          <MiniStat
            icon={CheckCircle2}
            label="Muddatida"
            value={
              mobile.data?.slaOnTimeRate != null
                ? `${mobile.data.slaOnTimeRate}%`
                : "—"
            }
            tone="primary"
          />
          <MiniStat
            icon={RadioIcon}
            label="Yangi signal"
            value={signalCounts.data?.new ?? "—"}
            href="/signals?status=new"
          />
          <MiniStat
            icon={Network}
            label="MFY qamrovi"
            value={
              coverageRate !== null && coverageRate !== undefined
                ? `${coverageRate}%`
                : "—"
            }
            tone={(coverageRate ?? 100) < 80 ? "warning" : "default"}
            href="/coverage"
          />
        </div>
      </ChartFrame>

      {/* ══ 4. SO'NGGI MUROJAATLAR + CHAQIRIQ ════════════════ */}
      {can("issues.view") ? (
        <ChartFrame
          title="So'nggi murojaatlar"
          href="/issues"
          hrefLabel="Barchasi"
          className="lg:col-span-8"
        >
          <RecentIssues rows={recent.data?.items ?? []} />
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ CHAQIRIQ KARTASI — MIJOZ MAKETIDAN: unda raqam yo'q va
        bo'lishi ham shart emas. Lekin u BO'SH turmaydi — ostida
        tarqatma va qamrov tugmalari bor, ya'ni karta joyni
        egallash o'rniga ishga yo'naltiradi.
      */}
      <div className="self-stretch lg:col-span-4">
        <div className="flex h-full flex-col justify-between gap-3 rounded-2xl bg-primary p-3.5 text-primary-foreground shadow-card">
          <div>
            <span className="grid size-9 place-items-center rounded-xl bg-primary-foreground/15">
              <CheckCircle2 className="size-5" />
            </span>
            <p className="mt-2 text-base font-semibold leading-snug">
              Xalq murojaatlariga doimiy e&apos;tibor!
            </p>
            <p className="mt-0.5 text-xs text-primary-foreground/80">
              Birgalikda yanada yaxshi hudud uchun.
            </p>
          </div>

          {/*
            ⚠️ `Button variant="outline"` BU KARTADA ISHLAMAYDI:
            u mavzuning CHEGARA va MATN ranglarini oladi, karta
            esa `bg-primary` — natijada tugma yashil fonda to'q
            dog' bo'lib ko'rinardi, yozuvi esa o'qilmasdi.
            Shuning uchun tugmalar kartaning O'Z yuzasidan
            bo'yaladi (`primary-foreground`).
          */}
          <div className="flex flex-wrap gap-2">
            {can("broadcast.send") ? (
              <Link
                href="/broadcasts"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs font-medium transition-colors hover:bg-primary-foreground/25"
              >
                <Megaphone className="size-3.5" />
                Xabar yuborish
              </Link>
            ) : null}
            {can("reports.view") ? (
              <Link
                href="/coverage"
                className="inline-flex items-center gap-1.5 rounded-full bg-primary-foreground/15 px-2.5 py-1 text-xs font-medium transition-colors hover:bg-primary-foreground/25"
              >
                Qamrov hisoboti
              </Link>
            ) : null}
          </div>
        </div>
      </div>

      {/* ══ 5. SHU TIZIMNING O'Z KESIMLARI ═══════════════════ */}
      {/*
        ⚠️ MAKETDA YO'Q, LEKIN QOLDIRILDI: qamrov, qalqon va
        auditoriya — aynan shu tizimning ishi. Maket umumiy
        murojaat paneli uchun chizilgan va unda bot, guruh,
        xavfsizlik degan tushunchalar umuman yo'q edi.
      */}
      {can("reports.view") || can("groups.view") ? (
        <ChartFrame
          title="Qamrov va kuzatuv"
          href={can("reports.view") ? "/coverage" : "/groups"}
          hrefLabel={can("reports.view") ? "Qamrov" : "Guruhlar"}
          className="lg:col-span-4"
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
          href="/security"
          hrefLabel="Hodisalar"
          className="lg:col-span-4"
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
            {/*
              ⚠️ "YOQILGAN, LEKIN ISHLAMAYDI" — ENG XAVFLI HOLAT:
              panelda himoya bor deb ko'rinadi, bot esa hech narsa
              o'chira olmaydi va buni hech kim sezmaydi.
            */}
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

      {/*
        ⚠️ SONLAR QO'SHILMAYDI: guruhdagi odam botga yozmagan
        bo'lishi mumkin va teskarisi ham. Qo'shilsa, bir odam IKKI
        MARTA sanalardi.
      */}
      {can("groups.view") || can("citizens.view") ? (
        <ChartFrame title="Auditoriya" className="lg:col-span-4">
          <div className="grid grid-cols-2 gap-2">
            {can("groups.view") ? (
              <>
                {/* ⚠️ `formatPeople` — YAGONA MANBA. */}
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
        ⚠️ ADMIN TEKSHIRUVI ENG PASTDA: bu KUNDALIK emas, QOLDIQ
        ish. Tepada turganda u dinamikani va yo'nalishlarni pastga
        surib, har kirishda ekranni egallab turardi — holbuki
        ko'pincha hammasi nol.

        ⚠️ HAMMASI NOL BO'LSA KARTA KO'RINMAYDI.
      */}
      {can("issues.view") &&
      ((stats?.unassignedMahalla ?? 0) > 0 ||
        (suspicious.data?.total ?? 0) > 0 ||
        (duplicates.data?.total ?? 0) > 0 ||
        (groupStats.data?.unassigned ?? 0) > 0) ? (
        <ChartFrame title="Admin tekshiruvi kerak" className="lg:col-span-12">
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
    </div>
  );
};
