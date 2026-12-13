"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/entities/session/auth-provider";
import { useActiveCategories } from "@/features/issues/api";
import { ApiError, api, saveBlob } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Input } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/states";
import { Switch } from "@/shared/ui/switch";

type PresetKey = "all" | "today" | "days7" | "days30" | "custom";
type ExportKind = "xlsx" | "docx";

const ALL_CATEGORIES = "__ALL_CATEGORIES__";
const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const pad2 = (n: number): string => String(n).padStart(2, "0");
const fmtUtcDate = (d: Date): string =>
  `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;

const getPresetRange = (
  preset: Exclude<PresetKey, "custom">,
): { from: string; to: string } => {
  if (preset === "all") return { from: "", to: "" };
  const nowTashMs = Date.now() + TASHKENT_OFFSET_MS;
  const today = fmtUtcDate(new Date(nowTashMs));
  if (preset === "today") return { from: today, to: today };
  if (preset === "days7") {
    return { from: fmtUtcDate(new Date(nowTashMs - 6 * DAY_MS)), to: today };
  }
  return { from: fmtUtcDate(new Date(nowTashMs - 29 * DAY_MS)), to: today };
};

const PRESETS: Array<{ key: PresetKey; label: string }> = [
  { key: "all", label: "Barcha vaqt" },
  { key: "today", label: "Bugun" },
  { key: "days7", label: "7 kun" },
  { key: "days30", label: "30 kun" },
  { key: "custom", label: "Maxsus" },
];

export const SvodDownloadButton = () => {
  const { user } = useSession();
  const categoriesQuery = useActiveCategories();

  const [open, setOpen] = useState(false);
  const [focusKind, setFocusKind] = useState<ExportKind>("xlsx");
  const [preset, setPreset] = useState<PresetKey>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [includeCoverage, setIncludeCoverage] = useState(true);
  const [weightByVolume, setWeightByVolume] = useState(false);
  const [includeTable, setIncludeTable] = useState(false);
  const [downloadingExcel, setDownloadingExcel] = useState(false);
  const [downloadingWord, setDownloadingWord] = useState(false);

  const topCategories = useMemo(
    () => (categoriesQuery.data ?? []).filter((c) => !c.parentId),
    [categoriesQuery.data],
  );

  const isFullSvod = user?.role === "owner" || user?.username === "x_user";
  const isDistrictOp =
    user?.role === "operator" && user?.scopeKind === "district";
  const canExcel = isFullSvod || isDistrictOp;
  if (!canExcel) return null;

  const busy = downloadingExcel || downloadingWord;
  const invalidRange = Boolean(from && to && from > to);

  const openModal = (targetKind: ExportKind) => {
    setFocusKind(targetKind);
    setOpen(true);
  };

  const selectPreset = (next: PresetKey) => {
    setPreset(next);
    if (next !== "custom") {
      const range = getPresetRange(next);
      setFrom(range.from);
      setTo(range.to);
    }
  };

  const handleDownload = async (targetKind: ExportKind) => {
    if (invalidRange || busy) return;
    if (targetKind === "docx" && !isFullSvod) return;

    const setFlag =
      targetKind === "docx" ? setDownloadingWord : setDownloadingExcel;
    setFlag(true);
    try {
      const endpoint =
        targetKind === "docx" ? "/reports/axborot.docx" : "/reports/svod.xlsx";
      const params: Record<string, string | undefined> = {
        from: from || undefined,
        to: to || undefined,
      };
      if (isFullSvod) {
        params.includeCoverage = String(includeCoverage);
        params.weightByVolume = String(weightByVolume);
        if (categoryId) params.categoryId = categoryId;
        if (targetKind === "docx") {
          params.includeTable = String(includeTable);
        }
      }

      const { blob, filename } = await api.download(endpoint, params);
      const today = fmtUtcDate(new Date(Date.now() + TASHKENT_OFFSET_MS));
      const fallbackName =
        targetKind === "docx"
          ? `E-Murojaat_Axborot_${today}.docx`
          : `E-Murojaat_Svod_${today}.xlsx`;
      saveBlob(blob, filename || fallbackName);
      toast.success(
        targetKind === "docx"
          ? "Axborot (Word) hisoboti yuklab olindi"
          : isFullSvod
            ? "Svod (Excel) hisoboti yuklab olindi"
            : "Tuman svodi (Excel) yuklab olindi",
      );
      if (!isFullSvod) setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Hisobotni yuklab bo'lmadi",
      );
    } finally {
      setFlag(false);
    }
  };

  const selectedCategoryName = categoryId
    ? topCategories.find((c) => c.id === categoryId)?.name
    : null;

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" onClick={() => openModal("xlsx")}>
          <FileSpreadsheet className="size-4" />
          {isFullSvod ? "Svod (Excel)" : "Tuman svodi (Excel)"}
        </Button>

        {isFullSvod ? (
          <Button variant="outline" onClick={() => openModal("docx")}>
            <FileText className="size-4" />
            Axborot (Word)
          </Button>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={(next) => !busy && setOpen(next)}>
        <DialogContent className={isFullSvod ? "sm:max-w-lg" : "sm:max-w-md"}>
          <DialogHeader>
            <DialogTitle>
              {isFullSvod
                ? "Hisobot va Axborot yuklab olish"
                : "Tuman svodini yuklab olish (.xlsx)"}
            </DialogTitle>
            <DialogDescription>
              {isFullSvod
                ? "Davr, yo'nalish va hisobot sozlamalarini tanlab Excel svod yoki Word «Ахборот» faylini yuklab oling."
                : "Hisobot qamrab oladigan davrni tanlang. Barcha vaqt tanlansa tuman bo'yicha to'liq ma'lumot kiritiladi."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            {/* 1. Davr */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Davr
                </span>
                {preset !== "all" && preset !== "custom" && from && to ? (
                  <span className="text-xs text-muted-foreground">
                    {from === to ? from : `${from} — ${to}`}
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((item) => (
                  <Button
                    key={item.key}
                    type="button"
                    size="sm"
                    variant={preset === item.key ? "default" : "outline"}
                    onClick={() => selectPreset(item.key)}
                    disabled={busy}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>

              {preset === "custom" ? (
                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      Boshlanish sanasi
                    </label>
                    <Input
                      type="date"
                      value={from}
                      onChange={(e) => setFrom(e.target.value)}
                      disabled={busy}
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs font-medium text-muted-foreground">
                      Tugash sanasi
                    </label>
                    <Input
                      type="date"
                      value={to}
                      onChange={(e) => setTo(e.target.value)}
                      disabled={busy}
                    />
                  </div>
                </div>
              ) : null}

              {invalidRange ? (
                <p className="text-xs text-destructive">
                  Boshlanish sanasi tugash sanasidan katta bo&apos;lmasligi kerak.
                </p>
              ) : null}
            </div>

            {isFullSvod ? (
              <>
                {/* 2. Yo'nalish */}
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Yo&apos;nalish
                  </label>
                  <Select
                    value={categoryId || ALL_CATEGORIES}
                    onValueChange={(v) =>
                      setCategoryId(v === ALL_CATEGORIES ? "" : v)
                    }
                    disabled={busy}
                  >
                    <SelectTrigger>
                      <SelectValue
                        placeholder="— Barcha yo'nalishlar (umumiy) —"
                      >
                        {selectedCategoryName ??
                          "— Barcha yo'nalishlar (umumiy) —"}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent className="max-h-72">
                      <SelectItem value={ALL_CATEGORIES}>
                        — Barcha yo&apos;nalishlar (umumiy) —
                      </SelectItem>
                      {topCategories.map((cat) => (
                        <SelectItem key={cat.id} value={cat.id}>
                          {cat.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* 3. Sozlamalar */}
                <div className="space-y-2">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Sozlamalar
                  </span>

                  <div className="divide-y rounded-lg border bg-muted/20">
                    <label className="flex cursor-pointer items-start justify-between gap-3 p-3">
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium leading-snug">
                          MFY qamrovi % ni qo&apos;shish
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Hududlar bo&apos;yicha ulangan MFY guruhlari ulushi (Excel va Word)
                        </p>
                      </div>
                      <Switch
                        checked={includeCoverage}
                        onCheckedChange={setIncludeCoverage}
                        disabled={busy}
                        className="mt-0.5"
                      />
                    </label>

                    <label className="flex cursor-pointer items-start justify-between gap-3 p-3">
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium leading-snug">
                          Hajmni hisobga olib adolatli reytinglash
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Kam murojaatli tumanlar yuqori hajmli tumanlardan o&apos;tib ketmasligi uchun (vaznli reyting)
                        </p>
                      </div>
                      <Switch
                        checked={weightByVolume}
                        onCheckedChange={setWeightByVolume}
                        disabled={busy}
                        className="mt-0.5"
                      />
                    </label>

                    <label className="flex cursor-pointer items-start justify-between gap-3 p-3">
                      <div className="space-y-0.5">
                        <div className="text-sm font-medium leading-snug">
                          Word ichiga 16 tuman jadvalini qo&apos;shish
                        </div>
                        <p className="text-xs text-muted-foreground">
                          Word «Ахборот» 2-betiga 16 tuman bo&apos;yicha ixcham jadval qo&apos;shadi
                        </p>
                      </div>
                      <Switch
                        checked={includeTable}
                        onCheckedChange={setIncludeTable}
                        disabled={busy}
                        className="mt-0.5"
                      />
                    </label>
                  </div>
                </div>
              </>
            ) : null}
          </div>

          <DialogFooter className="flex-wrap gap-2 sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setOpen(false)}
              disabled={busy}
            >
              {isFullSvod ? "Yopish" : "Bekor qilish"}
            </Button>

            <div className="flex flex-wrap items-center gap-2">
              {isFullSvod ? (
                <>
                  <Button
                    type="button"
                    variant={focusKind === "xlsx" ? "default" : "outline"}
                    onClick={() => handleDownload("xlsx")}
                    disabled={busy || invalidRange}
                  >
                    {downloadingExcel ? (
                      <Spinner />
                    ) : (
                      <FileSpreadsheet className="size-4" />
                    )}
                    Svod (Excel .xlsx)
                  </Button>
                  <Button
                    type="button"
                    variant={focusKind === "docx" ? "default" : "outline"}
                    onClick={() => handleDownload("docx")}
                    disabled={busy || invalidRange}
                  >
                    {downloadingWord ? (
                      <Spinner />
                    ) : (
                      <FileText className="size-4" />
                    )}
                    Axborot (Word .docx)
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  onClick={() => handleDownload("xlsx")}
                  disabled={busy || invalidRange}
                >
                  {downloadingExcel ? (
                    <Spinner />
                  ) : (
                    <Download className="size-4" />
                  )}
                  Yuklab olish (.xlsx)
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
