"use client";

import { RequestReminder } from "@/features/broadcasts/reminders";
import { Bot } from "lucide-react";

import { useSession } from "@/entities/session/auth-provider";
import { BroadcastComposer } from "@/features/broadcasts/composer";
import { BroadcastHistory } from "@/features/broadcasts/history";
import { BroadcastSchedules } from "@/features/broadcasts/schedules";
import { EmptyState } from "@/shared/ui/states";
import { PageHeader } from "@/widgets/page-header/page-header";

export default function BroadcastsPage() {
  const { user, can } = useSession();
  const isFullAdmin = user?.role === "owner" || can("broadcast.send");
  const isDistrictOperator = !isFullAdmin && can("broadcast.district_remind");

  if (user?.role==="viewer" && user.scopeKind==="district" && user.assignedCategoryIds?.length)
    return <><PageHeader title="Guruhga eslatma"/><RequestReminder/></>;
  if (!isFullAdmin && !isDistrictOperator) {
    return (
      <EmptyState
        title="Sizda bu bo'limga ruxsat yo'q"
        hint="Eslatma yuborish uchun «broadcast.send» yoki «broadcast.district_remind» ruxsati kerak."
      />
    );
  }

  return (
    <>
      <PageHeader title={isFullAdmin ? "Eslatmalar va tarqatma" : "Tuman eslatmalari"} />

      <div className="grid gap-4 xl:grid-cols-5">
        <div className="xl:col-span-3">
          <BroadcastComposer />

          {isFullAdmin ? (
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-secondary/60 px-3.5 py-3 text-xs text-muted-foreground">
              <Bot className="mt-0.5 size-4 shrink-0" />
              <p>
                Tayyor Telegram postini asl manbasidan uzatish (<b>forward/copy</b>)
                uchun botga <code className="text-[11px]">/admin</code> yozishingiz
                ham mumkin. Rasm, video va hujjatlarni esa to&apos;g&apos;ridan-to&apos;g&apos;ri
                yuqoridagi formadan yuklab yuborishingiz mumkin.
              </p>
            </div>
          ) : null}
        </div>

        <div className="space-y-6 xl:col-span-2">
          {isFullAdmin ? (
            <div>
              <h2 className="mb-3 text-sm font-semibold tracking-tight">
                Takroriy tarqatmalar
              </h2>
              <BroadcastSchedules />
            </div>
          ) : null}

          <div>
            <h2 className="mb-3 text-sm font-semibold tracking-tight">Tarix</h2>
            <BroadcastHistory />
          </div>
        </div>
      </div>
    </>
  );
}
