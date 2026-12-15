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
import { Input, Label } from "@/shared/ui/input";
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
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<IssuePriority>("normal");

  useEffect(() => {
    if (!signal) return;
    setIds(signal.category ? [signal.category.id] : []);
    setTitle("");
    setPriority(SUGGESTED_PRIORITY[signal.severity]);
  }, [signal, isViewer]);

  if (!signal) return null;
  const selected = ids.filter((id) =>
    isViewer ? id === signal.category?.id : categories?.some((c) => c.id === id),
  );
  const handleSubmit = () => {
    if (!selected.length) return;
    onSubmit({
      id: signal.id,
      categoryIds: selected,
      title: title.trim() || undefined,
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
              : "Bir yoki bir nechta yo‘nalishni tanlang. Har biriga shu hududda alohida murojaat yaratiladi."}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <blockquote className="rounded-md bg-muted/50 p-3 text-sm leading-relaxed">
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
              <div className="max-h-[30dvh] overflow-y-auto rounded-lg border divide-y">
                {categories
                  ?.filter((c) =>
                    isViewer ? c.id === signal.category?.id : !c.parentId || c.id === signal.category?.id,
                  )
                  .map((c) => {
                    const sibling = signal.siblings?.find((s) => s.categoryId === c.id);
                    const blocked = sibling && sibling.status !== "new";
                    return (
                      <label
                        key={c.id}
                        className="flex items-center gap-3 px-3 py-2 text-sm has-[:checked]:bg-primary/10 hover:bg-muted"
                      >
                        <input
                          type="checkbox"
                          className="size-4 accent-primary"
                          checked={ids.includes(c.id)}
                          disabled={isViewer || blocked || isSubmitting}
                          onChange={(e) =>
                            setIds(e.target.checked ? [...ids, c.id] : ids.filter((id) => id !== c.id))
                          }
                        />
                        {c.name}
                        <span className="ml-auto text-xs text-muted-foreground">
                          {blocked
                            ? "Ko‘rib chiqilgan"
                            : c.id === signal.category?.id
                              ? "AI tavsiyasi"
                              : sibling
                                ? "Mavjud signal"
                                : ""}
                        </span>
                      </label>
                    );
                  })}
              </div>
            )}
            {isViewer ? (
              <p className="text-xs text-muted-foreground">
                Yo&apos;nalishni faqat tuman operatori o&apos;zgartira oladi
              </p>
            ) : signal.category && selected.includes(signal.category.id) ? (
              <p className="text-xs text-muted-foreground">
                Yo&apos;nalishni AI tanladi — tekshirib, kerak bo&apos;lsa o&apos;zgartiring.
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="attach-title">Sarlavha</Label>
            <Input
              id="attach-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Bo'sh qoldirilsa — xabarning birinchi gapidan"
              maxLength={200}
            />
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
            Yaratish ({selected.length})
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
