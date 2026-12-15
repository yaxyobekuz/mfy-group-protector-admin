"use client";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/shared/api/client";
import { useSession } from "@/entities/session/auth-provider";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { EmptyState, Spinner } from "@/shared/ui/states";
import { Input } from "@/shared/ui/input";
import { ReasonDialog } from "@/shared/ui/reason-dialog";

type Item = {
  id: string;
  title: string;
  categoryId: string;
  text: string;
  chatIds: string[];
  createdAt: string;
  status: string;
  sent: number;
  failed: number;
  reviewState: string;
  reviewNote: string | null;
  author: { firstName: string; lastName: string };
  district: { name: string };
};
type Queue = {
  items: Item[];
  categories: { id: string; name: string; orgName: string | null }[];
  groups: { chatId: string; title: string; mahalla: { name: string } }[];
};
export function useReminders(enabled: boolean) {
  const { user } = useSession();
  return useQuery({
    queryKey: ["reminders", user?.id],
    queryFn: () => api.get<Queue>("/reminders"),
    enabled: enabled && !!user,
    refetchInterval: 30000,
    staleTime: 10000,
  });
}
const failure = (error: Error) => toast.error(error.message || "Xatolik. Qayta urinib ko‘ring.");
function Stamp({ item }: { item: Item }) {
  return (
    <div className="flex flex-wrap justify-between gap-2 text-xs text-muted-foreground">
      <span>
        {item.district?.name} · {item.author.firstName} {item.author.lastName}
      </span>
      <time>{new Date(item.createdAt).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent" })}</time>
    </div>
  );
}
function Audience({ item, data }: { item: Item; data: Queue }) {
  return (
    <details className="text-sm">
      <summary className="cursor-pointer font-medium text-primary">
        {item.chatIds.length} ta guruh · Ro‘yxatni ko‘rish
      </summary>
      <ul className="mt-2 max-h-48 overflow-auto rounded-md border p-3">
        {item.chatIds.map((id) => (
          <li key={id}>{data.groups.find((g) => g.chatId === id)?.title ?? "Guruh endi mavjud emas"}</li>
        ))}
      </ul>
    </details>
  );
}

export function RequestReminder() {
  const q = useReminders(true);
  const [category, setCategory] = useState("");
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const data = q.data;
  const org = data?.categories.find((c) => c.id === category) ?? data?.categories[0];
  const submit = useMutation({
    mutationFn: () => api.post("/reminders", { categoryId: org?.id, message: message.trim(), chatIds: ids }),
    onError: failure,
    onSuccess: () => {
      toast.success("Operatorga tasdiqlash uchun yuborildi");
      setMessage("");
      setIds([]);
      setSearch("");
      void q.refetch();
    },
  });
  if (q.isLoading) return <Spinner />;
  if (!data || !org)
    return <EmptyState title={q.isError ? "Ma’lumot yuklanmadi" : "Faol yo‘nalish topilmadi"} />;
  const filtered = data.groups.filter((g) =>
    (g.title + " " + g.mahalla.name).toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <div className="grid gap-5 xl:grid-cols-5">
      <Card className="xl:col-span-3">
        <CardContent className="space-y-4 p-5">
          <h2 className="font-semibold">Yangi eslatma</h2>
          <p className="rounded-lg bg-primary/10 p-3 text-sm">
            Eslatma faqat tuman yoki shahar operatori tasdiqlaganidan keyin guruhlarga yuboriladi.
          </p>
          {data.categories.length > 1 && (
            <select
              className="w-full rounded-lg border bg-card p-2"
              aria-label="Yo‘nalish"
              value={org.id}
              onChange={(e) => setCategory(e.target.value)}
            >
              {data.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <div className="rounded-xl border bg-muted/30 p-3">
            <strong>📢 {org.orgName || org.name}</strong>
            <textarea
              className="mt-2 w-full resize-y rounded-md border bg-card p-3 text-sm"
              rows={6}
              value={message}
              maxLength={3500}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Eslatma matni, sana, vaqt va hududni yozing…"
              aria-label="Eslatma matni"
            />
            <p className="text-right text-xs text-muted-foreground">
              {message.length} / 3500 · Kamida 10 belgi
            </p>
          </div>
          <div className="flex justify-between text-sm">
            <strong>MFY guruhlari · {ids.length} ta tanlandi</strong>
            <button type="button" className="text-primary" onClick={() => setIds([])}>
              Tozalash
            </button>
          </div>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Mahalla yoki guruhni qidiring"
          />
          <div className="max-h-64 divide-y overflow-auto rounded-lg border">
            {filtered.length === 0 && <p className="p-3 text-sm">Guruh topilmadi</p>}
            {filtered.map((g) => (
              <label
                key={g.chatId}
                className="flex cursor-pointer items-center gap-3 px-3 py-2 text-sm has-[:checked]:bg-primary/10"
              >
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-primary"
                  checked={ids.includes(g.chatId)}
                  onChange={(e) =>
                    setIds(e.target.checked ? [...ids, g.chatId] : ids.filter((id) => id !== g.chatId))
                  }
                />
                <span>
                  {g.title}
                  <small className="block text-muted-foreground">{g.mahalla.name}</small>
                </span>
              </label>
            ))}
          </div>
          <Button
            disabled={!ids.length || message.trim().length < 10 || submit.isPending}
            onClick={() => submit.mutate()}
          >
            Tasdiqlashga yuborish ({ids.length})
          </Button>
        </CardContent>
      </Card>
      <section className="space-y-3 xl:col-span-2">
        <h2 className="font-semibold">Mening eslatmalarim</h2>
        {!data.items.length && <EmptyState title="Hali eslatma yo‘q" />}
        {data.items.map((i) => (
          <Card key={i.id}>
            <CardContent className="space-y-3 p-4">
              <Stamp item={i} />
              <strong className="text-sm">
                {i.reviewState === "pending"
                  ? "Operator ko‘rib chiqmoqda"
                  : i.reviewState === "returned"
                    ? "Tuzatishga qaytarildi"
                    : i.status === "done"
                      ? "Yuborildi · " + i.sent + " ta, xato · " + i.failed
                      : i.status === "failed"
                        ? "Yuborilmadi"
                        : i.status === "cancelled"
                          ? "Bekor qilindi"
                          : "Tasdiqlandi · yuborish navbatida"}
              </strong>
              <p className="whitespace-pre-wrap break-words text-sm">{i.text}</p>
              <Audience item={i} data={data} />
              {i.reviewNote && (
                <div className="rounded-lg bg-amber-500/10 p-3 text-sm">
                  Operator izohi · {i.reviewNote}
                  <Button
                    className="mt-2 block"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setMessage(i.text.split("\n").slice(2).join("\n"));
                      setCategory(i.categoryId);
                      setIds(i.chatIds.filter((id) => data.groups.some((g) => g.chatId === id)));
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                  >
                    Tuzatish
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  );
}

export function ReminderReviews() {
  const q = useReminders(true);
  const qc = useQueryClient();
  const [target, setTarget] = useState<Item | null>(null);
  const review = useMutation({
    mutationFn: ({ id, approve, note }: { id: string; approve: boolean; note?: string }) =>
      api.post("/reminders/" + id + "/review", { approve, note }),
    onSuccess: (_, v) => {
      toast.success(v.approve ? "Tasdiqlandi. Yuborish navbatiga qo‘shildi" : "Tuzatishga qaytarildi");
      setTarget(null);
    },
    onError: failure,
    onSettled: () => qc.invalidateQueries({ queryKey: ["reminders"] }),
  });
  const data = q.data;
  if (q.isLoading) return <Spinner />;
  if (!data?.items.length)
    return <EmptyState title={q.isError ? "Eslatmalar yuklanmadi" : "Tasdiqlash uchun eslatma yo‘q"} />;
  return (
    <div className="space-y-4">
      {data.items.map((i) => (
        <Card key={i.id}>
          <CardContent className="space-y-4 p-5">
            <Stamp item={i} />
            <p className="whitespace-pre-wrap break-words rounded-lg border-l-4 border-primary bg-muted/40 p-4 text-sm leading-relaxed">
              {i.text}
            </p>
            <Audience item={i} data={data} />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" disabled={review.isPending} onClick={() => setTarget(i)}>
                Tuzatishga qaytarish
              </Button>
              <Button
                disabled={review.isPending}
                onClick={() => {
                  if (window.confirm(i.chatIds.length + " ta guruhga shu matn yuborilsinmi?"))
                    review.mutate({ id: i.id, approve: true });
                }}
              >
                Tasdiqlash va yuborish
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}
      <ReasonDialog
        open={!!target}
        onClose={() => setTarget(null)}
        title="Eslatmani qaytarish"
        description="Izoh yuboruvchiga ko‘rinadi."
        label="Sabab"
        placeholder="Qaysi joyini tuzatish kerak?"
        minLength={5}
        submitLabel="Qaytarish"
        isSubmitting={review.isPending}
        onSubmit={(note) => target && review.mutate({ id: target.id, approve: false, note })}
      />
    </div>
  );
}
