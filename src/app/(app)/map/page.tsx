"use client";

/**
 * XARITA — koordinatali murojaatlar (issiq nuqtalar).
 *
 * ── DIZAYN: XARITA — ORQA FON ───────────────────────────────────────
 *
 * ⚠️ Xarita BUTUN EKRANGA orqa fon bo'lib chiqadi (`document.body` ga
 * portal, `-z-10`), sidebar va kontent uning USTIDA turadi.
 *
 * ── INTERAKTIV LEGENDA ──────────────────────────────────────────────
 *
 * ⚠️ YO'NALISH FILTRI DROPDOWN EMAS, RANGLI LEGENDA: har yo'nalish
 * xaritadagi RANGI, nomi va NUQTALAR SONI bilan chip. Bosib yoqiladi/
 * o'chiriladi — bir vaqtda bir nechta ko'rsatish mumkin (ko'p tanlov).
 *
 * ⚠️ FILTRLASH MIJOZDA: hamma nuqtalar bir marta olinadi, legenda
 * ulardagi MAVJUD turlardan quriladi (soni bilan) va tanlanganlar
 * ko'rsatiladi. Shu tufayli har o'zgarishda yangi so'rov ketmaydi va
 * sonlar darhol ko'rinadi. (Holat filtri esa serverga boradi — u
 * nuqtalar to'plamini o'zgartiradi.)
 *
 * ⚠️ QAMROVGA BO'YSUNADI: server `/reports/map` xodim qamrovi bilan.
 */

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, Check } from "lucide-react";

import { useTheme } from "next-themes";

import { useSession } from "@/entities/session/auth-provider";
import { useMahallaMap, useMapReport } from "@/features/reports/api";
import { useBoundaries } from "@/features/territory/api";
import type { IssueStatus } from "@/shared/api/types";
import { categoryColor, categoryIcon } from "@/shared/config/category-icons";
import { ISSUE_STATUS } from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { EmptyState } from "@/shared/ui/states";
import { MapView, type MapArea } from "@/widgets/issue-map/map-view";
import {
  buildTerritoryAreas,
  visibleTerritoryAreas,
} from "@/widgets/issue-map/territory-areas";
import { MapDetailPanel } from "@/features/issues/map-detail-panel";

const ALL = "__all__";

/** Andijon viloyati markazi (mobil ilova bilan ayni). */
const CENTER: [number, number] = [40.7821, 72.3442];
const ZOOM = 11;

