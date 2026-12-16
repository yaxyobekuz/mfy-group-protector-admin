"use client";

/**
 * HUDUD — tuman va MFY reyestri.
 *
 * ⚠️ MFY — TIZIMNING ASOSIY KUZATUV OBYEKTI va hamma hisobot shu
 * kesimda quriladi. Shuning uchun sahifa izohi "nima uchun bu
 * kerak" ni aytadi: biriktirilmagan guruh kuzatuvga ham
 * qo'yilmaydi.
 *
 * ⚠️ O'CHIRISH YO'Q, ARXIVLASH BOR: tumanga biriktirilgan MFY,
 * guruhlar, signallar va murojaatlar tarixi qoladi.
 *
 * ── TUMANLAR — OCHILADIGAN DARAXT ────────────────────────────────────
 *
 * ⚠️ IKKI RO'YXAT BIR-BIRIGA BOG'LANMAGAN EDI: "Tumanlar" jadvalida
 * "MFY soni — 42" degan son turardi, lekin o'sha 42 tasini ko'rish
 * uchun ikkinchi ichki oynaga o'tib, FILTRNI QO'LDA tanlash kerak
 * bo'lardi. Tuman xodimi uchun bu har kuni takrorlanadigan ish edi.
 *
 * ⚠️ MFY LAR ALOHIDA SO'ROV BILAN OLINMAYDI: ro'yxat allaqachon
 * yuklangan (`useMahallas`) va u mijozda guruhlanadi. Har tuman
 * uchun so'rov yuborilsa, 14 ta tuman ochilganda 14 so'rov ketardi
 * — javob esa ayni ma'lumotni qayta-qayta tashirdi.
 *
 * ⚠️ STANDART HOLDA YOPIQ: hammasi ochiq bo'lsa, sahifa 500 qatorli
 * jadval bo'lib, tumanlar ro'yxatining o'zi ko'rinmay ketardi.
 */

