"use client";

/**
 * IJROCHILAR — TUMAN × yo'nalish → xodim.
 *
 * ── NIMA UCHUN BU SAHIFA BOR ──────────────────────────────────────────
 *
 * Murojaat kelganda u navbatga tushadi va kimdir uni ochib, ijrochi
 * tanlashi kerak. Amalda bu qadam KECHIKADI: hudud ko'p, yo'nalish ko'p
 * va "bu kimning ishi" degan savolga javob har safar qo'lda izlanadi.
 * SLA esa murojaat YARATILGAN paytdan hisoblanadi — ya'ni kechikkan
 * taqsimot muddatni yeb qo'yadi.
 *
 * Javob aslida OLDINDAN MA'LUM: "Asaka tumanidagi ichimlik suvi —
 * Aliyev". Shu sahifa o'sha javobni yozib qo'yadi va murojaat
 * yaratilishi bilan ijrochi O'ZI qo'yiladi.
 *
 * ── NIMA UCHUN TUMAN, MFY EMAS ────────────────────────────────────────
 *
 * ⚠️ AVVAL JADVAL MFY DARAJASIDA EDI va u OLIB TASHLANDI: viloyatda
 * 878 MFY va 22 ta eng aniq yo'nalish bor — to'liq jadval 19 000 ga
 * yaqin katakcha bo'lardi va uni hech kim oxirigacha to'ldirmasdi.
 * To'ldirilmagan katakcha esa avtomatik taqsimotni JIMGINA o'chirib
 * qo'yadi: murojaat ijrochisiz navbatda qoladi va panelda hammasi
 * joyidek ko'rinadi.
 *
 * Tuman darajasida jadval 16 × 22 — bir kunda to'ldiriladi.
 *
 * ── RO'YXAT TUMANDAN BOSHLANADI ───────────────────────────────────────
 *
 * ⚠️ JADVAL "TUMAN × YO'NALISH" KO'RINISHIDA, mavjud qoidalar ro'yxati
 * sifatida EMAS. Sabab: asosiy savol "qaysi yo'nalish KIMSIZ qolgan" —
 * bo'sh katakchalar aynan shu. Faqat qoidalarni ko'rsatsak, ular
 * ko'rinmay qolardi.
 *
 * ⚠️ FAQAT ENG ANIQ YO'NALISHLAR CHIQADI (`parentId` bor bo'lganlar
 * va bolasi yo'qlar): murojaat HAR DOIM eng aniq yo'nalishga
 * yoziladi (doktrina), ya'ni "Kommunal xizmatlar" ga qo'yilgan qoida
 * HECH QACHON ishlamasdi — panelda esa "ijrochi belgilangan" bo'lib
 * ko'rinardi. Server ham uni rad etadi, lekin tanlov ko'rinib
 * turgani xodimni bexosdan xatoga olib borardi.
 *
 * ⚠️ OTA YO'NALISH SARLAVHA BO'LIB QOLADI (`mini-app` dagi ayni
 * qaror): yakka "Ichimlik suvi" kontekstsiz qolardi va 19 ta
 * katakcha bir uyumga aylanardi.
 *
 * ── QOIDA KELAJAK UCHUN ───────────────────────────────────────────────
 *
 * ⚠️ O'ZGARTIRILGANDA ALLAQACHON YARATILGAN MUROJAATLAR TEGILMAYDI
 * (`Issue.assigneeId` — nusxa, jonli havola emas). Aks holda "o'tgan
 * oy kim ishlagan" degan savolga javob yo'qolardi.
 */

import { useState } from "react";
import { ChevronDown, ChevronRight, UserCog, X } from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import {
  useAssignmentRules,
  useRemoveAssignmentRule,
  useSaveAssignmentRule,
} from "@/features/assignees/api";
import { useActiveCategories } from "@/features/issues/api";
import { useAllUsers } from "@/features/users/api";
import { ApiError } from "@/shared/api/client";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Label } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { CardSkeleton, EmptyState, ErrorState } from "@/shared/ui/states";
import { PageHeader } from "@/widgets/page-header/page-header";

/** Bo'sh katakcha qiymati — Radix `Select` bo'sh satrni qabul qilmaydi. */
const NONE = "__none__";

