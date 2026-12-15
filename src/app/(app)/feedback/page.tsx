"use client";
import Link from "next/link";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useSession } from "@/entities/session/auth-provider";
import { api } from "@/shared/api/client";
import { Button } from "@/shared/ui/button";
import { Card, CardContent } from "@/shared/ui/card";
import { EmptyState, Spinner } from "@/shared/ui/states";
import { PageHeader } from "@/widgets/page-header/page-header";
type Reply = {
  id: string;
  body: string;
  delivery: string;
  read: boolean;
  createdAt: string;
  issue: {
    id: string;
    title: string;
    publicNo: string;
    category: { name: string };
    mahalla: { name: string } | null;
  };
};
export default function Feedback() {
  const { user } = useSession();
  const [page, setPage] = useState(1);
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["feedback", user?.id, page],
    enabled: user?.scopeKind === "district",
    queryFn: () =>
      api.get<{ items: Reply[]; hasMore: boolean; unread: number }>("/issues/citizen-replies", {
        page,
        limit: 20,
      }),
    refetchInterval: 30000,
  });
  const read = useMutation({
    mutationFn: (id: string) => api.patch("/issues/citizen-replies/" + id + "/read", {}),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["feedback"] }),
    onError: () => toast.error("Saqlanmadi"),
  });
  return (
    <div className="space-y-4">
      <PageHeader title="Fuqaro javoblari" />
      {query.isLoading ? (
        <Spinner />
      ) : query.isError ? (
        <EmptyState title="Javoblar yuklanmadi" />
      ) : !query.data?.items.length ? (
        <EmptyState
          title="Hozircha javob yo‘q"
          hint="Fuqaro ochiq izohga Telegram orqali javob berganda xabar shu yerga keladi."
        />
      ) : (
        <>
          <p className="text-sm text-muted-foreground">O‘qilmagan · {query.data.unread}</p>
          {query.data.items.map((r) => (
            <Card key={r.id} className={r.read ? "" : "border-l-4 border-l-primary"}>
              <CardContent className="space-y-3 p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <strong className="text-primary">{r.issue.publicNo}</strong>
                  {r.issue.category.name} · {r.issue.mahalla?.name} ·{" "}
                  {r.delivery === "privateReply" ? "Shaxsiy xabar" : "Guruh"}
                  <time className="ml-auto">
                    {new Date(r.createdAt).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent" })}
                  </time>
                </div>
                <h2 className="text-sm font-semibold">{r.issue.title}</h2>
                <p className="whitespace-pre-wrap break-words rounded-md bg-muted/50 p-3 text-sm">{r.body}</p>
                <div className="flex flex-wrap justify-end gap-2">
                  {!r.read && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => read.mutate(r.id)}
                      disabled={read.isPending}
                    >
                      O‘qildi
                    </Button>
                  )}
                  <Button asChild size="sm">
                    <Link href={"/issues/" + r.issue.id + "#comment-" + r.id}>Murojaatni ochish →</Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
          {(page > 1 || query.data.hasMore) && (
            <div className="flex gap-2">
              <Button disabled={page === 1} onClick={() => setPage(page - 1)}>
                Oldingi
              </Button>
              <Button disabled={!query.data.hasMore} onClick={() => setPage(page + 1)}>
                Keyingi
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
