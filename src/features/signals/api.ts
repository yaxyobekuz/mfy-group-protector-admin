import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type {
  AnalysisSummary,
  IssuePriority,
  Paginated,
  Signal,
  SignalCounts,
  SignalJobStatus,
  SignalKind,
  SignalSeverity,
  SignalStats,
  SignalStatus,
} from "@/shared/api/types";

export interface SignalFilters {
  status?: SignalStatus | "all";
  kind?: SignalKind;
  severity?: SignalSeverity;
  categoryId?: string;
  districtId?: string;
  mahallaId?: string;
  chatId?: string;
  groupId?: string;
  from?: string;
  to?: string;
  search?: string;
  page?: number;
  limit?: number;
}

const statsParams = (filters?: SignalFilters) => {
  if (!filters) return {};
  const { page: _page, limit: _limit, ...rest } = filters;
  return rest;
};

export const useSignals = (filters: SignalFilters) =>
  useQuery({
    queryKey: queryKeys.signals.list(filters),
    queryFn: () => api.get<Paginated<Signal>>("/signals", { ...filters }),
    placeholderData: (previous) => previous,
  });

export const useSignalStats = (filters?: SignalFilters) => {
  const params = statsParams(filters);
  return useQuery({
    queryKey: queryKeys.signals.stats(params),
    queryFn: () => api.get<SignalStats>("/signals/stats", { ...params }),
    placeholderData: (previous) => previous,
  });
};

export const useSignalCounts = (filters?: SignalFilters) => {
  const params = statsParams(filters);
  return useQuery({
    queryKey: queryKeys.signals.counts(params),
    queryFn: () => api.get<SignalCounts>("/signals/counts", { ...params }),
  });
};

export const useSignalStatus = () =>
  useQuery({
    queryKey: queryKeys.signals.status(),
    queryFn: () => api.get<SignalJobStatus>("/signals/status"),
    refetchInterval: (query) =>
      query.state.data?.isRunning ? 3_000 : false,
  });

export const useRunAnalysis = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => api.post<AnalysisSummary>("/signals/run"),
    onSuccess: (result) => {
      if (result.skipped) {
        toast.warning("AI tahlili o'chirilgan", {
          description: "Sozlamalarda yoqing yoki serverda AI_API_KEY ni qo'ying.",
        });
        return;
      }
      if (result.analyzed === 0) {
        toast.info("Yangi xabar yo'q", {
          description: "Navbatda tahlil qilinmagan xabar topilmadi.",
        });
      } else {
        toast.success(
          `${result.analyzed} xabar ko'rildi — ${result.signals} signal`,
          {
            description:
              result.failedGroups > 0
                ? `${result.failedGroups} guruh tekshirilmadi — keyingi aylanishda qayta ko'riladi`
                : result.filtered > 0 || result.merged > 0
                  ? `${result.filtered} keraksiz to'sildi, ${result.merged} takror qo'shildi` +
                    (result.pending > 0 ? ` · navbatda yana ${result.pending} xabar` : "")
                  : result.pending > 0
                    ? `Navbatda yana ${result.pending} xabar bor`
                    : undefined,
          },
        );
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Tahlil ishga tushmadi");
    },
  });
};

export const useAttachSignal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: string;
      categoryIds: string[];
      title?: string;
      priority?: IssuePriority;
    }) =>
      api.patch<{ signalId: string; issueId: string; publicNo: string; issues: {publicNo:string}[] }>(
        `/signals/${input.id}/attach`,
        { categoryIds: input.categoryIds, title: input.title, priority: input.priority },
      ),
    onSuccess: (result) => {
      toast.success("Murojaat yaratildi", { description: result.issues?.map(i=>i.publicNo).join(", ") ?? result.publicNo });
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.issues.all() });
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.signals.counts() });
      }
      toast.error(
        error instanceof ApiError ? error.message : "Biriktirib bo'lmadi",
      );
    },
  });
};

export const useDismissSignal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: {
      id: string;
      reason: string;
      suggestedCategoryId?: string;
    }) =>
      api.patch<{ id: string; status?: SignalStatus }>(
        `/signals/${input.id}/dismiss`,
        {
          reason: input.reason,
          ...(input.suggestedCategoryId
            ? { suggestedCategoryId: input.suggestedCategoryId }
            : {}),
        },
      ),
    onSuccess: (result, variables) => {
      toast.success(
        variables.suggestedCategoryId
          ? "Tuman operatoriga qayta yo'naltirish so'rovi yuborildi"
          : result.status === "dismiss_pending"
            ? "So'rov tuman operatoriga tasdiqlash uchun yuborildi"
            : "Signal e'tiborsiz qoldirildi",
      );
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.counts() });
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.signals.counts() });
      }
      toast.error(error instanceof ApiError ? error.message : "Amal bajarilmadi");
    },
  });
};

export const useApproveRerouteSignal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string; categoryId?: string }) =>
      api.post<{
        id: string;
        status: SignalStatus;
        categoryId: string;
        categoryName: string;
      }>(
        `/signals/${input.id}/approve-reroute`,
        input.categoryId ? { categoryId: input.categoryId } : {},
      ),
    onSuccess: (res) => {
      toast.success(`Yo'nalish o'zgartirildi: ${res.categoryName}`);
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.counts() });
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError
          ? error.message
          : "Yo'nalishni o'zgartirib bo'lmadi",
      );
    },
  });
};

export const useApproveDismissSignal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) =>
      api.post<{ id: string; status: SignalStatus }>(`/signals/${id}/dismiss/approve`),
    onSuccess: () => {
      toast.success("Tasdiqlandi — signal e'tiborsiz qoldirildi");
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Tasdiqlab bo'lmadi");
    },
  });
};

export const useReturnDismissSignal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (input: { id: string; note: string }) =>
      api.post<{ id: string; status: SignalStatus }>(
        `/signals/${input.id}/dismiss/return`,
        { note: input.note },
      ),
    onSuccess: () => {
      toast.success("Signal qayta ko'rib chiqishga qaytarildi");
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
    },
    onError: (error) => {
      toast.error(error instanceof ApiError ? error.message : "Qaytarib bo'lmadi");
    },
  });
};

export const useDeleteSignal = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => api.delete<{ id: string; deleted: boolean }>(`/signals/${id}`),
    onSuccess: () => {
      toast.success("Signal o‘chirildi");
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
      void queryClient.invalidateQueries({ queryKey: queryKeys.signals.counts() });
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 400 || error.status === 404)) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.signals.all() });
        void queryClient.invalidateQueries({ queryKey: queryKeys.signals.counts() });
      }
      toast.error(error instanceof ApiError ? error.message : "O‘chirib bo‘lmadi");
    },
  });
};