import { Fragment, useMemo, useState } from "react";
import {
  Archive,
  ArchiveRestore,
  ChevronDown,
  ChevronRight,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import {
  useArchiveTerritory,
  useDeleteMahalla,
  useDistricts,
  useMahallas,
  useSaveDistrict,
  useSaveMahalla,
} from "@/features/territory/api";
import { ApiError } from "@/shared/api/client";
import { formatPeople } from "@/shared/config/labels";
import type { District, Mahalla } from "@/shared/api/types";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { FieldError, Input, Label } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { EmptyState, ErrorState, Spinner, TableSkeleton } from "@/shared/ui/states";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/shared/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { PageHeader } from "@/widgets/page-header/page-header";

const normalizeTerritorySearch = (value: string): string =>
  value
    .toLocaleLowerCase("uz")
    .replace(/[‘’ʻʼ`']/g, "")
    .replace(/\s+/g, " ")
    .trim();

export default function TerritoryPage() {
  const { can, isProvinceWide, user } = useSession();

  const [districtForm, setDistrictForm] = useState<Partial<District> | null>(null);
  const [mahallaForm, setMahallaForm] = useState<Partial<Mahalla> | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Mahalla | null>(null);
  const [search, setSearch] = useState("");

  /**
   * ⚠️ `Set`, BITTA `openId` EMAS: xodim ikki tumanni yonma-yon
   * solishtiradi va bittasini ochganda ikkinchisi yopilib
   * ketmasligi kerak.
   */
  const [openDistricts, setOpenDistricts] = useState<Set<string>>(new Set());

  const districts = useDistricts(true);
  const mahallas = useMahallas({ includeArchived: true });
  const archive = useArchiveTerritory();
  const deleteMahalla = useDeleteMahalla();

  const canManage = can("territory.manage");

  /**
   * MFY YOZUVLARI — `territory.manage` DAN KENGROQ.
   *
   * ⚠️ TUMANGA BIRIKTIRILGAN admin/operator o'z tumanining MFY larini
   * HAR DOIM tahrirlaydi — ruxsat katagi belgilanmagan bo'lsa ham.
   * Server ham aynan shunday qaraydi
   * (`scope.util.ts#canManageMahalla`), ya'ni bu yerda tugmani
   * yashirish panelda "tugma yo'q, lekin huquq bor" degan holatni
   * yaratardi: xodim o'z MFY sining rais telefonini o'zgartira
   * olmay, sababini ham bilmasdi.
   *
   * ⚠️ TUMAN JADVALI UCHUN BARIBIR `canManage`: tumanning o'zini
   * tahrirlash bu istisnoga KIRMAYDI.
   *
   * ⚠️ BOSHQA TUMANNING MFY SI UCHUN TEKSHIRUV SHART EMAS: tuman
   * xodimi ro'yxatda faqat O'Z tumanini oladi (server filtri), ya'ni
   * ko'rinib turgan har bir MFY allaqachon uning qamrovida.
   */
  const canManageMahallas =
    canManage ||
    (!isProvinceWide &&
      Boolean(user?.districtId) &&
      (user?.role === "admin" || user?.role === "operator"));

  /**
   * ⚠️ BUTUNLAY O'CHIRISH ISTISNOGA KIRMAYDI: u `canManage` ga
   * bog'liq qoladi (server ham shunday — `DELETE /mahallas/:id`
   * `territory.manage` talab qiladi). Qaytarib bo'lmaydigan amal
   * tumanga biriktirilganlik bilan ochilmaydi.
   */
  const canPermanentDelete =
    canManage && (user?.role === "owner" || user?.role === "admin");

  /**
   * MFY LAR TUMAN BO'YICHA GURUHLANADI — MIJOZDA.
   *
   * ⚠️ `useMemo`: ro'yxatda 500 ta MFY bo'lishi mumkin va har
   * qayta chizishda (tuman ochilganda ham) qaytadan guruhlash
   * sahifani sezilarli sekinlashtirardi.
   */
  const byDistrict = useMemo(() => {
    const map = new Map<string, Mahalla[]>();

    for (const mahalla of mahallas.data ?? []) {
      const list = map.get(mahalla.district.id);
      if (list) list.push(mahalla);
      else map.set(mahalla.district.id, [mahalla]);
    }

    return map;
  }, [mahallas.data]);

  const searchNeedle = normalizeTerritorySearch(search);
  const isSearching = searchNeedle.length > 0;

  const filteredMahallas = useMemo(() => {
    const all = mahallas.data ?? [];
    if (!isSearching) return all;
    return all.filter(
      (m) =>
        normalizeTerritorySearch(m.name).includes(searchNeedle) ||
        normalizeTerritorySearch(m.district.name).includes(searchNeedle) ||
        normalizeTerritorySearch(m.code).includes(searchNeedle) ||
        (m.chairmanName
          ? normalizeTerritorySearch(m.chairmanName).includes(searchNeedle)
          : false),
    );
  }, [mahallas.data, isSearching, searchNeedle]);

  const { filteredDistricts, filteredByDistrict } = useMemo(() => {
    const allDistricts = districts.data ?? [];
    if (!isSearching) {
      return { filteredDistricts: allDistricts, filteredByDistrict: byDistrict };
    }
    const matchedDistricts: District[] = [];
    const matchedMap = new Map<string, Mahalla[]>();

    for (const district of allDistricts) {
      const children = byDistrict.get(district.id) ?? [];
      const districtMatches =
        normalizeTerritorySearch(district.name).includes(searchNeedle) ||
        normalizeTerritorySearch(district.code).includes(searchNeedle);

      if (districtMatches) {
        matchedDistricts.push(district);
        matchedMap.set(district.id, children);
      } else {
        const matchedChildren = children.filter(
          (m) =>
            normalizeTerritorySearch(m.name).includes(searchNeedle) ||
            normalizeTerritorySearch(m.code).includes(searchNeedle) ||
            (m.chairmanName
              ? normalizeTerritorySearch(m.chairmanName).includes(searchNeedle)
              : false),
        );
        if (matchedChildren.length > 0) {
          matchedDistricts.push(district);
          matchedMap.set(district.id, matchedChildren);
        }
      }
    }

    return {
      filteredDistricts: matchedDistricts,
      filteredByDistrict: matchedMap,
    };
  }, [districts.data, byDistrict, isSearching, searchNeedle]);

  const toggleDistrict = (id: string) => {
    setOpenDistricts((previous) => {
      const next = new Set(previous);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <>
      <PageHeader
        title="Hudud"
      />

      <Tabs defaultValue="mahallas">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="mahallas">MFY</TabsTrigger>
            <TabsTrigger value="districts">Tumanlar</TabsTrigger>
          </TabsList>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:max-w-md">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="MFY yoki tuman nomi bo'yicha qidirish..."
                className="pl-8 pr-8"
              />
              {search ? (
                <button
                  type="button"
                  onClick={() => setSearch("")}
                  aria-label="Qidiruvni tozalash"
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-sm p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
            {isSearching ? (
              <Badge className="shrink-0 bg-muted text-muted-foreground tabular-nums">
                {filteredMahallas.length} MFY · {filteredDistricts.length} tuman
              </Badge>
            ) : null}
          </div>
        </div>

        {/* ══ MFY ══════════════════════════════════════════════ */}
        <TabsContent value="mahallas">
          {canManageMahallas ? (
            <div className="mb-3 flex justify-end">
              <Button onClick={() => setMahallaForm({})}>
                <Plus className="size-4" />
                MFY qo&apos;shish
              </Button>
            </div>
          ) : null}

          <div className="rounded-lg border bg-card">
            {mahallas.isLoading ? (
              <TableSkeleton rows={6} cols={5} />
            ) : mahallas.isError ? (
              <ErrorState
                message={
                  mahallas.error instanceof ApiError ? mahallas.error.message : undefined
                }
                onRetry={() => void mahallas.refetch()}
              />
            ) : (mahallas.data?.length ?? 0) === 0 ? (
              <EmptyState
                icon={MapPin}
                title="MFY kiritilmagan"
                hint="Avval tuman qo'shing, so'ng unga MFY larni kiriting. Telegram guruhlari shundan keyin biriktiriladi."
              />
            ) : filteredMahallas.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Mos MFY topilmadi"
                hint={`"${search.trim()}" so'rovi bo'yicha birorta MFY yoki tuman topilmadi.`}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>MFY</TableHead>
                    <TableHead>Tuman</TableHead>
                    <TableHead>Rais</TableHead>
                    <TableHead className="text-right">Guruh</TableHead>
                    <TableHead className="text-right">Murojaat</TableHead>
                    {canManageMahallas ? <TableHead /> : null}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredMahallas.map((mahalla) => (
                    <TableRow key={mahalla.id}>
                      <TableCell>
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <p className="font-medium">{mahalla.name}</p>
                            {mahalla.isArchived ? (
                              <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                Arxiv
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            <code>{mahalla.code}</code>
                            {/*
                              ⚠️ YAGONA MANBA (`formatPeople`): oldin
                              bu yerda qo'lda formatlash turardi va
                              panelning boshqa joyida son boshqacha
                              ko'rinardi.
                            */}
                            {mahalla.population
                              ? ` · ${formatPeople(mahalla.population)} aholi`
                              : null}
                          </p>
                        </div>
                      </TableCell>

                      <TableCell className="text-sm">{mahalla.district.name}</TableCell>

                      <TableCell className="text-sm">
                        {mahalla.chairmanName ? (
                          <div>
                            <p>{mahalla.chairmanName}</p>
                            {mahalla.chairmanPhone ? (
                              <p className="text-xs text-muted-foreground">
                                {mahalla.chairmanPhone}
                              </p>
                            ) : null}
                          </div>
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>

                      <TableCell className="tabular text-right text-sm">
                        {mahalla.groupCount || "—"}
                      </TableCell>

                      <TableCell className="tabular text-right text-sm">
                        {mahalla.issueCount || "—"}
                      </TableCell>

                      {canManageMahallas ? (
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setMahallaForm(mahalla)}
                              aria-label="Tahrirlash"
                            >
                              <Pencil className="size-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() =>
                                archive.mutate({
                                  kind: "mahalla",
                                  id: mahalla.id,
                                  archived: !mahalla.isArchived,
                                })
                              }
                              disabled={archive.isPending}
                              aria-label={
                                mahalla.isArchived ? "Arxivdan qaytarish" : "Arxivlash"
                              }
                            >
                              {mahalla.isArchived ? (
                                <ArchiveRestore className="size-3.5" />
                              ) : (
                                <Archive className="size-3.5" />
                              )}
                            </Button>
                            {canPermanentDelete ? (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => setDeleteTarget(mahalla)}
                                disabled={deleteMahalla.isPending}
                                aria-label="O'chirish"
                                title="MFYni butunlay o'chirish"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            ) : null}
                          </div>
                        </TableCell>
                      ) : null}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>

        {/* ══ TUMANLAR ═════════════════════════════════════════ */}
        <TabsContent value="districts">
          {/*
            ⚠️ TUMAN YARATISH — FAQAT VILOYAT DARAJASI: tuman
            xodimi yangi tuman ochib, o'zini unga biriktirsa,
            qamrovidan chiqib ketardi. Server ham bunga ruxsat
            bermaydi.
          */}
          {canManage && isProvinceWide ? (
            <div className="mb-3 flex justify-end">
              <Button onClick={() => setDistrictForm({})}>
                <Plus className="size-4" />
                Tuman qo&apos;shish
              </Button>
            </div>
          ) : null}

          <div className="rounded-lg border bg-card">
            {districts.isLoading ? (
              <TableSkeleton rows={4} cols={3} />
            ) : (districts.data?.length ?? 0) === 0 ? (
              <EmptyState
                icon={MapPin}
                title="Tuman kiritilmagan"
                hint="Tizimni ishlatishni tumanlar ro'yxatidan boshlang."
              />
            ) : filteredDistricts.length === 0 ? (
              <EmptyState
                icon={Search}
                title="Mos tuman yoki MFY topilmadi"
                hint={`"${search.trim()}" so'rovi bo'yicha natija chiqmadi.`}
              />
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tuman</TableHead>
                    <TableHead className="text-right">MFY soni</TableHead>
                    <TableHead className="text-right">Aholi</TableHead>
                    {canManage && isProvinceWide ? <TableHead /> : null}
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {filteredDistricts.map((district) => {
                    const isOpen = isSearching ? true : openDistricts.has(district.id);
                    const children = filteredByDistrict.get(district.id) ?? [];

                    return (
                      <Fragment key={district.id}>
                        <TableRow>
                          <TableCell>
                            {/*
                              ⚠️ BUTUN SARLAVHA BOSILADI, kichik o'q
                              emas: 14 ta tumanni ochib yopish
                              kundalik ish va 12px li nishonga aniq
                              tegishga majburlash charchatardi.
                            */}
                            <button
                              type="button"
                              onClick={() => toggleDistrict(district.id)}
                              className="flex w-full items-center gap-2 text-left"
                              aria-expanded={isOpen}
                            >
                              {isOpen ? (
                                <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                              ) : (
                                <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                              )}
                              <p className="font-medium">{district.name}</p>
                              <code className="text-xs text-muted-foreground">
                                {district.code}
                              </code>
                              {district.isArchived ? (
                                <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                  Arxiv
                                </Badge>
                              ) : null}
                            </button>
                          </TableCell>

                          <TableCell className="tabular text-right text-sm">
                            {district.mahallaCount || "—"}
                          </TableCell>

                          <TableCell className="tabular text-right text-sm">
                            {district.population ? (
                              <div>
                                <p>{formatPeople(district.population)}</p>
                                {/*
                                  ⚠️ YIG'INDI FARQ QILSA —
                                  OGOHLANTIRISH: MFY lardagi aholi
                                  to'liq to'ldirilmagan degani va
                                  "1000 kishiga" kesimi MFY
                                  darajasida xato chiqadi. Buni
                                  ko'rsatmasak, xodim g'alati
                                  raqamning sababini topa olmasdi.
                                */}
                                {district.mahallaPopulation > 0 &&
                                district.mahallaPopulation !== district.population ? (
                                  <p className="text-xs text-amber-600 dark:text-amber-500">
                                    MFY lar: {formatPeople(district.mahallaPopulation)}
                                  </p>
                                ) : null}
                              </div>
                            ) : district.mahallaPopulation > 0 ? (
                              <div>
                                <p className="text-muted-foreground">
                                  {formatPeople(district.mahallaPopulation)}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  MFY lardan
                                </p>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>

                          {canManage && isProvinceWide ? (
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => setDistrictForm(district)}
                                  aria-label="Tahrirlash"
                                >
                                  <Pencil className="size-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() =>
                                    archive.mutate({
                                      kind: "district",
                                      id: district.id,
                                      archived: !district.isArchived,
                                    })
                                  }
                                  disabled={archive.isPending}
                                  aria-label={
                                    district.isArchived
                                      ? "Arxivdan qaytarish"
                                      : "Arxivlash"
                                  }
                                >
                                  {district.isArchived ? (
                                    <ArchiveRestore className="size-3.5" />
                                  ) : (
                                    <Archive className="size-3.5" />
                                  )}
                                </Button>
                              </div>
                            </TableCell>
                          ) : null}
                        </TableRow>

                        {/*
                          ⚠️ ICHKI JADVAL EMAS, AYNI JADVALNING
                          QATORLARI: ichki `<table>` ustunlarni
                          surib, sarlavha bilan moslashmas edi.
                        */}
                        {isOpen
                          ? children.map((mahalla) => (
                              <TableRow key={mahalla.id} className="bg-muted/30">
                                <TableCell className="py-2 pl-10">
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm">{mahalla.name}</span>
                                    {mahalla.isArchived ? (
                                      <Badge className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                                        Arxiv
                                      </Badge>
                                    ) : null}
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    {mahalla.chairmanName ?? "Rais ko'rsatilmagan"}
                                    {mahalla.groupCount
                                      ? ` · ${mahalla.groupCount} guruh`
                                      : ""}
                                  </p>
                                </TableCell>

                                <TableCell className="tabular py-2 text-right text-xs text-muted-foreground">
                                  {mahalla.issueCount
                                    ? `${mahalla.issueCount} murojaat`
                                    : "—"}
                                </TableCell>

                                <TableCell className="tabular py-2 text-right text-sm">
                                  {mahalla.population ? (
                                    formatPeople(mahalla.population)
                                  ) : (
                                    <span className="text-muted-foreground">—</span>
                                  )}
                                </TableCell>

                                {canManage && isProvinceWide ? (
                                  <TableCell className="py-2 text-right">
                                    <div className="flex justify-end gap-1">
                                      <Button
                                        variant="ghost"
                                        size="icon"
                                        onClick={() => setMahallaForm(mahalla)}
                                        aria-label="Tahrirlash"
                                      >
                                        <Pencil className="size-3.5" />
                                      </Button>
                                      {canPermanentDelete ? (
                                        <Button
                                          variant="ghost"
                                          size="icon"
                                          onClick={() => setDeleteTarget(mahalla)}
                                          disabled={deleteMahalla.isPending}
                                          aria-label="O'chirish"
                                          title="MFYni butunlay o'chirish"
                                          className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                                        >
                                          <Trash2 className="size-3.5" />
                                        </Button>
                                      ) : null}
                                    </div>
                                  </TableCell>
                                ) : null}
                              </TableRow>
                            ))
                          : null}

                        {/*
                          ⚠️ BO'SH TUMAN HAM AYTILADI: ochilgan
                          tumanda hech narsa chiqmasa, xodim
                          "yuklanmadi" deb o'ylab, sahifani qayta
                          yuklab ko'rardi.
                        */}
                        {isOpen && children.length === 0 ? (
                          <TableRow className="bg-muted/30">
                            <TableCell
                              colSpan={canManage && isProvinceWide ? 4 : 3}
                              className="py-3 pl-10 text-sm text-muted-foreground"
                            >
                              MFY kiritilmagan
                            </TableCell>
                          </TableRow>
                        ) : null}
                      </Fragment>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </div>
        </TabsContent>
      </Tabs>

      {districtForm ? (
        <DistrictDialog
          initial={districtForm}
          onClose={() => setDistrictForm(null)}
        />
      ) : null}

      {mahallaForm ? (
        <MahallaDialog initial={mahallaForm} onClose={() => setMahallaForm(null)} />
      ) : null}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open && !deleteMahalla.isPending) setDeleteTarget(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>MFYni butunlay o&apos;chirish</DialogTitle>
            <DialogDescription>
              {deleteTarget ? (
                <>
                  <span className="font-medium text-foreground">
                    {deleteTarget.name}
                  </span>{" "}
                  ({deleteTarget.district.name}) MFYni bazadan butunlay
                  o&apos;chirmoqchimisiz?
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {deleteTarget ? (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg border bg-muted/40 px-3 py-2.5 text-xs text-foreground tabular-nums">
                Bog&apos;langan guruhlar:{" "}
                <span className="font-semibold">
                  {deleteTarget.groupCount ?? deleteTarget._count?.groups ?? 0}
                </span>{" "}
                · Murojaatlar:{" "}
                <span className="font-semibold">
                  {deleteTarget.issueCount ?? deleteTarget._count?.issues ?? 0}
                </span>{" "}
                · Fuqarolar:{" "}
                <span className="font-semibold">
                  {deleteTarget.citizenCount ?? deleteTarget._count?.citizens ?? 0}
                </span>
              </div>
              <p className="text-xs leading-relaxed text-muted-foreground">
                MFY bazadan butunlay o&apos;chiriladi. Bog&apos;langan guruhlar,
                murojaatlar va fuqarolar saqlanib qoladi — faqat ularning MFY
                maydoni bo&apos;shatiladi.
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleteMahalla.isPending}
              onClick={() => setDeleteTarget(null)}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteMahalla.isPending || !deleteTarget}
              onClick={() => {
                if (!deleteTarget) return;
                deleteMahalla.mutate(deleteTarget.id, {
                  onSuccess: () => setDeleteTarget(null),
                });
              }}
            >
              {deleteMahalla.isPending ? "O'chirilmoqda..." : "Butunlay o'chirish"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════
//  TUMAN OYNASI
// ═══════════════════════════════════════════════════════════════════

const DistrictDialog = ({
  initial,
  onClose,
}: {
  initial: Partial<District>;
  onClose: () => void;
}) => {
  const save = useSaveDistrict();

  const [code, setCode] = useState(initial.code ?? "");
  const [name, setName] = useState(initial.name ?? "");
  const [population, setPopulation] = useState(
    initial.population != null ? String(initial.population) : "",
  );
  const [sortOrder, setSortOrder] = useState(String(initial.sortOrder ?? 0));

  const isValid = code.trim().length >= 2 && name.trim().length >= 2;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial.id ? "Tumanni tahrirlash" : "Tuman qo'shish"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="d-name">Nomi *</Label>
            <Input
              id="d-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Chilonzor tumani"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="d-code">Kod *</Label>
            <Input
              id="d-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              placeholder="chilonzor"
            />
            {/* ⚠️ SERVER KODNI NORMALLASHTIRADI (kichik harf,
                defis) va foydalanuvchi buni bilishi kerak — aks
                holda u "Chilonzor" yozib, keyin "chilonzor"
                ko'rib hayron bo'lardi. */}
            <p className="text-xs text-muted-foreground">
              Kichik harfga o&apos;tkaziladi, bo&apos;shliqlar defisga almashadi.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="d-pop">Aholi soni</Label>
            <Input
              id="d-pop"
              type="number"
              min={0}
              value={population}
              onChange={(event) => setPopulation(event.target.value)}
              placeholder="124000"
            />
            {/*
              ⚠️ NIMA UCHUN MFY LAR YIG'INDISI YETARLI EMASLIGI
              AYTILADI: aks holda xodim "MFY larda bor, yana nega
              so'rayapti" deb maydonni bo'sh qoldirardi — va
              hisobotdagi "1000 kishiga" kesimi MFY lari
              to'ldirilmagan tumanda XATO raqam berardi.
            */}
            <p className="text-xs text-muted-foreground">
              Hisobotdagi &quot;1000 kishiga&quot; kesimi uchun. MFY lar
              yig&apos;indisidan ustun turadi — ularning bir qismi
              to&apos;ldirilmagan bo&apos;lishi mumkin.
            </p>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="d-order">Tartib</Label>
            <Input
              id="d-order"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(event) => setSortOrder(event.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Bekor qilish
          </Button>
          <Button
            disabled={!isValid || save.isPending}
            onClick={() =>
              save.mutate(
                {
                  id: initial.id,
                  code: code.trim(),
                  name: name.trim(),
                  // ⚠️ BO'SH MAYDON `undefined`, `0` EMAS: `0`
                  // aholi "ma'lum va nol" degan ma'noni berib,
                  // "1000 kishiga" hisobini buzardi (MFY
                  // oynasidagi ayni qoida).
                  population: population.trim()
                    ? Number.parseInt(population, 10)
                    : undefined,
                  sortOrder: Number.parseInt(sortOrder, 10) || 0,
                },
                { onSuccess: onClose },
              )
            }
          >
            {save.isPending ? <Spinner /> : null}
            Saqlash
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// ═══════════════════════════════════════════════════════════════════
//  MFY OYNASI
// ═══════════════════════════════════════════════════════════════════

const MahallaDialog = ({
  initial,
  onClose,
}: {
  initial: Partial<Mahalla>;
  onClose: () => void;
}) => {
  const save = useSaveMahalla();
  // ⚠️ FAQAT ARXIVLANMAGAN TUMANLAR: server arxivlangan tumanga
  // MFY qo'shishni rad etadi (yangi MFY ko'rinmas joyga tushardi).
  const districts = useDistricts(false);

  const [districtId, setDistrictId] = useState(initial.district?.id ?? "");
  const [code, setCode] = useState(initial.code ?? "");
  const [name, setName] = useState(initial.name ?? "");
  const [chairmanName, setChairmanName] = useState(initial.chairmanName ?? "");
  const [chairmanPhone, setChairmanPhone] = useState(initial.chairmanPhone ?? "");
  const [population, setPopulation] = useState(
    initial.population != null ? String(initial.population) : "",
  );

  const isValid =
    districtId.length > 0 && code.trim().length >= 2 && name.trim().length >= 2;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{initial.id ? "MFY ni tahrirlash" : "MFY qo'shish"}</DialogTitle>
          <DialogDescription>
            Rais ma&apos;lumoti murojaat kartasida ko&apos;rinadi — kim bilan
            gaplashish kerakligini topish uchun.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Tuman *</Label>
            {districts.isLoading ? (
              <div className="flex h-9 items-center px-3">
                <Spinner className="text-muted-foreground" />
              </div>
            ) : (districts.data?.length ?? 0) === 0 ? (
              <FieldError message="Avval tuman qo'shing." />
            ) : (
              <Select value={districtId} onValueChange={setDistrictId}>
                <SelectTrigger>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {districts.data?.map((district) => (
                    <SelectItem key={district.id} value={district.id}>
                      {district.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="m-name">Nomi *</Label>
              <Input
                id="m-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Navbahor MFY"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="m-code">Kod *</Label>
              <Input
                id="m-code"
                value={code}
                onChange={(event) => setCode(event.target.value)}
                placeholder="navbahor"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="m-chair">Rais</Label>
              <Input
                id="m-chair"
                value={chairmanName}
                onChange={(event) => setChairmanName(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="m-phone">Telefon</Label>
              <Input
                id="m-phone"
                value={chairmanPhone}
                onChange={(event) => setChairmanPhone(event.target.value)}
                placeholder="+998 90 123 45 67"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="m-pop">Aholi soni</Label>
            <Input
              id="m-pop"
              type="number"
              min={0}
              value={population}
              onChange={(event) => setPopulation(event.target.value)}
            />
            {/* ⚠️ NIMA UCHUN KERAKLIGI AYTILADI: aks holda maydon
                bo'sh qolardi va hisobotdagi "1000 aholiga" kesimi
                hech qachon ishlamasdi. */}
            <p className="text-xs text-muted-foreground">
              Hisobotda &quot;1000 aholiga nechta murojaat&quot; kesimi uchun.
              Ixtiyoriy.
            </p>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={save.isPending}>
            Bekor qilish
          </Button>
          <Button
            disabled={!isValid || save.isPending}
            onClick={() =>
              save.mutate(
                {
                  id: initial.id,
                  districtId,
                  code: code.trim(),
                  name: name.trim(),
                  chairmanName: chairmanName.trim() || undefined,
                  chairmanPhone: chairmanPhone.trim() || undefined,
                  // ⚠️ BO'SH MAYDON `undefined`, `0` EMAS: `0` aholi
                  // "ma'lum va nol" degan ma'noni berib, "1000
                  // aholiga" hisobini buzardi.
                  population: population.trim()
                    ? Number.parseInt(population, 10)
                    : undefined,
                },
                { onSuccess: onClose },
              )
            }
          >
            {save.isPending ? <Spinner /> : null}
            Saqlash
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
