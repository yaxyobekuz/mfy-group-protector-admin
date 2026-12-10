"use client";

import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/ui/dialog";
import { Button } from "@/shared/ui/button";
import { Label, Textarea } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/states";
import { cn } from "@/shared/lib/cn";

interface ReasonDialogProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  previewText?: string;
  notice?: string;
  label: string;
  placeholder: string;
  minLength: number;
  maxLength?: number;
  submitLabel: string;
  submitVariant?: "default" | "destructive" | "outline";
  isSubmitting: boolean;
  onSubmit: (reason: string) => void;
}

export const ReasonDialog = ({
  open,
  onClose,
  title,
  description,
  previewText,
  notice,
  label,
  placeholder,
  minLength,
  maxLength = 2000,
  submitLabel,
  submitVariant = "default",
  isSubmitting,
  onSubmit,
}: ReasonDialogProps) => {
  const [value, setValue] = useState("");

  useEffect(() => {
    if (!open) setValue("");
  }, [open]);

  const trimmed = value.trim();
  const len = trimmed.length;
  const isValid = len >= minLength;

  const handleSubmit = () => {
    if (!isValid || isSubmitting) return;
    onSubmit(trimmed);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && !isSubmitting && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>

        <div className="space-y-4">
          {previewText ? (
            <blockquote className="rounded-md bg-muted/50 p-3 text-sm leading-relaxed">
              {previewText}
            </blockquote>
          ) : null}

          {notice ? (
            <div className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              {notice}
            </div>
          ) : null}

          <div className="space-y-1.5">
            <Label htmlFor="reason-dialog-textarea">
              {label} <span className="text-destructive">*</span>
            </Label>
            <Textarea
              id="reason-dialog-textarea"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder={placeholder}
              maxLength={maxLength}
              rows={4}
              disabled={isSubmitting}
            />
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">
                Kamida {minLength} ta belgi kiritilishi shart
              </span>
              <span
                className={cn(
                  "font-medium tabular-nums",
                  isValid
                    ? "text-emerald-600 dark:text-emerald-400"
                    : len > 0
                      ? "text-amber-600 dark:text-amber-400"
                      : "text-muted-foreground",
                )}
              >
                {len} / {minLength} belgi
              </span>
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={isSubmitting}>
            Bekor qilish
          </Button>
          <Button
            variant={submitVariant}
            onClick={handleSubmit}
            disabled={!isValid || isSubmitting}
          >
            {isSubmitting ? <Spinner /> : null}
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
