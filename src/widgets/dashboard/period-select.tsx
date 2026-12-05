"use client";

/**
 * DAVR TANLAGICHI — "SO'NGGI 30 KUN ⌄".
 *
 * ⚠️ UCHTA TUGMA O'RNIGA BITTA RO'YXAT: avval "7 kun | 30 kun |
 * 90 kun" uchta tugma edi va ular grafik sarlavhasining yarmini
 * egallab, sarlavha tor ekranda qisqarib ketardi. Maketda esa
 * bitta ixcham "tabletka" — tanlangan davr matn bilan yozilgan.
 *
 * ⚠️ TUB `<select>`, Radix EMAS: bu — formadagi yagona tanlov
 * va u uchun portal, fokus qulfi va klaviatura boshqaruvini
 * qayta yozish keraksiz. Brauzer buni O'ZI, telefonda esa
 * tizim ro'yxati bilan qiladi — bu panelni planshetdan
 * ochadigan xodim uchun qulayroq.
 *
 * ⚠️ `appearance-none` + O'Z BELGIMIZ: tub o'q har brauzerda
 * boshqacha chiziladi va ko'k panelda kulrang uchburchak
 * "sindirilgan element" bo'lib ko'rinardi.
 */

import { ChevronDown } from "lucide-react";

export interface PeriodOption {
  days: number;
  label: string;
}

export const PERIOD_OPTIONS: PeriodOption[] = [
  { days: 7, label: "So'nggi 7 kun" },
  { days: 30, label: "So'nggi 30 kun" },
  { days: 90, label: "So'nggi 90 kun" },
];

export const PeriodSelect = ({
  value,
  onChange,
  options = PERIOD_OPTIONS,
}: {
  value: number;
  onChange: (days: number) => void;
  options?: PeriodOption[];
}) => (
  <div className="relative shrink-0">
    <select
      aria-label="Davrni tanlang"
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="cursor-pointer appearance-none rounded-full border border-border bg-secondary/50 py-1 pl-3 pr-8 text-xs font-medium text-foreground transition-colors hover:bg-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {options.map((option) => (
        <option key={option.days} value={option.days}>
          {option.label}
        </option>
      ))}
    </select>
    <ChevronDown
      aria-hidden
      className="pointer-events-none absolute right-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground"
    />
  </div>
);
