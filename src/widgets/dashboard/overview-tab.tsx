"use client";

/**
 * "ASOSIY" TAB — PLATFORMA BIR QARASHDA.
 *
 * ⚠️ AVVAL BU TAB JUDA KAM NARSA KO'RSATARDI: to'rtta plitka,
 * dinamika va auditoriya. Undan "tizim umuman qanday ishlayapti"
 * degan savolga javob olib bo'lmasdi — qamrov, xavfsizlik, xizmat
 * sifati va navbatdagi ishning yarmi boshqa sahifalarda qolib
 * ketardi va rahbar ularni ALOHIDA-ALOHIDA ochib yurardi.
 *
 * ── KEYIN ESA TESKARI MUAMMO CHIQDI: JOY ──────────────────────
 *
 * ⚠️ KARTALAR KO'P JOY YEB, EKRANGA IKKI BLOK SIG'ARDI. Eng
 * yomon ikki joy:
 *
 *   "Platforma holati"  →  olti raqam BUTUN kenglikda yoyilgan,
 *                          har katakcha 250px, ichi esa bo'sh
 *   "Holat taqsimoti"   →  halqa + to'rt qator yarim kartada,
 *                          ikkinchi yarmi butunlay bo'sh
 *
 * ⚠️ YECHIM — RAQAMLARNI BIRLASHTIRISH, KARTANI KICHRAYTIRISH
 * EMAS: "Platforma holati" endi O'ZIDA eski to'rtta plitkaning
 * raqamini ham saqlaydi (yangi, ko'rilmoqda, muddati o'tgan) va
 * sakkizta IXCHAM katakcha bo'lib ikki qatorga tushadi. Shu bilan
 * butun bir qator (~200px) bo'shadi va qolgan kartalar yuqoriga
 * ko'tarildi.
 *
 * ⚠️ TO'R 12 USTUNLI, 6 EMAS: 6 ustunda karta eni faqat 1/2, 1/3
 * va 1/6 bo'la olardi — ya'ni "uchdan ikki" kabi oraliq kenglik
 * YO'Q edi va diagramma yo juda keng, yo juda tor chiqardi.
 *
 * ── TARKIB TARTIBI — SAVOL KETMA-KETLIGI BO'YICHA ─────────────
 *
 *   1. Platforma holati   — "hozir nima kutyapti?"  (8 raqam)
 *   2. Dinamika + yo'nalish — "qayoqqa ketyapti, nima ko'p?"
 *   3. Holat / qamrov / qalqon — "navbat, ko'rinish, himoya"
 *   4. Xizmat sifati + auditoriya — "qanchalik tez, kimga yetadi"
 *   5. Admin tekshiruvi   — "qo'lda ko'riladigan qoldiq"
 *
 * ⚠️ 3-BANDDAGI QAMROV ENG OSON UNUTILADI VA ENG MUHIMI: "signal
 * 0" degan son "mahallada muammo yo'q" degan xulosaga o'xshaydi,
 * holbuki sabab — bot u yerda YO'Q.
 *
 * ⚠️ ADMIN TEKSHIRUVI ENG PASTDA: u kundalik emas, QOLDIQ ish —
 * hududsiz, shubhali va takroriy murojaatlar. Tepada turganda u
 * dinamikani va yo'nalishlarni pastga surib, har kirishda ekranni
 * egallab turardi.
 *
 * ⚠️ HAR BLOK O'Z RUXSATINI O'ZI TEKSHIRADI: hooklar ham shunga
 * qarab ishga tushadi, aks holda 403 qaytardi.
 *
 * ⚠️ RAQAMLAR — HAVOLA: operator raqamni ko'rib, darhol ishga
 * kirishishi kerak. Havolasiz raqam "qiziqarli ko'rinish" bo'lib
 * qolardi.
 */

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Hourglass,
  Inbox,
  MapPinOff,
  Megaphone,
  MessageSquareWarning,
  MessagesSquare,
  Network,
  Percent,
  Radio as RadioIcon,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  TriangleAlert,
  UserCircle,
  Users,
  XCircle,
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
  useMobileReport,
} from "@/features/reports/api";
import { formatPeople } from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
import { Button } from "@/shared/ui/button";
import { CategoryBars } from "@/widgets/dashboard/category-bars";
import { ChartFrame } from "@/widgets/dashboard/chart-frame";
import { Metric, MiniStat, NoData, StatRow } from "@/widgets/dashboard/parts";
import { StatusDonut } from "@/widgets/dashboard/status-donut";
import { TrendChart } from "@/widgets/dashboard/trend-chart";
import { StatTile } from "@/widgets/stat-tile/stat-tile";

