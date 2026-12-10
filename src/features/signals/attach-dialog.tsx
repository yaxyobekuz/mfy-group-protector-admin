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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/states";

interface Props {
  signal: Signal | null;
  onClose: () => void;
  onSubmit: (input: {
    id: string;
    categoryId: string;
    title?: string;
    priority?: IssuePriority;
  }) => void;
  isSubmitting: boolean;
}

const SUGGESTED_PRIORITY: Record<Signal["severity"], IssuePriority> = {
  low: "low",
  normal: "normal",
  high: "high",
};

export const AttachSignalDialog = ({
  signal,
  onClose,
  onSubmit,
  isSubmitting,
}: Props) => {
  const { user } = useSession();
  const isViewer = user?.role === "viewer";
  const { data: categories, isLoading } = useActiveCategories();

  const [categoryId, setCategoryId] = useState("");
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<IssuePriority>("normal");

  useEffect(() => {
    if (!signal) return;
    setCategoryId(isViewer ? (signal.category?.id ?? "") : "");
    setTitle("");
    setPriority(SUGGESTED_PRIORITY[signal.severity]);
  }, [signal, isViewer]);

  useEffect(() => {
    const suggested = signal?.category?.id;
    if (!suggested || !categories) return;
    const exists = categories.some((category) => category.id === suggested);
    if (!exists) return;
    if (isViewer) {
      setCategoryId(suggested);
    } else {
      setCategoryId((current) => current || suggested);
    }
  }, [signal, categories, isViewer]);

  if (!signal) return null;

  const lockedCategoryId = isViewer ? (signal.category?.id ?? categoryId) : categoryId;

  const handleSubmit = () => {
    if (!lockedCategoryId) return;
    onSubmit({
      id: signal.id,
      categoryId: lockedCategoryId,
      title: title.trim() || undefined,
      priority,
    });
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Murojaatga aylantirish</DialogTitle>
          <DialogDescription>
            Signal rasmiy murojaat navbatiga tushadi.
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
              <Select
                value={lockedCategoryId}
                onValueChange={(val) => {
                  if (!isViewer) setCategoryId(val);
                }}
                disabled={isViewer}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Tanlang" />
                </SelectTrigger>
                <SelectContent>
                  {categories?.map((category) => (
                    <SelectItem key={category.id} value={category.id}>
                      {category.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}

            {isViewer ? (
              <p className="text-xs text-muted-foreground">
                Yo&apos;nalishni faqat tuman operatori o&apos;zgartira oladi
              </p>
            ) : signal.category && categoryId === signal.category.id ? (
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
            <Select
              value={priority}
              onValueChange={(value) => setPriority(value as IssuePriority)}
            >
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
          <Button onClick={handleSubmit} disabled={!lockedCategoryId || isSubmitting}>
            {isSubmitting ? <Spinner /> : null}
            Yaratish
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