export default function AssigneesPage() {
  const { can } = useSession();

  /**
   * ⚠️ QATORLAR OCHILADIGAN QILINDI, TUMAN FILTRI O'RNIDA
   * (`territory` sahifasidagi ayni qaror): 16 tuman × 22 yo'nalish
   * bir ekranga sig'maydi, lekin hammasi bir so'rovda keladi — ya'ni
   * ochish-yopish MIJOZDA bo'ladi va yangi so'rov ketmaydi.
   *
   * ⚠️ `Set`, BITTA `openId` EMAS: xodim ikki tumanni yonma-yon
   * solishtiradi va bittasini ochganda ikkinchisi yopilib
   * ketmasligi kerak.
   */
  const [open, setOpen] = useState<Set<string>>(new Set());

  const categories = useActiveCategories();

  /**
   * ⚠️ XODIMLAR RO'YXATI KENG OLINADI (200): u tanlash uchun va
   * sahifalash bu yerda ma'nosiz bo'lardi — operator ismni ro'yxatdan
   * topadi, "keyingi sahifa" tugmasini bosmaydi.
   */
  const users = useAllUsers(undefined, { enabled: can("issues.assign") });

  const rules = useAssignmentRules();

  const save = useSaveAssignmentRule();
  const remove = useRemoveAssignmentRule();

  if (!can("issues.assign")) {
    return (
      <EmptyState
        icon={UserCog}
        title="Sizda bu bo'limga ruxsat yo'q"
        hint="Ijrochi belgilash huquqi kerak (Muammolar → Ijrochi belgilash)."
      />
    );
  }

  const activeUsers = (users.data?.items ?? []).filter(
    (user) => user.isActive && !user.isArchived,
  );

  const toggle = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  /**
   * ⚠️ `childCount` BO'YICHA FILTR: ro'yxatda ota yo'nalishlar ham
   * keladi (`/issue-categories` butun daraxtni beradi) va ularga
   * qoida qo'yib bo'lmaydi.
   */
  const leaves = (categories.data ?? [])
    .filter((category) => (category.childCount ?? 0) === 0)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const parents = new Map(
    (categories.data ?? [])
      .filter((category) => (category.childCount ?? 0) > 0)
      .map((category) => [category.id, category.name] as const),
  );

  /**
   * ⚠️ GURUHLAR TARTIBI SERVER TARTIBIDAN OLINADI: alifbo bo'yicha
   * saralansa, panel va bot ro'yxatlari boshqa-boshqa tartibda
   * ko'rinardi.
   */
  const groups: { title: string; items: typeof leaves }[] = [];

  const hasParents = leaves.some((leaf) => Boolean(leaf.parentId));
  if (!hasParents) {
    if (leaves.length > 0) {
      groups.push({ title: "", items: leaves });
    }
  } else {
    for (const leaf of leaves) {
      const title = leaf.parentId
        ? (parents.get(leaf.parentId) ?? "Boshqa")
        : "Boshqa";

      const last = groups[groups.length - 1];
      if (last && last.title === title) last.items.push(leaf);
      else groups.push({ title, items: [leaf] });
    }
  }

  const total = leaves.length;

  return (
    <>
      <PageHeader title="Ijrochilar" />

      <p className="mb-4 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
        Shu yerda belgilangan xodim o&apos;sha <strong>tumandan</strong> kelgan,
        o&apos;sha yo&apos;nalishdagi murojaatlarga <strong>avtomatik</strong>{" "}
        biriktiriladi — bot, ilova va signal orqali kelganlariga ham. Allaqachon
        yaratilgan murojaatlar o&apos;zgarmaydi.
      </p>

      {rules.isLoading ? (
        <CardSkeleton count={5} />
      ) : rules.isError ? (
        <ErrorState
          message={
            rules.error instanceof ApiError ? rules.error.message : undefined
          }
          onRetry={() => void rules.refetch()}
        />
      ) : (rules.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon={UserCog}
          title="Tuman yo'q"
          hint="Avval Hudud bo'limidan tuman qo'shing."
        />
      ) : (
        <div className="space-y-2">
          {rules.data?.map((district) => {
            const isOpen = open.has(district.id);
            const selectableUsers = activeUsers
              .filter(
                (user) =>
                  user.scopeKind === "province" ||
                  user.district?.id === district.id,
              )
              .sort((a, b) => {
                const aOwn = a.district?.id === district.id ? 0 : 1;
                const bOwn = b.district?.id === district.id ? 0 : 1;
                if (aOwn !== bOwn) return aOwn - bOwn;
                return (a.firstName + " " + a.lastName).localeCompare(
                  b.firstName + " " + b.lastName,
                  "uz",
                );
              });
            const broken = district.rules.filter(
              (rule) => rule.isBroken,
            ).length;

            return (
              <Card key={district.id} className="overflow-hidden">
                <button
                  type="button"
                  onClick={() => toggle(district.id)}
                  className="flex w-full items-center gap-2 p-4 text-left transition hover:bg-secondary/60"
                >
                  {isOpen ? (
                    <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
                  ) : (
                    <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
                  )}

                  <p className="font-medium">{district.name}</p>

                  {/*
                    ⚠️ SON YOPIQ QATORDA HAM KO'RINADI: "qaysi tuman
                    to'ldirilmagan" degan savolga javob aynan shu —
                    usiz xodim 16 qatorni birma-bir ochib tekshirishi
                    kerak bo'lardi.
                  */}
                  <Badge
                    className={
                      district.rules.length === 0
                        ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300"
                        : "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300"
                    }
                  >
                    {district.rules.length} / {total} yo&apos;nalish
                  </Badge>

                  {broken > 0 ? (
                    <Badge className="bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200">
                      {broken} ta xodim faol emas
                    </Badge>
                  ) : null}
                </button>

                {isOpen ? (
                  <div className="space-y-4 border-t border-border p-4">
                    {groups.map((group) => (
                      <div key={group.title} className="space-y-2">
                        {group.title ? (
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          {group.title}
                        </p>
                      ) : null}

                        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                          {group.items.map((category) => {
                            const rule = district.rules.find(
                              (item) => item.categoryId === category.id,
                            );

                            return (
                              <div
                                key={category.id}
                                className="space-y-1.5 rounded-lg border p-2.5"
                              >
                                <Label className="flex items-start justify-between gap-2 text-xs">
                              <div className="min-w-0 flex-1">
                                <span className="block truncate">
                                  {category.name}
                                </span>
                                {category.orgName ? (
                                  <span className="block truncate text-[11px] font-normal text-muted-foreground">
                                    {category.orgName}
                                  </span>
                                ) : null}
                              </div>
                                  {/*
                              ⚠️ "QOIDA BOR, LEKIN ISHLAMAYDI"
                              KO'RSATILADI: xodim arxivlangan bo'lsa,
                              server uni o'tkazmaydi va murojaat
                              ijrochisiz qoladi. Yashirilsa,
                              ma'muriyat "belgilangan" deb o'ylab
                              yuraverardi.
                            */}
                                  {rule?.isBroken ? (
                                    <Badge className="bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200">
                                      Xodim faol emas
                                    </Badge>
                                  ) : null}
                                </Label>

                                <div className="flex items-center gap-1">
                                  <Select
                                    value={rule?.user.id ?? NONE}
                                    disabled={save.isPending}
                                    onValueChange={(value) => {
                                      if (value === NONE) {
                                        if (rule) remove.mutate(rule.id);
                                        return;
                                      }
                                      save.mutate({
                                        districtId: district.id,
                                        categoryId: category.id,
                                        userId: value,
                                      });
                                    }}
                                  >
                                    <SelectTrigger className="h-8 text-xs">
                                      <SelectValue placeholder="— Belgilanmagan —" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value={NONE}>
                                        — Belgilanmagan —
                                      </SelectItem>
                                      {rule?.user &&
                          !selectableUsers.some(
                            (user) => user.id === rule.user.id,
                          ) ? (
                            <SelectItem
                              key={rule.user.id}
                              value={rule.user.id}
                            >
                              {rule.user.firstName} {rule.user.lastName}
                            </SelectItem>
                          ) : null}
                          {selectableUsers.map((user) => (
                                        <SelectItem
                                          key={user.id}
                                          value={user.id}
                                        >
                                          {user.firstName} {user.lastName}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>

                                  {rule ? (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-8 shrink-0 px-2 text-muted-foreground"
                                      disabled={remove.isPending}
                                      onClick={() => remove.mutate(rule.id)}
                                      title="Qoidani olib tashlash"
                                    >
                                      <X className="size-3.5" />
                                    </Button>
                                  ) : null}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
