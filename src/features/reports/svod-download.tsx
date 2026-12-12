"use client";

import { useState } from "react";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/entities/session/auth-provider";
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
import { Spinner } from "@/shared/ui/states";

type PresetKey = "all" | "today" | "week" | "month" | "custom";
type ExportKind = "xlsx" | "docx";

const TASHKENT_OFFSET_MS = 5 * 60 * 60 * 1000;
const pad2 = (n: number): string => String(n).padStart(2, "0");
const fmtUtcDate = (d: Date): string =>
  `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}`;

const getPresetRange = (preset: Exclude<PresetKey, "custom">): { from: string; to: string } => {
  if (preset === "all") return { from: "", to: "" };
  const nowTash = new Date(Date.now() + TASHKENT_OFFSET_MS);
  const today = fmtUtcDate(nowTash);
  if (preset === "today") return { from: today, to: today };
  if (preset === "week") {
    const daysSinceMonday = (nowTash.getUTCDay() + 6) % 7;
    const monday = new Date(nowTash.getTime() - daysSinceMonday * 86_400_000);
    return { from: fmtUtcDate(monday), to: today };
  }
  const monthStart = `${nowTash.getUTCFullYear()}-${pad2(nowTash.getUTCMonth() + 1)}-01`;
  return { from: monthStart, to: today };
};

const PRESETS: Array<{ key: PresetKey; label: string }> = [
  { key: "all", label: "Barcha davr" },
  { key: "today", label: "Bugun" },
  { key: "week", label: "Shu hafta" },
  { key: "month", label: "Shu oy" },
  { key: "custom", label: "Ixtiyoriy davr" },
];

export const SvodDownloadButton = () => {
  const { user } = useSession();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<ExportKind>("xlsx");
  const [preset, setPreset] = useState<PresetKey>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);

  const isFullSvod = user?.role === "owner" || user?.username === "x_user";
  const isDistrictOp =
    user?.role === "operator" && user?.scopeKind === "district";
  const canExcel = isFullSvod || isDistrictOp;
  if (!canExcel) return null;

  const invalidRange = Boolean(from && to && from > to);

  const openModal = (targetKind: ExportKind) => {
    setKind(targetKind);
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

  const handleDownload = async () => {
    if (invalidRange) return;
    setLoading(true);
    try {
      const endpoint =
        kind === "docx" ? "/reports/axborot.docx" : "/reports/svod.xlsx";
      const { blob, filename } = await api.download(endpoint, {
        from: from || undefined,
        to: to || undefined,
      });
      const today = fmtUtcDate(new Date(Date.now() + TASHKENT_OFFSET_MS));
      const fallbackName =
        kind === "docx"
          ? `E-Murojaat_Axborot_${today}.docx`
          : `E-Murojaat_Svod_${today}.xlsx`;
      saveBlob(blob, filename || fallbackName);
      toast.success(
        kind === "docx"
          ? "Axborot (Word) hisoboti yuklab olindi"
          : "Svod (Excel) hisoboti yuklab olindi",
      );
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Hisobotni yuklab olishda xato yuz berdi",
      );
    } finally {
      setLoading(false);
    }
  };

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

      <Dialog open={open} onOpenChange={(next) => !loading && setOpen(next)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {kind === "docx"
                ? "Axborot hisobotini yuklab olish (.docx)"
                : isFullSvod
                  ? "Svod hisobotini yuklab olish (.xlsx)"
                  : "Tuman svodini yuklab olish (.xlsx)"}
            </DialogTitle>
            <DialogDescription>
              {kind === "docx"
                ? "Rasmiy rahbariyat uchun Word (.docx) «Ахборот» hisoboti — hududlar, yo'nalishlar va muammoli nuqtalar kesimida."
                : isFullSvod
                  ? "16 hudud, barcha faol yo'nalishlar, hudud × yo'nalish matritsasi va muddati o'tgan murojaatlar."
                  : "Tuman kesimida barcha faol yo'nalishlar, MFYlar va muddati o'tgan murojaatlar."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {PRESETS.map((item) => (
                <Button
                  key={item.key}
                  type="button"
                  size="sm"
                  variant={preset === item.key ? "default" : "outline"}
                  onClick={() => selectPreset(item.key)}
                  disabled={loading}
                >
                  {item.label}
                </Button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Boshlanish sanasi
                </label>
                <Input
                  type="date"
                  value={from}
                  onChange={(e) => {
                    setPreset("custom");
                    setFrom(e.target.value);
                  }}
                  disabled={loading}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Tugash sanasi
                </label>
                <Input
                  type="date"
                  value={to}
                  onChange={(e) => {
                    setPreset("custom");
                    setTo(e.target.value);
                  }}
                  disabled={loading}
                />
              </div>
            </div>

            {invalidRange ? (
              <p className="text-xs text-destructive">
                Boshlanish sanasi tugash sanasidan katta bo&apos;lmasligi kerak.
              </p>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={loading}
            >
              Bekor qilish
            </Button>
            <Button
              type="button"
              onClick={handleDownload}
              disabled={loading || invalidRange}
            >
              {loading ? <Spinner /> : <Download className="size-4" />}
              {kind === "docx" ? "Yuklab olish (.docx)" : "Yuklab olish (.xlsx)"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
