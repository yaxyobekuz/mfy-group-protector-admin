"use client";

/**
 * QIDIRUVLI TANLOV — uzun ro'yxatlar uchun.
 *
 * ⚠️ PORTAL (`createPortal` + `position: fixed`): jadval yoki karta
 * `overflow-hidden` / `overflow-x-auto` ichida bo'lsa ham, ro'yxat hech qachon
 * qirqilib qolmaydi va ekran chegarasiga qarab pastga yoki tepaga ochiladi.
 */

import { Check, ChevronDown, Search } from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "@/shared/lib/cn";

export interface SearchableOption {
  value: string;
  label: string;
  /** Ikkinchi qator — masalan MFY uchun tuman nomi. */
  hint?: string;
}

interface SearchableSelectProps {
  value: string | null;
  onValueChange: (value: string | null) => void;
  options: SearchableOption[];
  placeholder?: string;
  /** "Tanlovni bekor qilish" qatori. `null` bo'lsa — qator yo'q. */
  clearLabel?: string | null;
  searchPlaceholder?: string;
  emptyLabel?: string;
  disabled?: boolean;
  className?: string;
}

interface MenuPosition {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
}

/** Apostrof variantlari va katta-kichik harflarni tenglashtirish. */
const normalize = (value: string): string =>
  value
    .toLocaleLowerCase("uz")
    .replace(/[‘’ʻʼ`']/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const SearchableSelect = ({
  value,
  onValueChange,
  options,
  placeholder = "Tanlang",
  clearLabel = null,
  searchPlaceholder = "Qidirish...",
  emptyLabel = "Topilmadi",
  disabled,
  className,
}: SearchableSelectProps) => {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [menuPos, setMenuPos] = React.useState<MenuPosition | null>(null);

  const rootRef = React.useRef<HTMLDivElement>(null);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const selected = options.find((option) => option.value === value) ?? null;

  const filtered = React.useMemo(() => {
    const needle = normalize(query);
    if (!needle) return options;

    return options.filter(
      (option) =>
        normalize(option.label).includes(needle) ||
        (option.hint ? normalize(option.hint).includes(needle) : false),
    );
  }, [options, query]);

  const updatePosition = React.useCallback(() => {
    const anchor = triggerRef.current ?? rootRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(Math.max(rect.width, 240), window.innerWidth - 16);
    const left = Math.min(Math.max(8, rect.left), window.innerWidth - width - 8);
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;

    if (spaceBelow < 240 && spaceAbove > spaceBelow) {
      setMenuPos({
        bottom: window.innerHeight - rect.top + 4,
        left,
        width,
        maxHeight: Math.min(280, Math.max(120, spaceAbove - 56)),
      });
    } else {
      setMenuPos({
        top: rect.bottom + 4,
        left,
        width,
        maxHeight: Math.min(280, Math.max(120, spaceBelow - 56)),
      });
    }
  }, []);

  React.useLayoutEffect(() => {
    if (!open) {
      setMenuPos(null);
      return;
    }

    updatePosition();

    const onScroll = () => updatePosition();
    const onResize = () => updatePosition();

    window.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      window.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("resize", onResize);
    };
  }, [open, updatePosition]);

  // Tashqariga bosilganda yopiladi — portaled menyuni ham hisobga oladi.
  React.useEffect(() => {
    if (!open) return;

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target)) return;
      if (menuRef.current?.contains(target)) return;
      setOpen(false);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  React.useEffect(() => {
    if (open) {
      const raf = requestAnimationFrame(() => {
        inputRef.current?.focus({ preventScroll: true });
      });
      return () => cancelAnimationFrame(raf);
    } else {
      setQuery("");
    }
  }, [open]);

  const choose = (next: string | null) => {
    onValueChange(next);
    setOpen(false);
  };

  const menuNode =
    open && menuPos ? (
      <div
        ref={menuRef}
        style={{
          position: "fixed",
          left: menuPos.left,
          width: menuPos.width,
          ...(menuPos.top !== undefined
            ? { top: menuPos.top }
            : { bottom: menuPos.bottom }),
        }}
        className="z-[9999] overflow-hidden rounded-md border bg-card text-card-foreground shadow-lg"
      >
        <div className="flex items-center gap-2 border-b px-2.5">
          <Search className="size-3.5 shrink-0 opacity-50" />
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") setOpen(false);
              if (event.key === "Enter") {
                const first = filtered[0];
                if (!first) return;
                event.preventDefault();
                choose(first.value);
              }
            }}
            placeholder={searchPlaceholder}
            className="h-9 w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </div>

        <div
          className="overflow-y-auto p-1"
          style={{ maxHeight: menuPos.maxHeight }}
        >
          {clearLabel !== null && !query ? (
            <Row
              label={clearLabel}
              selected={value === null}
              onSelect={() => choose(null)}
            />
          ) : null}

          {filtered.length === 0 ? (
            <p className="px-2 py-3 text-center text-xs text-muted-foreground">
              {emptyLabel}
            </p>
          ) : (
            filtered.map((option) => (
              <Row
                key={option.value}
                label={option.label}
                hint={option.hint}
                selected={option.value === value}
                onSelect={() => choose(option.value)}
              />
            ))
          )}
        </div>
      </div>
    ) : null;

  return (
    <div ref={rootRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        disabled={disabled}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-9 w-full items-center justify-between gap-2 rounded-md border border-input bg-card px-3 py-2 text-left text-sm shadow-sm",
          "focus:outline-none focus:ring-2 focus:ring-ring",
          "disabled:cursor-not-allowed disabled:opacity-50",
          !selected && "text-muted-foreground",
        )}
      >
        <span className="min-w-0 flex-1 truncate">
          {selected ? (
            <>
              <span>{selected.label}</span>
              {selected.hint ? (
                <span className="text-muted-foreground"> · {selected.hint}</span>
              ) : null}
            </>
          ) : (
            placeholder
          )}
        </span>
        <ChevronDown className="size-4 shrink-0 opacity-50" />
      </button>

      {menuNode && typeof document !== "undefined"
        ? createPortal(menuNode, document.body)
        : null}
    </div>
  );
};

const Row = ({
  label,
  hint,
  selected,
  onSelect,
}: {
  label: string;
  hint?: string;
  selected: boolean;
  onSelect: () => void;
}) => (
  <button
    type="button"
    onClick={onSelect}
    className={cn(
      "flex w-full items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm",
      "hover:bg-accent hover:text-accent-foreground",
      selected && "bg-accent/60 font-medium",
    )}
  >
    <span className="min-w-0 flex-1">
      <span className="block truncate">{label}</span>
      {hint ? (
        <span className="block truncate text-xs text-muted-foreground">
          {hint}
        </span>
      ) : null}
    </span>
    {selected ? <Check className="size-3.5 shrink-0" /> : null}
  </button>
);
