/**
 * TARQATMA — QUERY VA MUTATSIYALAR.
 *
 * ⚠️ AUDITORIYA HAJMI ALOHIDA SO'ROV (`preview`): u har tanlov
 * o'zgarganda qayta so'raladi va "1 240 kishiga yuboriladi" degan
 * son hudud noto'g'ri tanlanganini TO'XTATADI. Usiz xato faqat
 * yuborilgandan keyin bilinardi — qaytarib bo'lmaydigan paytda.
 *
 * ⚠️ RO'YXAT ISHLAYOTGAN TARQATMA BORIDA O'ZI YANGILANADI: aks
 * holda operator "yuborildi" degan sonni ko'rish uchun sahifani
 * qo'lda yangilab turardi.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type {
  AudienceSize,
  Broadcast,
  BroadcastAudience,
  BroadcastButton,
  BroadcastDelivery,
  BroadcastMode,
  BroadcastParseMode,
  BroadcastRecipient,
  BroadcastRepeat,
  BroadcastSchedule,
  Paginated,
} from "@/shared/api/types";

export interface BroadcastFilters {
  status?: string;
  audience?: string;
  page?: number;
  limit?: number;
}

export const useBroadcasts = (filters: BroadcastFilters) =>
  useQuery({
    queryKey: queryKeys.broadcasts.list(filters),
    queryFn: () => api.get<Paginated<Broadcast>>("/broadcasts", { ...filters }),
    placeholderData: (previous) => previous,
    /**
     * ⚠️ `scheduled` HAM KUZATILADI: rejalashtirilgan tarqatma
     * vaqti kelganda job uni boshlaydi va panel buni o'zi
     * ko'rsatishi kerak — operator sahifani ochiq qoldirgan
     * bo'lishi mumkin.
     */
    refetchInterval: (query) => {
      const items = query.state.data?.items ?? [];
      const busy = items.some(
        (item) =>
          item.status === "pending" ||
          item.status === "sending" ||
          item.status === "scheduled",
      );
      return busy ? 3000 : false;
    },
  });

export interface BroadcastTarget {
  audience: BroadcastAudience;
  districtId?: string;
  mahallaId?: string;
  activeDays?: number;
  chatIds?: string[];
}

export interface BroadcastInput extends BroadcastTarget {
  mode: BroadcastMode;
  title?: string;
  message?: string;
  fromChatId?: string;
  sourceMessageId?: string;
  parseMode?: BroadcastParseMode;
  disablePreview?: boolean;
  silent?: boolean;
  pinMessage?: boolean;
  categoryId?: string;
  templateKey?: string;
  mediaType?: "photo" | "video" | "document";
  mediaPath?: string;
  mediaName?: string;
  buttons?: BroadcastButton[];
  scheduledAt?: string;
}

export const useAudienceSize = (target: BroadcastTarget | null) =>
  useQuery({
    queryKey: queryKeys.broadcasts.list({ preview: target }),
    queryFn: () => api.post<AudienceSize>("/broadcasts/preview", { ...target }),
    enabled: target !== null,
    staleTime: 30_000,
  });

export const useBroadcastRecipients = (
  id: string | null,
  status: BroadcastDelivery | undefined,
) =>
  useQuery({
    queryKey: queryKeys.broadcasts.list({ recipients: id, status }),
    queryFn: () =>
      api.get<Paginated<BroadcastRecipient>>(`/broadcasts/${id}/recipients`, {
        ...(status ? { status } : {}),
        limit: 100,
      }),
    enabled: Boolean(id),
  });

export const useSendBroadcast = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: BroadcastInput) => api.post<Broadcast>("/broadcasts", input),
    onSuccess: (broadcast) => {
      toast.success(
        broadcast.scheduledAt
          ? "Tarqatma rejalashtirildi"
          : "Tarqatma boshlandi — holati ro'yxatda ko'rinadi",
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.broadcasts.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Yuborilmadi");
    },
  });
};

/**
 * SINOV XABARI — FAQAT O'ZIGA.
 *
 * ⚠️ RO'YXAT YANGILANMAYDI: sinov tarqatma emas va tarixga
 * tushmaydi (serverda ham yozuv yaratilmaydi).
 */
export interface UploadedBroadcastMedia {
  mediaType: "photo" | "video" | "document";
  mediaPath: string;
  mediaName: string;
  size: number;
}

