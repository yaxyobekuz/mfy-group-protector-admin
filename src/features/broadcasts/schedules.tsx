"use client";

/**
 * TAKRORIY TARQATMALAR — QOIDALAR RO'YXATI.
 *
 * ⚠️ TARIXDAN ALOHIDA RO'YXAT: tarix "nima yuborildi" degan
 * DALIL, bu esa "nima yuboriladi" degan BUYRUQ. Bitta ro'yxatga
 * qo'shilsa, qoida qatori "yuborildi: 0" bo'lib ko'rinardi —
 * holbuki u hali chiqmagan va xato ham qilmagan.
 *
 * ⚠️ "KEYINGI VAQT" ENG MUHIM USTUN: xodim bu ro'yxatni aynan
 * "ertalab nima chiqadi" degan savol bilan ochadi. Usiz u
 * qoidaning vaqtlarini o'qib, bugungi kunni o'zi hisoblashi
 * kerak bo'lardi.
 */

import { useState } from "react";
import { Pause, Play, Repeat, Trash2 } from "lucide-react";

import {
  useDeleteSchedule,
  useSchedules,
  useSetScheduleActive,
} from "@/features/broadcasts/api";
import type { BroadcastSchedule } from "@/shared/api/types";
import {
  AUDIENCE_LABELS,
  REPEAT_LABELS,
  WEEKDAYS,
} from "@/shared/config/labels";
import { formatDateTimeUz } from "@/shared/lib/date";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { EmptyState, Spinner } from "@/shared/ui/states";

/**
 * QOIDANI ODAM O'QIYDIGAN SATRGA AYLANTIRADI.
 *
 * ⚠️ BITTA JOYDA: ayni satr ro'yxatda ham, tasdiqlash matnida ham
 * kerak va ikki joyda yozilsa, bittasi albatta eskirardi.
 */
export const describeRepeat = (schedule: BroadcastSchedule): string => {
  if (schedule.repeat === "hourly") {
    const minute = String(schedule.minute ?? 0).padStart(2, "0");
    return `Har soat :${minute} da`;
  }

  const times = schedule.times.join(", ");

  if (schedule.repeat === "weekly") {
    /*
     * ⚠️ TARTIB `WEEKDAYS` DAN OLINADI, SAQLANGAN MASSIVDAN EMAS:
     * xodim kunlarni istalgan tartibda bosadi va "Juma, Dushanba"
     * degan satr o'qilmaydigan bo'lardi.
     */
    const days = WEEKDAYS.filter((day) => schedule.weekdays.includes(day.value))
      .map((day) => day.short)
      .join(", ");

    return `${days} — ${times}`;
  }

  return `Har kuni ${times}`;
};

export const BroadcastSchedules = () => {
  const schedules = useSchedules();

  if (schedules.isLoading) return <Spinner />;

  const items = schedules.data ?? [];

  if (items.length === 0) {
    return (
      <EmptyState
        title="Takroriy tarqatma yo'q"
        hint="Yig'uvchida «Har kuni», «Har hafta» yoki «Har soat» ni tanlang."
      />
    );
  }

  return (
    <div className="space-y-2">
      {items.map((schedule) => (
        <ScheduleRow key={schedule.id} schedule={schedule} />
      ))}
    </div>
  );
};

const ScheduleRow = ({ schedule }: { schedule: BroadcastSchedule }) => {
  const setActive = useSetScheduleActive();
  const remove = useDeleteSchedule();

  const [confirmingDelete, setConfirmingDelete] = useState(false);

  return (
    <div className="rounded-xl border border-border p-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Repeat className="size-3.5 shrink-0 text-muted-foreground" />
            <span className="truncate text-sm font-medium">
              {schedule.title || schedule.text?.slice(0, 60) || "Nomsiz"}
            </span>
            <Badge>{REPEAT_LABELS[schedule.repeat]}</Badge>
            {/*
              ⚠️ TO'XTATILGANI OCHIQ BELGILANADI: usiz qoida
              ro'yxatda turib, chiqmay qo'yardi va xodim sababini
              izlab yurardi.
            */}
            {schedule.isActive ? null : (
              <Badge className="bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300">
                To&apos;xtatilgan
              </Badge>
            )}
          </div>

          <p className="mt-1 text-xs text-muted-foreground">
            {describeRepeat(schedule)} · {AUDIENCE_LABELS[schedule.audience]}
            {schedule.district ? ` · ${schedule.district.name}` : ""}
            {schedule.mahalla ? ` · ${schedule.mahalla.name}` : ""}
          </p>

          <p className="mt-1 text-xs text-muted-foreground">
            {schedule.isActive && schedule.nextRunAt
              ? `Keyingisi: ${formatDateTimeUz(schedule.nextRunAt)}`
              : "Keyingi vaqt yo'q"}
            {schedule.runCount > 0 ? ` · ${schedule.runCount} marta yuborilgan` : ""}
            {schedule.endsAt ? ` · ${formatDateTimeUz(schedule.endsAt)} gacha` : ""}
          </p>

          {/*
            ⚠️ NOSOZLIK KO'RINADI, LEKIN QOIDA TO'XTAMAYDI: bir
            martalik tarmoq uzilishi butun qoidani o'chirib
            qo'yardi — sabab esa aytilmasa, xodim "nega
            chiqmadi" degan savolga javob topa olmasdi.
          */}
          {schedule.lastError ? (
            <p className="mt-1 text-xs text-destructive">
              Oxirgi urinish: {schedule.lastError}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            title={schedule.isActive ? "To'xtatish" : "Yoqish"}
            disabled={setActive.isPending}
            onClick={() =>
              setActive.mutate({ id: schedule.id, isActive: !schedule.isActive })
            }
          >
            {schedule.isActive ? (
              <Pause className="size-4" />
            ) : (
              <Play className="size-4" />
            )}
          </Button>

          {/*
            ⚠️ O'CHIRISH IKKI BOSQICHLI: qoidani o'chirish uni
            qaytarib bo'lmaydi va u yaratgan tarqatmalar tarixda
            "qayerdan kelgani" noma'lum bo'lib qolardi. To'xtatish
            esa qaytariladigan qaror va u chapda turadi.
          */}
          {confirmingDelete ? (
            <>
              <Button
                variant="destructive"
                size="sm"
                disabled={remove.isPending}
                onClick={() => remove.mutate(schedule.id)}
              >
                O&apos;chirilsin
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setConfirmingDelete(false)}
              >
                Yo&apos;q
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              size="icon"
              title="O'chirish"
              onClick={() => setConfirmingDelete(true)}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
