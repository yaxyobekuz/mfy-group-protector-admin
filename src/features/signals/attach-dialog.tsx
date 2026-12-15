"use client";

import { useEffect, useState } from "react";
import { useSession } from "@/entities/session/auth-provider";
import { useActiveCategories } from "@/features/issues/api";
import type { IssuePriority, Signal } from "@/shared/api/types";
import { ISSUE_PRIORITY } from "@/shared/config/labels";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Switch } from "@/shared/ui/switch";
import { Label } from "@/shared/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/states";

interface Props {
  signal: Signal | null;
  onClose: () => void;
  onSubmit: (input: { id: string; categoryIds: string[]; title?: string; priority?: IssuePriority }) => void;
  isSubmitting: boolean;
}

const SUGGESTED_PRIORITY: Record<Signal["severity"], IssuePriority> = {
  low: "low",
  normal: "normal",
  high: "high",
};

export const AttachSignalDialog = ({ signal, onClose, onSubmit, isSubmitting }: Props) => {
  const { user } = useSession();
  const isViewer = user?.role === "viewer";
  const { data: categories, isLoading } = useActiveCategories();

  const [ids, setIds] = useState<string[]>([]);
  const [multi, setMulti] = useState(false);
  const [priority, setPriority] = useState<IssuePriority>("normal");

  useEffect(() => {
    if (!signal) return;
    setIds(signal.category ? [signal.category.id] : []);
    setMulti(false);
    setPriority(SUGGESTED_PRIORITY[signal.severity]);
  }, [signal?.id, signal?.category?.id, signal?.severity, isViewer]);

  if (!signal) return null;
  const selected = ids.filter((id) =>
    isViewer ? id === signal.category?.id : categories?.some((c) => c.id === id),
  );
  const choices = (categories ?? []).filter((c) => !c.parentId || c.id === signal.category?.id);
  const blocked = (id: string) => signal.siblings?.some((s) => s.categoryId === id && s.status !== "new");
  const handleSubmit = () => {
    if (!selected.length) return;
    onSubmit({
      id: signal.id,
      categoryIds: selected,
      priority,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Murojaatga aylantirish</DialogTitle>
          <DialogDescription>
            {isViewer
              ? "Signal sizning yo‘nalishingizga biriktiriladi."
              : "Yo‘nalishni tekshiring va muhimlik darajasini belgilang."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <blockquote className="max-h-[16dvh] overflow-y-auto break-words rounded-md bg-muted/50 p-3 text-sm leading-relaxed">
            {signal.summary}
          </blockquote>

          <div className="space-y-1.5">
            <Label>
              Yo&apos;nalish <span className="text-destructive">*</span>
            </Label>

            {isLoading ? (
              <div className="flex h-9 items-center px-3">
                <Spinner className="text-muted-foreground" />
              </div>
            ) : (categories?.length ?? 0) === 0 ? (
              <p className="text-sm text-destructive">
                Faol yo&apos;nalish yo&apos;q. Sozlamalarda qo&apos;shing.
              </p>
            ) : (
              <Select
                disabled={isViewer || isSubmitting}
                value={selected[0] ?? ""}
                onValueChange={(id) => setIds([id, ...selected.slice(1).filter((x) => x !== id)])}
              >
                <SelectTrigger className="w-full min-w-0" aria-label="Asosiy yo‘nalish">
                  <SelectValue placeholder="Yo‘nalishni tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {choices.map((c) => (
                    <SelectItem value={c.id} key={c.id} disabled={!!blocked(c.id)}>
                      {c.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {isViewer ? (
              <p className="text-xs text-muted-foreground">
                Yo‘nalishni hudud operatori o‘zgartirishi mumkin.
              </p>
            ) : (
              <div className="mt-3 overflow-hidden rounded-xl border">
                <label
                  htmlFor="add-departments"
                  className="flex cursor-pointer items-center justify-between gap-3 p-3 text-sm font-medium"
                >
                  Qo‘shimcha yo‘nalishlar
                  <Switch
                    id="add-departments"
                    checked={multi}
                    disabled={!selected[0] || isSubmitting}
                    onCheckedChange={(v) => {
                      setMulti(v);
                      if (!v) setIds(selected.slice(0, 1));
                    }}
                  />
                </label>
                {multi && (
                  <>
                    <p className="px-3 pb-2 text-xs text-muted-foreground">
                      Har bir tanlangan yo‘nalish uchun shu hududda alohida murojaat yaratiladi.
                    </p>
                    <div className="max-h-[25dvh] divide-y overflow-y-auto border-t">
                      {choices
                        .filter((c) => c.id !== selected[0])
                        .map((c) => (
                          <label
                            key={c.id}
                            className="flex items-center gap-3 px-3 py-2.5 text-sm hover:bg-muted has-[:checked]:bg-primary/10"
                          >
                            <input
                              type="checkbox"
                              className="size-4 shrink-0 accent-primary"
                              disabled={!!blocked(c.id) || isSubmitting}
                              checked={selected.includes(c.id)}
                              onChange={(e) =>
                                setIds(
                                  e.target.checked
                                    ? [...selected, c.id]
                                    : selected.filter((id) => id !== c.id),
                                )
                              }
                            />
                            {c.name}
                            {blocked(c.id) && (
                              <span className="ml-auto text-xs text-muted-foreground">Ko‘rib chiqilgan</span>
                            )}
                          </label>
                        ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Muhimligi</Label>
            <Select value={priority} onValueChange={(value) => setPriority(value as IssuePriority)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ISSUE_PRIORITY).map(([value, def]) => (
                  <SelectItem key={value} value={value}>
                    {def.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Bekor qilish
          </Button>
          <Button onClick={handleSubmit} disabled={!selected.length || isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            Yaratish {selected.length > 1 && "(" + selected.length + ")"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