export default function MapPage() {
  const { can } = useSession();
  const [status, setStatus] = useState<IssueStatus | undefined>();
  // ⚠️ `null` — HAMMA turlar ko'rsatiladi (hali hech biri tanlanmagan).
  // To'plam — faqat tanlanganlar; bo'sh to'plam ham "hammasi" demak
  // emas, shuning uchun `null` boshlang'ich holat alohida.
  const [selected, setSelected] = useState<Set<string> | null>(null);
  const [mounted, setMounted] = useState(false);

  /**
   * KO'RINISH REJIMI.
   *
   * ⚠️ UCHALASI BIR VAQTDA YOQILMAYDI: nuqtalar, issiqlik va MFY
   * poligonlari birga chizilsa, xarita o'qilmaydigan bo'lib
   * qolardi — har biri BOSHQA savolga javob beradi:
   *   nuqtalar  — "qayerda NIMA bo'ldi"
   *   issiqlik  — "qayerda KO'P"
   *   hudud     — "qaysi TUMANDA ko'p" → "o'sha tumanning qaysi
   *               MAHALLASIDA ko'p" (drill-down, pastda)
   */
  const [view, setView] = useState<"points" | "heat" | "areas">("points");

  /**
   * KOORDINATASIZ MUROJAATLARNI HAM KO'RSATISH.
   *
   * ⚠️ STANDART HOLDA O'CHIQ: bunday murojaatning xaritadagi o'rni
   * TAXMINIY — u o'z MFY si markazi atrofiga qo'yiladi
   * (`reports.service.ts#mapPoints`). Standart holda yoqilsa,
   * xarita aniq va taxminiy o'rinni aralashtirib ko'rsatib,
   * o'ziga ortiqcha ishonch berardi.
   *
   * ⚠️ LEKIN KERAK: 2219 murojaatning atigi 168 tasida koordinata
   * bor — qolgani botdan MFY bilan keladi. Bayroqsiz xarita
   * murojaatlarning 92% ini UMUMAN ko'rsatmasdi va "xaritada hech
   * nima yo'q" degan taassurot berardi.
   */
  const [includeNoLocation, setIncludeNoLocation] = useState(false);

  /**
   * DRILL-DOWN: QAYSI TUMAN OCHILGAN.
   *
   * ⚠️ AVVAL "Tuman" VA "MFY" IKKI ALOHIDA REJIM EDI va ikkalasi
   * ham yomon ishlardi: "Tuman" 16 ta poligon ko'rsatib,
   * "qaysi mahallada" degan savolga javob bermasdi; "MFY" esa
   * viloyat bo'ylab 900 ta poligonni birdan chizib, uzoqdan
   * BIR XIL RANGLI UYUMGA aylanardi (CLAUDE.md dagi ogohlantirish).
   *
   * Endi ular BITTA "Hudud" rejimi: viloyat ko'rinishida tumanlar,
   * tuman tanlanganda uning ICHIDAGI MFY lar. Ya'ni savol
   * ketma-ketligi tabiiy bo'ldi — "qaysi tumanda ko'p" → "o'sha
   * tumanning qaysi mahallasida".
   *
   * ⚠️ `null` — VILOYAT KO'RINISHI. Bo'sh satr emas: tuman id'si
   * ham satr va ikkisi aralashib ketardi.
   */
  const [openDistrict, setOpenDistrict] = useState<string | null>(null);
  /** Bosilgan markerning murojaat id'si — o'ng panel shundan ochiladi. */
  const [openId, setOpenId] = useState<string | null>(null);

  // ⚠️ `map-page` KLASSI: `main` ni pointer-shaffof qiladi (globals.css)
  // — shunda xaritani move/zoom qilib bo'ladi. Sahifadan chiqilganda
  // olib tashlanadi, aks holda boshqa sahifalarda ham bosib bo'lmasdi.
  useEffect(() => {
    setMounted(true);
    document.body.classList.add("map-page");
    return () => document.body.classList.remove("map-page");
  }, []);

  /**
   * ⚠️ TANLANGAN TUMAN NUQTALARGA HAM QO'LLANADI: "aktiv tuman,
   * qolganlari inactive" degani nuqtalar rejimida ham amal qilishi
   * kerak — aks holda tuman tanlansa, chegara yorishib, nuqtalar
   * BUTUN viloyat bo'ylab qolaverardi.
   *
   * ⚠️ FILTR SERVERDA (`districtId`), mijozda emas: `/reports/map`
   * javobida nuqtaning tumani YO'Q (faqat yo'nalish va holat), ya'ni
   * uni mijozda ajratib bo'lmasdi.
   */
  const points = useMapReport({
    status,
    districtId: openDistrict ?? undefined,
    includeNoLocation,
  });

  /**
   * ⚠️ MFY KESIMI FAQAT KERAK BO'LGANDA SO'RALADI: javobda
   * poligonlar bor va u og'ir. Nuqtalar rejimida u umuman kerak
   * emas.
   */
  const mahallas = useMahallaMap(view === "areas" ? { status } : {});

  /**
   * XARITA ROMI — VILOYAT VA TUMAN CHEGARALARI.
   *
   * ⚠️ HAR REJIMDA SO'RALADI: viloyat konturi qatlam emas, ROM —
   * u nuqtalar rejimida ham chiziladi. So'rov bir soat keshlanadi
   * (`useBoundaries`), ya'ni rejim almashtirish uni qayta
   * yuklamaydi.
   */
  const boundaries = useBoundaries();

  /**
   * ⚠️ XARITA PANEL MAVZUSIGA ERGASHADI: oq xarita qorong'i
   * panelda ko'zni qamashtiradi va operator kun bo'yi unga qaraydi.
   *
   * ⚠️ `resolvedTheme`, `theme` EMAS: foydalanuvchi "tizim"
   * rejimini tanlagan bo'lsa, `theme` "system" bo'lib qoladi va
   * xarita har doim oq turardi.
   */
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  // ── Xaritadagi MAVJUD yo'nalishlar (soni bilan) — legenda shundan ──
  const legend = useMemo(() => {
    const map = new Map<
      string,
      { id: string; name: string; color: string | null; icon: string | null; count: number }
    >();
    for (const issue of points.data ?? []) {
      const c = issue.category;
      const row = map.get(c.id);
      if (row) row.count += 1;
      else map.set(c.id, { id: c.id, name: c.name, color: c.color, icon: c.icon, count: 1 });
    }
    return [...map.values()].sort((a, b) => b.count - a.count);
  }, [points.data]);

  // Tanlangan turlar (yoki hammasi) bo'yicha markerlar.
  const markers = useMemo(
    () =>
      (points.data ?? [])
        .filter((issue) => selected === null || selected.has(issue.category.id))
        .map((issue) => ({
          id: issue.id,
          lat: issue.lat,
          lng: issue.lng,
          color: categoryColor(issue.category.color),
          active: openId === issue.id,
          // ⚠️ TAXMINIY O'RIN AJRATIB CHIZILADI (ichi bo'sh halqa) —
          // `leaflet-map.tsx#dot` izohi.
          approximate: issue.isApproximate,
          // ⚠️ POPUP O'RNIGA — O'NG PANEL ochiladi.
          onClick: () => setOpenId(issue.id),
        })),
    [points.data, selected, openId],
  );

  /**
   * ISSIQLIK NUQTALARI — NUQTALAR BILAN AYNI MANBADAN.
   *
   * ⚠️ AVVAL IKKI MANBA QO'SHILARDI: `/reports/map` nuqtalari USTIGA
   * `/reports/mahalla-map` yig'indisi. Bu HAR MUROJAATNI IKKI MARTA
   * sanardi — MFY yig'indisi o'sha MFY dagi KOORDINATALI
   * murojaatlarni ham o'z ichiga olardi, ya'ni ular nuqta sifatida
   * ham, MFY og'irligi sifatida ham tushardi. Xaritada bu
   * ko'rinmasdi (dog' baribir chiqardi), lekin zichlik YOLG'ON
   * bo'lardi: koordinatasi bor joylar sun'iy ravishda "issiqroq"
   * ko'rinardi.
   *
   * ⚠️ ENDI MANBA BITTA: "Koordinatasiz murojaatlar" belgisi
   * yoqilsa, ular server tomonda O'Z MFY SI ICHIGA tarqatilib,
   * AYNI ro'yxatda keladi (`reports.service.ts#mapPoints`). Ya'ni
   * nuqta rejimida nima ko'rinsa, issiqlik ham AYNAN o'shani
   * o'lchaydi — ikki rejim bir-biriga zid javob bermaydi.
   *
   * ⚠️ OG'IRLIK 1: har murojaat bitta. MFY yig'indisi olinganda
   * og'irlik "nechta" degan songa teng edi va bitta MFY butun
   * tumanni bosib ketardi.
   *
   * ⚠️ YO'NALISH FILTRI SHU YERDA HAM: legenda tanlovi issiqlik
   * dog'ini ham o'zgartirishi kerak, aks holda chip bosilganda
   * nuqtalar kamayib, issiqlik o'sha-o'sha qolardi.
   */
  const heat = useMemo(() => {
    if (view !== "heat") return [];

    return (points.data ?? [])
      .filter((issue) => selected === null || selected.has(issue.category.id))
      .map((issue) => ({ lat: issue.lat, lng: issue.lng, weight: 1 }));
  }, [view, points.data, selected]);

  /**
   * POLIGONLAR — MFY YOKI TUMAN KESIMIDA.
   *
   * ⚠️ BITTA `areas` QATLAMI, IKKITA EMAS: ikkisi ham AYNI
   * savolga ("qayerda ko'p") ayni shaklda javob beradi va ular
   * hech qachon birga chizilmaydi. Alohida qatlam yozilsa, rang
   * shkalasi va tultip ikki joyda takrorlanib, bittasi albatta
   * eskirardi.
   *
   * ⚠️ TUMAN SONI MFY LARDAN YIG'ILADI, YANGI SO'ROV BILAN EMAS:
   * server allaqachon har MFY ning yo'nalishlar bo'yicha kesimini
   * yuborgan va tanlangan chiplar MIJOZDA qo'llanadi — tuman
   * uchun alohida endpoint o'sha filtrni ikkinchi marta
   * bajarishni talab qilardi.
   *
   * ⚠️ YIG'INDI NOM BO'YICHA EMAS, `district.id` BO'YICHA: nomda
   * apostrof va "tumani" so'zi har xil yozilishi mumkin, id esa
   * bitta.
   */
  /**
   * ⚠️ TUR ANIQ YOZILGAN (`MapArea[]`): massiv ikki boshqa shakldan
   * yig'iladi (tuman — `selected`/`dimmed` bilan, MFY —
   * `isApproximate` bilan) va tursiz TypeScript ularning
   * BIRLASHMASINI chiqarib, har maydonga murojaatni xato deb
   * belgilardi.
   */
  const areas = useMemo<MapArea[]>(() => {
    const counts = new Map<string, number>();

    for (const item of mahallas.data ?? []) {
      const id = item.district.id;
      counts.set(id, (counts.get(id) ?? 0) + countFor(item, selected));
    }

    /**
     * ⚠️ POLIGONLARNI `buildTerritoryAreas` YIG'ADI — YAGONA
     * MANBA: boshqaruv panelidagi "Xarita" tabi AYNI xatti-harakatni
     * talab qiladi va nusxa olinsa, bittasida qoida o'zgarib
     * ikkinchisi eskirardi.
     *
     * ⚠️ CHEGARASI BOR TUMANLARGINA: chegarasizini doira qilib
     * chizish mumkin emas — tumanning markazi reyestrda yo'q va
     * uni murojaatlardan hisoblash butun tuman o'rtasiga emas,
     * eng faol MFY ga tushardi.
     */
    return buildTerritoryAreas({
      districts: boundaries.data?.districts ?? [],
      mahallas: mahallas.data ?? [],
      openDistrict,
      districtCount: (district) => counts.get(district.id) ?? 0,
      mahallaCount: (item) => countFor(item, selected),
      onOpen: setOpenDistrict,
      /**
       * ⚠️ NUQTA VA ISSIQLIK REJIMIDA HAM TUMANLAR CHIZILADI,
       * LEKIN YENGIL: mijoz "viloyat turganda tumanlar kesimida
       * chegara ko'rinsin" deb so'ragan va u faqat "Hudud"
       * rejimida bor edi — qolgan ikkitasida nuqtalar tayanchsiz,
       * bo'sh fonda suzib turardi.
       *
       * ⚠️ MFY LAR U REJIMLARDA CHIZILMAYDI: tuman tanlansa ham
       * ichiga 90 ta poligon qo'yish nuqtalarni butunlay bosib
       * qo'yardi (pastdagi `mahallas` so'rovi ham shu sababdan
       * faqat "Hudud" rejimida so'raladi).
       */
      outline: view !== "areas",
    });
  }, [view, mahallas.data, selected, boundaries.data, openDistrict]);

  /** Ochilgan tumanning nomi — boshqaruv satridagi yozuv uchun. */
  const openDistrictName =
    boundaries.data?.districts.find((item) => item.id === openDistrict)?.name ?? null;

  /** Kesimni tashiydigan poligonlar — sanoq va bo'sh holat uchun. */
  const visibleAreas = visibleTerritoryAreas(areas);

  if (!can("reports.view")) {
    return (
      <EmptyState
        title="Sizda bu bo'limga ruxsat yo'q"
        hint="Xarita hisobot ruxsatini talab qiladi."
      />
    );
  }

  const toggle = (id: string) => {
    setSelected((prev) => {
      // null (hammasi) dan bitta chip bosilsa — faqat o'sha qoladi.
      const base = prev ?? new Set(legend.map((l) => l.id));
      const next = new Set(base);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      // Hammasi tanlangan bo'lsa — `null` ga qaytaramiz ("hammasi").
      return next.size === legend.length ? null : next;
    });
  };

  const isActive = (id: string) => selected === null || selected.has(id);
  const hasPoints = (points.data?.length ?? 0) > 0;

  return (
    <>
      {/* ── XARITA — BODY GA PORTAL, ORQA FON (`-z-10`) ─────────── */}
      {mounted
        ? createPortal(
            <MapView
              center={CENTER}
              zoom={ZOOM}
              // ⚠️ NUQTALAR FAQAT O'Z REJIMIDA: issiqlik ostida
              // yuzlab marker qolsa, dog' ko'rinmay qolardi.
              markers={view === "points" ? markers : []}
              heat={heat}
              areas={areas}
              /**
               * ⚠️ ROM HAR REJIMDA: u qatlam emas va boshqalar
               * bilan navbatlashmaydi (`leaflet-map.tsx` izohi).
               */
              province={boundaries.data?.province}
              dark={isDark}
              // ⚠️ `map-root`: globals.css xaritani pointer-auto qiladi
              // (shell zanjiri pointer-shaffof bo'lganда ham). `z-0` —
              // sidebar/panellar `z-1` bilan ustida turadi.
              className="map-root fixed inset-0 z-0 h-screen w-screen"
            />,
            document.body,
          )
        : null}

      {/* ── CHAP USTUN: filtr paneli + legenda ─────────────────── */}
      {/* ⚠️ `pe-auto`: `main` pointer-shaffof, panellar esa bosiladi.
          ⚠️ `w-fit`: panel xarita ustida faqat KERAKLI kenglikni
          egallaydi — aks holda butun qatorni qoplab, uning ostidagi
          xaritani bosib bo'lmasdi. */}
      <div className="flex w-fit flex-wrap items-center gap-2">
        <div className="pe-auto pe-stack flex flex-wrap items-center gap-2 rounded-xl bg-card/95 px-3 py-2 shadow-lift backdrop-blur">
          <h1 className="mr-1 text-base font-semibold tracking-tight">Xarita</h1>

          <Select
            value={status ?? ALL}
            onValueChange={(value) =>
              setStatus(value === ALL ? undefined : (value as IssueStatus))
            }
          >
            <SelectTrigger className="h-9 w-40">
              <SelectValue placeholder="Holat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>Barcha holatlar</SelectItem>
              {Object.entries(ISSUE_STATUS).map(([value, def]) => (
                <SelectItem key={value} value={value}>
                  {def.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/*
            ── KO'RINISH REJIMI ─────────────────────────────

            ⚠️ UCHTA TUGMA, DROPDOWN EMAS: rejim xaritaning
            MA'NOSINI o'zgartiradi va operator uni bir qarashda
            ko'rib turishi kerak. Ro'yxat ichiga yashirilsa, u
            "issiqlik xaritasi bormi" degan savolga javob
            izlamasdi.
          */}
          <div className="flex items-center gap-1 rounded-lg bg-muted p-0.5">
            {(
              [
                ["points", "Nuqtalar"],
                ["heat", "Issiqlik"],
                ["areas", "Hudud"],
              ] as const
            ).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                className={cn(
                  "rounded-md px-2.5 py-1.5 text-xs font-medium transition",
                  view === value
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>

          {/*
            ── KOORDINATASIZ MUROJAATLAR ────────────────────

            ⚠️ CHECKBOX, REJIM TUGMASI EMAS: bu TO'RTINCHI
            ko'rinish emas — u nuqta rejimida ham, issiqlik
            rejimida ham AYNI ishni qiladi (qancha murojaat
            hisobga olinishini o'zgartiradi). Tugmalar qatoriga
            qo'shilsa, "Nuqtalar yoki Koordinatasiz" degan
            YOLG'ON tanlov chiqardi.

            ⚠️ "HUDUD" REJIMIDA YASHIRILADI: u poligon kesimi va
            MFY sonini ALLAQACHON hamma murojaatdan oladi
            (`/reports/mahalla-map`) — belgi u yerda hech
            narsani o'zgartirmasdi, lekin o'zgartiradigandek
            ko'rinib turardi.
          */}
          {view !== "areas" ? (
            <label
              className="flex cursor-pointer items-center gap-1.5 rounded-md px-1.5 py-1 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              title="Koordinatasi yo'q murojaatlar o'z MFY si ichiga, taxminiy o'ringa qo'yiladi — ular xaritada ichi bo'sh halqa bo'lib ko'rinadi."
            >
              <input
                type="checkbox"
                checked={includeNoLocation}
                onChange={(event) => setIncludeNoLocation(event.target.checked)}
                className="size-3.5 cursor-pointer accent-primary"
              />
              Koordinatasiz murojaatlar
            </label>
          ) : null}

          {/*
            ⚠️ SANOQ DRILL-DOWN DARAJASIGA QARAB: viloyat
            ko'rinishida tumanlar, ochilgan tumanda esa uning
            MFY lari sanaladi. Yagona matn qoldirilsa, tuman
            ochilganda "16 ta tuman" degan son turib, ekranda
            MFY lar ko'rinardi.
          */}
          <span className="px-1 text-sm text-muted-foreground">
            {view !== "areas"
              ? `${markers.length} / ${points.data?.length ?? 0} ta nuqta`
              : `${visibleAreas.filter((area) => area.count > 0).length} / ${
                  visibleAreas.length
                } ta ${openDistrict === null ? "tuman" : "MFY"}`}
          </span>
        </div>

        {/*
          ── DRILL-DOWN YO'LAKCHASI ───────────────────────────

          ⚠️ FAQAT TUMAN OCHILGANDA KO'RINADI: viloyat
          ko'rinishida qaytadigan joy yo'q va doimiy turadigan
          bo'sh tugma boshqaruv satrini bekorga uzaytirardi.

          ⚠️ ALOHIDA PANEL, REJIM TUGMALARI YONIDA EMAS:
          "Nuqtalar / Issiqlik / Hudud" — KO'RINISH tanlovi,
          bu esa qayerdaligingizni aytadi. Bitta qatorga
          qo'shilsa, ikkisi bir xil og'irlikdagi tanlovdek
          ko'rinardi.
        */}
        {view === "areas" && openDistrict !== null ? (
          <div className="pe-auto pe-stack flex items-center gap-2 rounded-xl bg-card/95 px-3 py-2 shadow-lift backdrop-blur">
            <button
              type="button"
              onClick={() => setOpenDistrict(null)}
              className="flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
            >
              <ArrowLeft className="size-4" />
              Viloyat
            </button>
            <span className="text-sm text-muted-foreground">/</span>
            <span className="text-sm font-semibold">{openDistrictName}</span>
          </div>
        ) : null}
      </div>

      {/* ── INTERAKTIV LEGENDA — yo'nalish bo'yicha filtr ──────── */}
      {legend.length > 0 ? (
        <div className="pe-auto pe-stack mt-3 max-w-[20rem] rounded-xl bg-card/95 p-2.5 shadow-lift backdrop-blur">
          <div className="mb-1.5 flex items-center justify-between px-1">
            {/*
              ⚠️ LEGENDA UCHALA REJIMDA HAM ISHLAYDI: mijoz "har
              yo'nalish bo'yicha MFY kesimida filtr" so'ragan — ya'ni
              chip bosilganda nuqtalar ham, issiqlik ham, MFY ranglari
              ham o'zgaradi.
            */}
            <p className="text-xs font-semibold text-muted-foreground">
              Yo&apos;nalish bo&apos;yicha
            </p>
            {selected !== null ? (
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="text-xs font-medium text-primary hover:underline"
              >
                Hammasi
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap gap-1.5">
            {legend.map((item) => {
              const Icon = categoryIcon(item.icon);
              const color = categoryColor(item.color);
              const active = isActive(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggle(item.id)}
                  className={cn(
                    "flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs transition",
                    active
                      ? "border-transparent text-foreground"
                      : "border-border bg-transparent text-muted-foreground opacity-60",
                  )}
                  style={active ? { backgroundColor: `${color}1f` } : undefined}
                >
                  <span
                    className="flex size-4 items-center justify-center rounded-full"
                    style={{ backgroundColor: active ? color : "transparent", color: active ? "#fff" : color }}
                  >
                    {active ? (
                      <Check className="size-3" strokeWidth={3} />
                    ) : (
                      <Icon className="size-3" />
                    )}
                  </span>
                  <span className="font-medium">{item.name}</span>
                  <span className="tabular-nums text-muted-foreground">{item.count}</span>
                </button>
              );
            })}
          </div>
        </div>
      ) : null}

      {/* ── O'NG PANEL: bosilgan murojaat tafsiloti ────────────── */}
      {openId ? (
        <MapDetailPanel issueId={openId} onClose={() => setOpenId(null)} />
      ) : null}

      {/*
        ⚠️ MATN REJIMGA QARAB: "koordinatali murojaat yo'q" degan
        xabar MFY rejimida chalg'ituvchi bo'lardi — u yerda
        koordinata umuman kerak emas, MFY biriktirilishi yetarli.
      */}
      {/*
        ⚠️ "CHEGARA YO'Q" VA "MUROJAAT YO'Q" — IKKI BOSHQA HOLAT:
        birinchisida tuman ochildi-yu, ichi BO'SH chiqadi va
        operator buni nosozlik deb o'ylardi; ikkinchisida
        chegaralar chizilgan, lekin hammasida nol.
      */}
      {view === "areas" && openDistrict !== null && visibleAreas.length === 0 ? (
        <div className="pointer-events-none mt-3 flex">
          <p className="pointer-events-auto rounded-full bg-card/95 px-4 py-2 text-sm text-muted-foreground shadow-md backdrop-blur">
            Bu tumanning MFY chegaralari hali yuklanmagan
          </p>
        </div>
      ) : view === "areas" &&
        visibleAreas.length > 0 &&
        visibleAreas.every((a) => a.count === 0) ? (
        <div className="pointer-events-none mt-3 flex">
          <p className="pointer-events-auto rounded-full bg-card/95 px-4 py-2 text-sm text-muted-foreground shadow-md backdrop-blur">
            Bu kesimda murojaat yo&apos;q
          </p>
        </div>
      ) : view !== "areas" && !hasPoints && !points.isLoading ? (
        <div className="pointer-events-none mt-3 flex">
          <p className="pointer-events-auto rounded-full bg-card/95 px-4 py-2 text-sm text-muted-foreground shadow-md backdrop-blur">
            Koordinatali murojaat yo&apos;q — fuqaro ilovada joyni belgilaganda ko&apos;rinadi
          </p>
        </div>
      ) : null}
    </>
  );
}

/**
 * MFY NING TANLANGAN YO'NALISHLAR BO'YICHA SONI.
 *
 * ⚠️ FILTR MIJOZDA: server har MFY ning har yo'nalish bo'yicha
 * sonini beradi (`byCategory`) va chip bosilganda yangi so'rov
 * KETMAYDI — aks holda har bosishda og'ir (poligonli) javob qayta
 * yuklanardi.
 *
 * ⚠️ `null` — HAMMASI: tanlov hali qilinmagan holat bo'sh
 * to'plamdan FARQ QILADI (`map/page.tsx` dagi `selected` izohi).
 */
const countFor = (
  item: { total: number; byCategory: Record<string, number> },
  selected: Set<string> | null,
): number => {
  if (selected === null) return item.total;

  let sum = 0;
  for (const id of selected) sum += item.byCategory[id] ?? 0;
  return sum;
};
