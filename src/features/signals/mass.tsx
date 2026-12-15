"use client";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import { useSession } from "@/entities/session/auth-provider";
import type { UtilityMass } from "@/shared/api/types";
import { formatDateTimeUz } from "@/shared/lib/date";
import { ChevronDown, Users } from "lucide-react";

export function Mass({ id, mass }: { id: string; mass: UtilityMass }) {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const entries = useQuery({
    queryKey: ["utility-reports", user?.id, id, mass.messages],
    queryFn: () => api.get<{ id: string; text: string; sentAt: string }[]>("/signals/" + id + "/reports"),
    enabled: open,
  });
  const n = mass.people;
  const [tag, color] =
    n >= 11
      ? ["Yuqori e’tibor", "bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200"]
      : n >= 6
        ? ["Ommaviy", "bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-200"]
        : n >= 3
          ? ["Takroriy", "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"]
          : ["Oddiy", "bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"];
  return (
    <div className="space-y-2">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
        className={
          "flex w-full flex-wrap items-center gap-x-2 gap-y-1 rounded-lg px-3 py-2 text-left text-xs " + color
        }
      >
        <Users className="size-4" />
        <strong>{tag}</strong>
        <span className="font-medium">
          {mass.messages} ta xabar · {n ? n + " nafar fuqaro" : "Muallif noma’lum"}
        </span>
        <span className="ml-auto flex items-center gap-2">
          {open ? "Yopish" : "Xabarlarni ko‘rish"}
          <ChevronDown className={open ? "size-4 rotate-180" : "size-4"} />
        </span>
      </button>
      {open && (
        <div className="max-h-80 divide-y overflow-y-auto rounded-lg border px-3 text-sm">
          {entries.isLoading
            ? "Yuklanmoqda…"
            : entries.isError
              ? "Xabarlarni yuklab bo‘lmadi"
              : entries.data?.map((m, i) => (
                  <div key={m.id} className="space-y-1 py-2">
                    <p className="text-xs text-muted-foreground">
                      {i + 1} · {formatDateTimeUz(m.sentAt)}
                    </p>
                    <p className="whitespace-pre-wrap break-words">{m.text}</p>
                  </div>
                ))}
        </div>
      )}
    </div>
  );
}