export const useUploadBroadcastMedia = () =>
  useMutation({
    mutationFn: (form: FormData) =>
      api.upload<UploadedBroadcastMedia>("/broadcasts/upload", form),
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? error.message : "Faylni yuklab bo'lmadi",
      );
    },
  });

export const useTestBroadcast = () =>
  useMutation({
    mutationFn: (input: BroadcastInput) => api.post<{ ok: true }>("/broadcasts/test", input),
    onSuccess: () => toast.success("Sinov xabari Telegram'ga yuborildi"),
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Sinov yuborilmadi");
    },
  });

export const useCancelBroadcast = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      api.post<{ id: string; stopping: boolean }>(`/broadcasts/${id}/cancel`, {}),
    onSuccess: (result) => {
      toast.success(
        result.stopping
          ? "To'xtatilmoqda — yuborilganlarni qaytarib bo'lmaydi"
          : "Tarqatma bekor qilindi",
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.broadcasts.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "To'xtatilmadi");
    },
  });
};

export const useRetryBroadcast = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      api.post<{ id: string; targets: number }>(`/broadcasts/${id}/retry`, {}),
    onSuccess: (result) => {
      toast.success(`${result.targets} ta manzilga qayta yuborilmoqda`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.broadcasts.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Qayta yuborilmadi");
    },
  });
};

// ════════════════════════════════════════════════════════════════════
//  TAKRORIY TARQATMA
// ════════════════════════════════════════════════════════════════════

/**
 * ⚠️ MAZMUN MAYDONLARI `BroadcastInput` DAN MEROS: bir martalik
 * tarqatmaga yangi imkoniyat qo'shilganda (tugma, qadash) u
 * takroriysiga ham o'zi yetib boradi — nusxa yozilsa, bittasi
 * albatta eskirardi (serverdagi `CreateScheduleDto` bilan ayni
 * qaror).
 */
export interface ScheduleInput extends Omit<BroadcastInput, "scheduledAt"> {
  repeat: BroadcastRepeat;
  /** `"HH:MM"` — Toshkent vaqti. `daily` va `weekly` uchun. */
  times?: string[];
  /** 0 = yakshanba … 6 = shanba. Faqat `weekly`. */
  weekdays?: number[];
  /** Har soatning qaysi daqiqasida. Faqat `hourly`. */
  minute?: number;
  startsAt?: string;
  endsAt?: string;
}

/**
 * ⚠️ RO'YXAT SAHIFALANMAYDI: qoidalar soni o'nlab bo'ladi (minglab
 * emas) va sahifalash "keyingisi qachon chiqadi" degan savolni
 * ikkinchi sahifaga yashirib qo'yardi.
 */
export const useSchedules = () =>
  useQuery({
    queryKey: queryKeys.broadcasts.schedules(),
    queryFn: () => api.get<BroadcastSchedule[]>("/broadcasts/schedules"),
    /**
     * ⚠️ DAQIQADA BIR MARTA YANGILANADI: qoida job orqali ishga
     * tushadi va "keyingi vaqt" o'zgaradi — panel ochiq turganda
     * u eskirgan qolsa, xodim "qoida ishlamayapti" deb o'ylardi.
     */
    refetchInterval: 60_000,
  });

export const useCreateSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: ScheduleInput) =>
      api.post<BroadcastSchedule>("/broadcasts/schedules", input),
    onSuccess: () => {
      toast.success("Takroriy tarqatma qo'shildi");
      void queryClient.invalidateQueries({ queryKey: queryKeys.broadcasts.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Saqlanmadi");
    },
  });
};

/**
 * TO'XTATADI YOKI QAYTA YOQADI.
 *
 * ⚠️ O'CHIRISHDAN ALOHIDA: to'xtatish qaytarib bo'ladigan qaror,
 * o'chirish esa yo'q.
 */
export const useSetScheduleActive = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      api.post<BroadcastSchedule>(`/broadcasts/schedules/${id}/active`, { isActive }),
    onSuccess: (schedule) => {
      toast.success(schedule.isActive ? "Qoida yoqildi" : "Qoida to'xtatildi");
      void queryClient.invalidateQueries({ queryKey: queryKeys.broadcasts.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "O'zgartirilmadi");
    },
  });
};

export const useDeleteSchedule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<{ id: string }>(`/broadcasts/schedules/${id}`),
    onSuccess: () => {
      toast.success("Qoida o'chirildi");
      void queryClient.invalidateQueries({ queryKey: queryKeys.broadcasts.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "O'chirilmadi");
    },
  });
};
