/**
 * FUQAROLAR — query va mutatsiyalar (panel).
 *
 * ⚠️ FUQARO — XODIM EMAS: bu yerda ruxsat/qamrov yo'q, faqat ko'rish va
 * BLOKLASH (sabab bilan). Blok — `citizens.manage`, operatorда yo'q.
 */

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type {
  CitizenDetail,
  CitizenListItem,
  Paginated,
  RatingResponse,
} from "@/shared/api/types";

export interface CitizenFilters {
  districtId?: string;
  blocked?: boolean;
  search?: string;
  page?: number;
  limit?: number;
}

export const useCitizens = (filters: CitizenFilters) =>
  useQuery({
    queryKey: queryKeys.citizens.list(filters),
    queryFn: () => api.get<Paginated<CitizenListItem>>("/citizens", { ...filters }),
    placeholderData: (previous) => previous,
  });

export const useCitizen = (id: string) =>
  useQuery({
    queryKey: queryKeys.citizens.detail(id),
    queryFn: () => api.get<CitizenDetail>(`/citizens/${id}`),
    enabled: Boolean(id),
  });

export interface RatingFilters {
  districtId?: string;
  limit?: number;
}

/**
 * FAOL FUQAROLAR REYTINGI.
 *
 * ⚠️ ILOVADAGI REYTING BILAN AYNI RO'YXAT, lekin `/mobile/rating`
 * EMAS: u fuqaro tokeni bilan ishlaydi va xodimning hududiy
 * qamrovini bilmaydi. Panel uchun `/citizens/rating` — qamrov
 * serverda qo'llanadi.
 *
 * ⚠️ `staleTime` UZUN: ball murojaat yuborilganda yoki hal
 * qilinganda o'zgaradi, ya'ni daqiqa sayin emas. Qisqa bo'lsa,
 * panel ochiq turgan ekranni bir xil ro'yxat uchun qayta-qayta
 * so'rardi.
 */
export const useRating = (filters: RatingFilters, enabled = true) =>
  useQuery({
    queryKey: queryKeys.citizens.rating(filters),
    queryFn: () => api.get<RatingResponse>("/citizens/rating", { ...filters }),
    staleTime: 5 * 60_000,
    placeholderData: (previous) => previous,
    enabled,
  });

/**
 * ⚠️ `useBroadcast` BU YERDAN OLIB TASHLANDI — o'rnida
 * `features/broadcasts/api.ts`. Tarqatma endi fuqarolar bo'limining
 * ishi emas: u MFY guruhlariga ham boradi, hudud kesimi va tarixi bor
 * (`POST /broadcasts`).
 */

export const useBlockCitizen = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { id: string; blocked: boolean; reason?: string }) =>
      api.patch(`/citizens/${input.id}/block`, {
        blocked: input.blocked,
        reason: input.reason,
      }),
    onSuccess: (_result, input) => {
      toast.success(input.blocked ? "Fuqaro bloklandi" : "Blok yechildi");
      void queryClient.invalidateQueries({ queryKey: queryKeys.citizens.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Amal bajarilmadi");
    },
  });
};
