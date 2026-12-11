"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Eye, EyeOff, KeyRound, ShieldCheck, UserCircle2 } from "lucide-react";
import { toast } from "sonner";
import { useSession } from "@/entities/session/auth-provider";
import { ApiError, api, tokens } from "@/shared/api/client";
import { queryKeys } from "@/shared/api/query-keys";
import type { LoginResponse, MeResponse, UserRole } from "@/shared/api/types";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { FieldError, Input, Label } from "@/shared/ui/input";
import { Spinner } from "@/shared/ui/states";
import { PageHeader } from "@/widgets/page-header/page-header";

const ROLE_LABELS: Record<UserRole, string> = {
  owner: "Tizim egasi",
  admin: "Administrator",
  operator: "Tuman operatori",
  viewer: "Kuzatuvchi (Ijrochi)",
};

export default function ProfilePage() {
  const { user } = useSession();
  const queryClient = useQueryClient();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [telegramId, setTelegramId] = useState("");

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (!user) return;
    setFirstName(user.firstName ?? "");
    setLastName(user.lastName ?? "");
    setPhone(user.phone ?? "");
    setTelegramId(user.telegramId ?? "");
  }, [user]);

  const updateProfile = useMutation({
    mutationFn: () =>
      api.patch<MeResponse>("/auth/profile", {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || null,
        telegramId: telegramId.trim() || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(queryKeys.auth.me(), updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      toast.success("Shaxsiy ma'lumotlar saqlandi");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Ma'lumotlarni saqlab bo'lmadi");
    },
  });

  const changePassword = useMutation({
    mutationFn: () =>
      api.post<LoginResponse>("/auth/change-password", {
        currentPassword,
        newPassword,
      }),
    onSuccess: (res) => {
      tokens.save(res.accessToken, res.refreshToken);
      queryClient.setQueryData(queryKeys.auth.me(), res.user);
      void queryClient.invalidateQueries({ queryKey: queryKeys.auth.me() });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Parol muvaffaqiyatli yangilandi. Boshqa qurilmalardagi sessiyalar yopildi.");
    },
    onError: (err) => {
      toast.error(err instanceof ApiError ? err.message : "Parolni o'zgartirib bo'lmadi");
    },
  });

  if (!user) return null;

  const profileValid = firstName.trim().length >= 2 && lastName.trim().length >= 2;
  const passwordsMismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;
  const passwordTooShort = newPassword.length > 0 && newPassword.length < 6;
  const passwordValid =
    currentPassword.length >= 1 &&
    newPassword.length >= 6 &&
    newPassword === confirmPassword;

  const handleProfileSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!profileValid || updateProfile.isPending) return;
    updateProfile.mutate();
  };

  const handlePasswordSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!passwordValid || changePassword.isPending) return;
    changePassword.mutate();
  };

  const regionLabel =
    user.role === "owner" || user.scopeKind === "province"
      ? "Andijon viloyati (Barcha tumanlar)"
      : user.districtName ?? "—";

  return (
    <div className="space-y-6">
      <PageHeader title="Profil va parol" />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <UserCircle2 className="size-5 text-primary" />
              Shaxsiy ma'lumotlar
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <div className="grid gap-3 rounded-lg border border-border/70 bg-muted/30 p-3.5 text-sm sm:grid-cols-2">
              <div>
                <div className="text-xs text-muted-foreground">Login</div>
                <div className="mt-0.5 font-mono font-medium">@{user.username}</div>
              </div>
              <div>
                <div className="text-xs text-muted-foreground">Rol</div>
                <div className="mt-0.5">
                  <Badge>{ROLE_LABELS[user.role] ?? user.role}</Badge>
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-muted-foreground">Hudud</div>
                <div className="mt-0.5 font-medium">{regionLabel}</div>
              </div>
              {user.assignedCategories && user.assignedCategories.length > 0 ? (
                <div className="sm:col-span-2">
                  <div className="text-xs text-muted-foreground">Biriktirilgan yo'nalish</div>
                  <div className="mt-1 flex flex-wrap gap-1.5">
                    {user.assignedCategories.map((cat) => (
                      <Badge key={cat.id}>
                        {cat.name}
                        {cat.orgName ? ` (${cat.orgName})` : ""}
                      </Badge>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>

            <form onSubmit={handleProfileSubmit} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="profile-first-name">
                    Ism <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="profile-first-name"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Ismingiz"
                    maxLength={80}
                    required
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="profile-last-name">
                    Familiya <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="profile-last-name"
                    value={lastName}
                    onChange={(e) => setLastName(e.target.value)}
                    placeholder="Familiyangiz"
                    maxLength={80}
                    required
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-phone">Telefon raqami</Label>
                <Input
                  id="profile-phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+998901234567"
                  maxLength={30}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-telegram-id">Telegram ID</Label>
                <Input
                  id="profile-telegram-id"
                  value={telegramId}
                  onChange={(e) => setTelegramId(e.target.value.replace(/[^\d]/g, ""))}
                  placeholder="Masalan: 123456789"
                  maxLength={20}
                />
                <p className="text-xs text-muted-foreground">
                  Faqat raqamlardan iborat Telegram foydalanuvchi ID raqami (ixtiyoriy)
                </p>
              </div>

              <div className="pt-1">
                <Button type="submit" disabled={!profileValid || updateProfile.isPending}>
                  {updateProfile.isPending ? <Spinner /> : null}
                  Saqlash
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="border-b border-border/70 pb-4">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <KeyRound className="size-5 text-primary" />
              Parolni o'zgartirish
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5 pt-5">
            <div className="flex items-start gap-2.5 rounded-lg border border-border/70 bg-muted/30 p-3.5 text-xs text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Parol yangilanganda boshqa qurilmalardagi barcha faol sessiyalar avtomatik yopiladi, joriy qurilmada esa tizimda qolasiz.
              </span>
            </div>

            <form onSubmit={handlePasswordSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="current-password">
                  Joriy parol <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="current-password"
                    type={showCurrent ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    autoComplete="current-password"
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrent((v) => !v)}
                    aria-label="Parolni ko'rsatish"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showCurrent ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="new-password">
                  Yangi parol <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="new-password"
                    type={showNew ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    autoComplete="new-password"
                    placeholder="Kamida 6 ta belgi"
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowNew((v) => !v)}
                    aria-label="Yangi parolni ko'rsatish"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showNew ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {passwordTooShort ? (
                  <FieldError message="Yangi parol kamida 6 belgidan iborat bo'lishi kerak" />
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirm-password">
                  Yangi parolni tasdiqlang <span className="text-destructive">*</span>
                </Label>
                <div className="relative">
                  <Input
                    id="confirm-password"
                    type={showConfirm ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    autoComplete="new-password"
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label="Tasdiqlash parolini ko'rsatish"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {passwordsMismatch ? <FieldError message="Yangi parollar mos kelmayapti" /> : null}
              </div>

              <div className="pt-1">
                <Button type="submit" disabled={!passwordValid || changePassword.isPending}>
                  {changePassword.isPending ? <Spinner /> : null}
                  Parolni yangilash
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