/** ⚠️ `limit: 1` — faqat `total` kerak, ro'yxatning o'zi emas. */
const COUNT_ONLY = { limit: 1 } as const;

export const OverviewTab = () => {
  const { can } = useSession();

  const issueStats = useIssueStats();
  const signalCounts = useSignalCounts();
  const groupStats = useGroupStats();

  // ⚠️ `/reports/*` — `reports.view` TALAB QILADI.
  const daily = useDailyReport(30);
  const mobile = useMobileReport({});
  const categories = useCategoryReport({});
  const coverage = useCoverageReport(can("reports.view"));

  const security = useSecurityStats(can("security.view"));

  const suspicious = useIssues({ ...COUNT_ONLY, suspicious: true });
  const duplicates = useIssues({ ...COUNT_ONLY, duplicates: true });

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

  const resolutionRate =
    stats && totalIssues && totalIssues > 0
      ? Math.round((stats.resolved / totalIssues) * 100)
      : null;

  const trend = daily.data?.reduce(
    (acc, point) => ({
      total: acc.total + point.total,
      resolved: acc.resolved + point.resolved,
    }),
    { total: 0, resolved: 0 },
  );

  /** ⚠️ NOLGA BO'LISHDAN HIMOYA: yangi o'rnatishda hamma son nol. */
  const guardTotal = security.data?.totalGroups ?? 0;

  const coverageRate = coverage.data?.totals.coverageRate;

  return (
    <div className="grid auto-rows-min items-start gap-3 lg:grid-cols-12">
      {/*
        ══ 1. PLATFORMA HOLATI ═══════════════════════════════════

        ⚠️ SIGNAL PLITKASI ALOHIDA VA YIRIK: u yagona TO'LDIRILGAN
        element va panelning ko'z tushadigan nuqtasi. Ikkinchisi
        to'ldirilsa, "qaysi biri muhim" degan savol tug'ilardi.

        ⚠️ MUROJAAT RUXSATI YO'Q BO'LSA U BUTUN QATORNI OLADI:
        yarim bo'sh qatorda yolg'iz plitka "bu yerda nimadir
        yuklanmadi" degan taassurot qoldirardi.
      */}
      {can("signals.view") ? (
        /*
          ⚠️ `self-stretch` — PLITKA QATOR BALANDLIGINI OLADI:
          to'rda `items-start` turibdi (karta o'z mazmunicha
          o'sadi) va usiz yashil plitka yonidagi "Platforma
          holati" dan PAST bo'lib, ostida kulrang bo'shliq
          qolardi. `items-start` o'zgartirilmaydi — u qolgan
          kartalar uchun kerak: aks holda qisqa karta uzun
          qo'shnisiga cho'zilib, ichi bo'sh ko'rinardi.

          ⚠️ `h-full` ZANJIRI PLITKA ICHIDA ALLAQACHON BOR
          (`Link` → `Card` → tana), ya'ni bu yerda faqat tashqi
          bo'g'in yetishmayotgan edi.
        */
        <div
          className={cn(
            "self-stretch",
            can("issues.view") ? "lg:col-span-3" : "lg:col-span-12",
          )}
        >
          <StatTile
            label="Ko'rilmagan signallar"
            value={signalCounts.data?.new ?? "—"}
            icon={RadioIcon}
            featured
            hint={
              signalCounts.data?.highNew
                ? `${signalCounts.data.highNew} tasi yuqori jiddiylikda`
                : undefined
            }
            href="/signals"
          />
        </div>
      ) : null}

      {/*
        ⚠️ SAKKIZTA RAQAM BITTA KARTADA, SAKKIZTA PLITKADA EMAS:
        ular BIRGA o'qilganda ma'no beradi — "51 murojaat, 24% hal
        qilingan, 27 tasi kechikkan". Alohida kartalarga bo'linsa,
        ularni ko'z bilan bog'lash kerak bo'lardi va har biri
        atrofida yana 40px bo'shliq paydo bo'lardi.
      */}
      {can("issues.view") ? (
        <ChartFrame
          title="Murojaatlar bo'yicha hisobot"
          className={cn(can("signals.view") ? "lg:col-span-9" : "lg:col-span-12")}
        >
          {/*
            ⚠️ FAQAT MUROJAAT RAQAMLARI: bu yerda avval "MFY
            qamrovi" ham turardi va u BOSHQA narsani o'lchaydi —
            bot nechta mahallaga kirgani. Bitta kartada ikki xil
            o'lchov turganda, "67%" ni murojaatlarning ulushi deb
            o'qish juda oson edi. Qamrov endi o'z kartasida
            ("Qamrov va kuzatuv").

            ⚠️ YORLIQLAR RASMIY EMAS, TUSHUNARLI: "Ochiq" va "Hal
            qilish ulushi" degan sarlavhalar nimani sanashini
            aytmasdi — "Ochiq: 38" raqami "Yangi: 37" dan farq
            qilishini hech narsa tushuntirmasdi. Endi yorliq
            raqamning O'ZINI tasvirlaydi.
          */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <MiniStat
              icon={FileText}
              label="Jami murojaat"
              value={totalIssues ?? "—"}
              href="/issues"
            />
            <MiniStat
              icon={MessageSquareWarning}
              label="Yangi — hali ko'rilmagan"
              value={stats?.new ?? "—"}
              href="/issues?status=new"
            />
            <MiniStat
              icon={Hourglass}
              label="Ishlanmoqda"
              value={stats?.in_progress ?? "—"}
              href="/issues?status=in_progress"
            />
            <MiniStat
              icon={AlertTriangle}
              label="Muddati o'tib ketgan"
              value={stats?.overdue ?? "—"}
              tone={stats?.overdue ? "danger" : "default"}
              href="/issues?overdue=true"
            />
            <MiniStat
              icon={CheckCircle2}
              label="Hal qilingan"
              value={stats?.resolved ?? "—"}
              tone="primary"
              href="/issues?status=resolved"
            />
            <MiniStat
              icon={XCircle}
              label="Rad etilgan"
              value={stats?.rejected ?? "—"}
              href="/issues?status=rejected"
            />
            <MiniStat
              icon={Inbox}
              label="Hali yopilmagan"
              value={stats?.open ?? "—"}
            />
            <MiniStat
              icon={Percent}
              label="Nechi foizi hal qilingan"
              value={resolutionRate !== null ? `${resolutionRate}%` : "—"}
              tone="primary"
            />
          </div>
        </ChartFrame>
      ) : null}

      {/* ══ 2. DINAMIKA + YO'NALISHLAR ═══════════════════════ */}
      {can("reports.view") ? (
        <ChartFrame
          title="Murojaat oqimi"
          className="lg:col-span-8"
        >
          {/*
            ⚠️ UCHTA RAQAM DIAGRAMMA USTIDA, YONIDA EMAS: yonida
            turganda grafik eni uchdan birga qisqarardi va
            dinamika "tekis chiziq" bo'lib ko'rinardi.
          */}
          <div className="mb-3 flex flex-wrap gap-6">
            <Metric label="Kelgan" value={trend?.total ?? "—"} />
            <Metric label="Hal qilingan" value={trend?.resolved ?? "—"} tone="primary" />
            <Metric
              label="Kunlik o'rtacha"
              value={
                trend && daily.data?.length
                  ? Math.round(trend.total / daily.data.length)
                  : "—"
              }
            />
          </div>

          {daily.data && daily.data.length > 0 ? (
            <TrendChart data={daily.data} />
          ) : (
            <NoData />
          )}
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ YO'NALISHLAR DINAMIKA YONIDA, HALQA ESA PASTDA
        (ikkisining o'rni ALMASHTIRILDI): "nima ko'p" degan savol
        "qaysi holatda" degandan ko'ra ko'proq so'raladi va
        oltita ustun tor ustunda ham to'liq o'qiladi. Halqa esa
        yonida yorliqlar ro'yxatini talab qiladi — u tor ustunda
        yarmi bo'sh karta bo'lib qolardi.
      */}
      {can("reports.view") ? (
        <ChartFrame
          title="Eng ko'p yo'nalishlar"
          className="lg:col-span-4"
        >
          {/*
            ⚠️ FAQAT YO'NALISHNING O'Z NOMI, OTASI BILAN EMAS:
            "Kommunal xizmatlar → Elektr energiyasi" degan qator
            tor ustunda kengligining yarmini OTA nomiga berardi va
            uchta qator bir xil boshlanib, ro'yxat o'qilmaydigan
            bo'lib qolardi. Belgi va rang ham yo'nalishning o'ziniki
            (`row.icon`, `row.color`), ya'ni qator nomiga MOS keladi.

            ⚠️ "Murojaatlar" tabida esa ota nomi QOLADI: u to'liq
            kenglikdagi tahlil ro'yxati va u yerda "Ichimlik suvi"
            bilan "Issiqlik ta'minoti" ni ajratish kerak bo'ladi.

            ⚠️ MUDDATI O'TGANLAR ROZETKASI BU YERDA KO'RSATILMAYDI:
            bu karta bitta savolga javob beradi — "nima ko'p".
            Ikkinchi raqam qator ichida shu qadar kichkina
            bo'lardiki, uni o'qish uchun sarlavhaga izoh yozish
            kerak edi. Kechikish "Murojaatlar" tabida, o'z
            kontekstida turadi.
          */}
          <CategoryBars
            rows={(categories.data ?? []).map((row) => ({
              id: row.categoryId,
              name: row.name,
              color: row.color,
              icon: row.icon,
              count: row.count,
            }))}
            limit={6}
          />
        </ChartFrame>
      ) : null}

      {/* ══ 3. HOLAT / QAMROV / QALQON ═══════════════════════ */}
      {can("issues.view") ? (
        <ChartFrame
          title="Holat taqsimoti"
          href="/issues"
          hrefLabel="Ro'yxat"
          className="lg:col-span-4"
        >
          <StatusDonut counts={stats} />
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ "NIMANI KO'RMAYAPMIZ" — PANELNING ENG JIM SAVOLI:
        qoplanmagan MFY dan na signal, na xavfsizlik hodisasi
        keladi va bu hech qanday raqamda ko'rinmasdi.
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
                {/*
                  ⚠️ BOTSIZ MFY — ASOSIY BO'SHLIQ: o'sha mahalla
                  butunlay kuzatuvsiz.
                */}
                <StatRow
                  label="Bot yo'q MFY"
                  value={coverage.data.totals.notAttached}
                  tone={coverage.data.totals.notAttached ? "warning" : "default"}
                  href="/coverage"
                />
                {/*
                  ⚠️ FOIZ SHU YERGA KO'CHDI: avval u "Platforma
                  holati" da, murojaat raqamlari orasida turardi va
                  "67%" ni murojaatlarning ulushi deb o'qish juda
                  oson edi. Bu yerda u yonidagi ikki son bilan birga
                  o'qiladi — ya'ni nimadan hisoblangani ko'rinib
                  turadi.
                */}
                <StatRow
                  label="Qancha MFY qoplangan"
                  value={
                    coverageRate !== null && coverageRate !== undefined
                      ? `${coverageRate}%`
                      : "—"
                  }
                  tone={(coverageRate ?? 100) < 80 ? "warning" : "default"}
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
                {/*
                  ⚠️ KANAL ALOHIDA: unga qalqon tegishli emas va
                  qalqon soni uni hisobga olmaydi.
                  ⚠️ NOL BO'LSA KO'RSATILMAYDI.
                */}
                {groupStats.data?.channels ? (
                  <StatRow
                    label="Shulardan kanal"
                    value={groupStats.data.channels}
                    href="/groups?chatType=channel"
                  />
                ) : null}
                <StatRow
                  label="AI tahlilini kutayotgan xabar"
                  value={groupStats.data?.pendingMessages ?? "—"}
                />
              </>
            ) : null}
          </div>
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ XAVFSIZLIK ASOSIY EKRANDA: qalqon aholini firibgarlikdan
        himoya qiladi va u JIM ishlaydi — bot guruhga ogohlantirish
        YOZMAYDI. Ya'ni "ishlayaptimi yoki yo'qmi" degan savolga
        javob faqat shu raqamlardan keladi.
      */}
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
            {/*
              ⚠️ "YOQILGAN / JAMI" BIRGA: yakka "40 ta" degan son
              ko'p yoki kamligini aytmaydi.
            */}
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

          {/*
            ⚠️ NOTO'G'RI O'CHIRISH — QOIDA SIFATINING YAGONA
            O'LCHOVI: o'smayotgan bo'lsa qoida aniq ishlayapti.
            Nol bo'lsa ko'rsatilmaydi.
          */}
          {security.data?.falsePositives ? (
            <div className="mt-2">
              <StatRow
                label="Xato o'chirilgan"
                value={security.data.falsePositives}
                tone="warning"
                href="/security"
              />
            </div>
          ) : null}
        </ChartFrame>
      ) : null}

      {/*
        ══ 4. XIZMAT SIFATI + AUDITORIYA ════════════════════

        ⚠️ "HAL QILINDI" DEGAN SON YETMAYDI: murojaat hal qilingan
        bo'lishi mumkin, lekin to'qqiz kunda. Javob TEZLIGI xizmat
        sifatining asosiy o'lchovi va u yuqoridagi ulushdan BOSHQA
        savolga javob beradi.

        ⚠️ MANBA — ILOVA MUROJAATLARI (`/reports/mobile`): SLA va
        o'rtacha javob faqat shu kesimda hisoblanadi. Kesim
        YORLIQLARDA aytiladi ("Ilova orqali kelgan"), sarlavha
        ostidagi izohda emas — u har kartada takrorlanib,
        panelni uzaytirardi.
      */}
      {can("citizens.view") && can("reports.view") ? (
        <ChartFrame
          title="Xizmat sifati"
          href="/?tab=issues"
          hrefLabel="Batafsil"
          className="lg:col-span-6"
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
              icon={CheckCircle2}
              label="Muddatida bajarilgani"
              value={
                mobile.data?.slaOnTimeRate != null
                  ? `${mobile.data.slaOnTimeRate}%`
                  : "—"
              }
              tone="primary"
            />
            <MiniStat
              icon={Smartphone}
              label="Ilova orqali kelgan"
              value={mobile.data?.total ?? "—"}
              href="/issues?source=mobile"
            />
            <MiniStat
              icon={AlertTriangle}
              label="Shulardan kechikkani"
              value={mobile.data?.overdue ?? "—"}
              tone={mobile.data?.overdue ? "danger" : "default"}
            />
          </div>
        </ChartFrame>
      ) : null}

      {/*
        ⚠️ SONLAR QO'SHILMAYDI: guruhdagi odam botga yozmagan
        bo'lishi mumkin va teskarisi ham. Qo'shilsa, bir odam IKKI
        MARTA sanalardi.

        ⚠️ KANAL OBUNACHILARI AYNI SABABDAN ALOHIDA va u eng kuchli
        holat: MFY ning guruhi ham, kanali ham bo'lsa, o'sha mahalla
        aholisi odatda IKKALASIGA a'zo.

        ⚠️ SO'Z HAM BOSHQA: guruhda "a'zo", kanalda "obunachi".
      */}
      {can("groups.view") || can("citizens.view") ? (
        <ChartFrame
          title="Auditoriya"
          className="lg:col-span-6"
          action={
            <div className="flex shrink-0 flex-wrap gap-1.5">
              {can("broadcast.send") ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href="/broadcasts">Xabar yuborish</Link>
                </Button>
              ) : null}
              {can("reports.view") ? (
                <Button variant="outline" size="sm" asChild>
                  <Link href="/coverage">
                    <Network className="size-4" />
                    Qamrov
                  </Link>
                </Button>
              ) : null}
            </div>
          }
        >
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                {/*
                  ⚠️ "BOTGA XABAR YUBORSA BO'LADI" QATORI OLIB
                  TASHLANDI: u `telegramId` bor fuqarolarni
                  sanardi va jami sondan atigi bir necha foizga
                  farq qilardi (1090 va 1056) — ya'ni ikki raqam
                  yonma-yon turib, farqini hech narsa
                  tushuntirmasdi. Tarqatma auditoriyasining aniq
                  hajmi baribir yuborishdan OLDIN ko'rsatiladi
                  (`broadcasts` sahifasi), ya'ni qaror uchun
                  kerakli son o'z joyida qoladi.
                */}
                <MiniStat
                  icon={UserCircle}
                  label="Ilova va botdan foydalanayotganlar"
                  value={mobile.data?.citizens.total ?? "—"}
                  href="/citizens"
                />
                {/*
                  ⚠️ "FAOL" ALOHIDA: botni bir marta ochib tashlab
                  ketgan odam ro'yxatda abadiy qoladi, ya'ni jami son
                  yildan-yilga o'sib, ma'nosini yo'qotadi.
                */}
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
        ══ 5. ADMIN TEKSHIRUVI — ENG PASTDA ═════════════════

        ⚠️ SARLAVHA "ARALASHUV KERAK" EDI VA U NOANIQ: "aralashuv"
        kimning ishi ekanini aytmasdi. Bu kesimlarni AVTOMATIKA
        hal qila olmaydi — ularni odam o'qib, qo'lda tuzatadi,
        shuning uchun sarlavha aynan shuni aytadi.

        ⚠️ ENG PASTGA TUSHIRILDI: bu KUNDALIK emas, QOLDIQ ish.
        Tepada turganda u dinamikani va yo'nalishlarni pastga
        surib, har kirishda ekranning yarmini egallab turardi —
        holbuki ko'pincha hammasi nol.

        ⚠️ UCHALASI BOSHQA-BOSHQA CHORA TALAB QILADI, shuning uchun
        alohida havola:
          hududsiz  → MFY biriktirish (tuman xodimi uni ko'rmaydi)
          shubhali  → o'qib ko'rish (matni mazmunsiz)
          takroriy  → bittasini hal qilish (javob hammasiga boradi)

        ⚠️ HAMMASI NOL BO'LSA KARTA KO'RINMAYDI: toza navbatda u
        panelni bekorga uzaytirardi.
      */}
      {can("issues.view") &&
      ((stats?.unassignedMahalla ?? 0) > 0 ||
        (suspicious.data?.total ?? 0) > 0 ||
        (duplicates.data?.total ?? 0) > 0 ||
        (groupStats.data?.unassigned ?? 0) > 0) ? (
        <ChartFrame
          title="Admin tekshiruvi kerak"
          className="lg:col-span-12"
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
    </div>
  );
};
