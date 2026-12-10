"use client";

import { useState } from "react";
import { Download, FileSpreadsheet } from "lucide-react";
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
    const mon = new Date(nowTash.getTime() - daysSinceMonday * 86_400_000);
    return { from: fmtUtcDate(mon), to: today };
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
  const [preset, setPreset] = useState<PresetKey>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [loading, setLoading] = useState(false);

  const isAllowed = user?.role === "owner" || user?.username === "x_user";
  if (!isAllowed) return null;

  const invalidRange = Boolean(from && to && from > to);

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
      const { blob, filename } = await api.download("/reports/svod.xlsx", {
        from: from || undefined,
        to: to || undefined,
      });
      saveBlob(blob, filename);
      toast.success("Svod hisoboti yuklab olindi");
      setOpen(false);
    } catch (error) {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Svod hisobotini yuklab olishda xato yuz berdi",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <FileSpreadsheet className="size-4" />
        Svodni yuklab olish (.xlsx)
      </Button>

      <Dialog open={open} onOpenChange={(next) => !loading && setOpen(next)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Svod hisobotini yuklab olish (.xlsx)</DialogTitle>
            <DialogDescription>
              16 hudud, 14 yo&apos;nalish, 16×14 matritsa va muddati o&apos;tgan murojaatlar
              reyestri bitta korporativ Excel faylida shakllantiriladi.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-1">
            <div>
              <p className="mb-2 text-xs font-medium text-muted-foreground">
                Davrni tanlang
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((item) => (
                  <Button
                    key={item.key}
                    type="button"
                    size="sm"
                    variant={preset === item.key ? "default" : "outline"}
                    onClick={() => selectPreset(item.key)}
                  >
                    {item.label}
                  </Button>
                ))}
              </div>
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
              Yuklab olish (.xlsx)
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
