"use client";
import Link from "next/link";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRightLeft, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import { useSession } from "@/entities/session/auth-provider";
import { Button } from "@/shared/ui/button";
import { ReasonDialog } from "@/shared/ui/reason-dialog";
import { Spinner, EmptyState } from "@/shared/ui/states";
import { formatDateTimeUz } from "@/shared/lib/date";
import { useActiveCategories } from "./api";
type Review = {
  id: string;
  title: string;
  publicNo: string;
  original: string;
  category: { name: string };
  mahalla: { name: string };
  operatorTask: "transfer" | "recheck";
  operatorToken: string;
  operatorReason: string;
  operatorRequestedAt: string;
  resolution: string | null;
  groupReplySentAt: string | null;
  target: string | null;
  requester: string | null;
};
export function useOperatorReviews() {
  const { user, can } = useSession();
  const allowed = user?.role === "operator" && user.scopeKind === "district" && can("issues.assign");
  const query = useQuery({
    queryKey: ["operator-reviews", user?.id],
    enabled: allowed,
    queryFn: () => api.get<Review[]>("/issue-reviews"),
    staleTime: 10000,
    refetchInterval: 30000,
  });
  return { allowed, query, count: allowed ? (query.data?.length ?? 0) : 0 };
}
export function Transfer({ id, categoryId }: { id: string; categoryId: string }) {
  const choices = useActiveCategories();
  const client = useQueryClient();
  const [target, setTarget] = useState("");
  const [note, setNote] = useState("");
  const options = choices.data?.filter((c) => !c.parentId && c.id !== categoryId);
  const submit = useMutation({
    mutationFn: () =>
      api.post("/issue-reviews/" + id + "/transfer", { categoryId: target, reason: note.trim() }),
    onSuccess: () => {
      toast.success("So‘rov hudud operatoriga yuborildi");
      void client.invalidateQueries({ queryKey: queryKeys.issues.all() });
    },
    onError: (e: Error) => toast.error(e.message),
  });
  return (
    <details className="rounded-xl border bg-card p-4">
      <summary className="cursor-pointer text-sm font-semibold text-primary">
        <ArrowRightLeft className="mr-2 inline size-4" />
        Boshqa yo‘nalishga o‘tkazish
      </summary>
      <div className="mt-3 space-y-3 text-sm">
        <p>Operator tasdiqlaguncha murojaat sizda qoladi. Raqam va yozishmalar saqlanadi.</p>
        <select
          aria-label="Yangi yo‘nalish"
          className="w-full rounded-lg border bg-background p-2"
          value={target}
          onChange={(e) => setTarget(e.target.value)}
        >
          <option value="">Yangi yo‘nalishni tanlang</option>
          {options?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <textarea
          rows={3}
          aria-label="O‘tkazish sababi"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1500}
          className="w-full rounded-lg border bg-background p-3"
          placeholder="Nima uchun boshqa tashkilot ko‘rib chiqishi kerak?"
        />
        <Button
          type="button"
          disabled={!target || note.trim().length < 5 || submit.isPending}
          onClick={() => submit.mutate()}
        >
          Operatorga yuborish
        </Button>
      </div>
    </details>
  );
}
export function OperatorReviews() {
  const { query } = useOperatorReviews();
  const client = useQueryClient();
  const [returning, setReturning] = useState<Review | null>(null);
  const decide = useMutation({
    mutationFn: ({ r, approve, note }: { r: Review; approve: boolean; note?: string }) =>
      api.post("/issue-reviews/" + r.id + "/decision", { approve, token: r.operatorToken, note }),
    onSuccess: () => {
      setReturning(null);
      toast.success("Qaror saqlandi");
      for (const queryKey of [queryKeys.issues.all(), queryKeys.signals.all(), queryKeys.reports.all()])
        void client.invalidateQueries({ queryKey });
    },
    onError: (e: Error) => toast.error(e.message),
    onSettled: () => client.invalidateQueries({ queryKey: ["operator-reviews"] }),
  });
  if (query.isLoading) return <Spinner />;
  if (!query.data?.length)
    return <EmptyState title={query.isError ? "So‘rovlar yuklanmadi" : "Tekshiruv uchun so‘rov yo‘q"} />;
  return (
    <div className="space-y-3">
      {query.data.map((r) => {
        const transfer = r.operatorTask === "transfer";
        return (
          <section key={r.id} className="space-y-3 rounded-xl border bg-card p-4 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Link className="font-bold text-primary underline" href={"/issues/" + r.id}>
                {r.publicNo}
              </Link>
              {r.mahalla.name} · {r.requester ?? "Fuqaro"}
              <span className="ml-auto">{formatDateTimeUz(r.operatorRequestedAt)}</span>
            </div>
            <h3 className="font-semibold">
              {transfer ? (
                <>
                  <ArrowRightLeft className="mr-2 inline size-4" />
                  {r.category.name} → {r.target}
                </>
              ) : (
                <>
                  <RotateCcw className="mr-2 inline size-4" />
                  Muammo hal bo‘lmagan · {r.category.name}
                </>
              )}
            </h3>
            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-lg bg-muted/60 p-3">
                <strong>{transfer ? "Asl murojaat" : "Avvalgi javob"}</strong>
                <p className="mt-2 whitespace-pre-wrap break-words">{transfer ? r.original : r.resolution}</p>
                {!transfer && r.groupReplySentAt && (
                  <p className="mt-2 text-xs">{formatDateTimeUz(r.groupReplySentAt)}</p>
                )}
              </div>
              <div className="rounded-lg bg-amber-500/10 p-3">
                <strong>{transfer ? "O‘tkazish sababi" : "Fuqaroning xabari"}</strong>
                <p className="mt-2 whitespace-pre-wrap break-words">{r.operatorReason}</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link href={"/issues/" + r.id}>Batafsil</Link>
              </Button>
              <Button variant="outline" size="sm" disabled={decide.isPending} onClick={() => setReturning(r)}>
                {transfer ? "Ijrochiga qaytarish" : "Yopiq qoldirish"}
              </Button>
              <Button
                size="sm"
                disabled={decide.isPending}
                onClick={() => decide.mutate({ r, approve: true })}
              >
                {transfer ? "Tasdiqlash va o‘tkazish" : "Qayta ochish"}
              </Button>
            </div>
          </section>
        );
      })}
      <ReasonDialog
        open={!!returning}
        onClose={() => setReturning(null)}
        title="Qaror sababi"
        description="Sabab murojaat tarixida saqlanadi."
        label="Izoh"
        minLength={5}
        placeholder="Sababini yozing"
        submitLabel="Saqlash"
        isSubmitting={decide.isPending}
        onSubmit={(note) => returning && decide.mutate({ r: returning, approve: false, note })}
      />
    </div>
  );
}
