"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CalendarClock,
  CheckSquare,
  FileText,
  Film,
  Image as ImageIcon,
  Link2,
  Paperclip,
  Pin,
  Plus,
  Repeat,
  Search,
  Send,
  Sparkles,
  Square,
  TestTube2,
  Trash2,
  Users,
  VolumeX,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { useSession } from "@/entities/session/auth-provider";
import {
  useAudienceSize,
  useCreateSchedule,
  useSendBroadcast,
  useTestBroadcast,
  useUploadBroadcastMedia,
  type BroadcastInput,
  type ScheduleInput,
  type UploadedBroadcastMedia,
} from "@/features/broadcasts/api";
import {
  REMINDER_TEMPLATES,
  matchTemplateForCategory,
  renderReminderTemplate,
  type ReminderTemplateKey,
  type TemplateFieldValues,
} from "@/features/broadcasts/templates";
import { useActiveCategories } from "@/features/issues/api";
import { useDistricts, useMahallas } from "@/features/territory/api";
import type {
  BroadcastAudience,
  BroadcastButton,
  BroadcastMode,
  BroadcastRepeat,
} from "@/shared/api/types";
import {
  AUDIENCE_HINTS,
  AUDIENCE_LABELS,
  WEEKDAYS,
} from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/ui/card";
import { Input, Label, Textarea } from "@/shared/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/ui/select";
import { Spinner } from "@/shared/ui/states";
import { Switch } from "@/shared/ui/switch";

const ALL = "__all__";
const NONE_CATEGORY = "__none__";
const MESSAGE_MAX = 4000;
const MAX_MEDIA_BYTES = 50 * 1024 * 1024;
const PANEL_MODE: BroadcastMode = "text";

const FULL_AUDIENCES: BroadcastAudience[] = [
  "groups",
  "citizens",
  "citizens_active",
  "channels",
  "all",
];

type RepeatChoice = "once" | BroadcastRepeat;
const REPEAT_CHOICES: RepeatChoice[] = ["once", "hourly", "daily", "weekly"];
const REPEAT_CHOICE_LABELS: Record<RepeatChoice, string> = {
  once: "Bir marta",
  hourly: "Har soat",
  daily: "Har kuni",
  weekly: "Har hafta",
};

const hasChats = (audience: BroadcastAudience): boolean =>
  audience !== "citizens" && audience !== "citizens_active";

const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

export const BroadcastComposer = () => {
  const { user, can } = useSession();
  const isFullAdmin = user?.role === "owner" || can("broadcast.send");
  const isDistrictOperator = !isFullAdmin && can("broadcast.district_remind");

  const [audience, setAudience] = useState<BroadcastAudience>("groups");
  const [districtId, setDistrictId] = useState<string | null>(() =>
    !isFullAdmin && user?.districtId ? user.districtId : null,
  );
  const [mahallaId, setMahallaId] = useState<string | null>(null);
  const [activeDays, setActiveDays] = useState(30);

  // Specific MFY group picker
  const [pickSpecificGroups, setPickSpecificGroups] = useState(false);
  const [selectedChatIds, setSelectedChatIds] = useState<string[]>([]);
  const [groupSearch, setGroupSearch] = useState("");

  // Direction + templates
  const [categoryId, setCategoryId] = useState<string>("");
  const [templateKey, setTemplateKey] = useState<ReminderTemplateKey>("none");
  const [templateFields, setTemplateFields] = useState<TemplateFieldValues>({});

  // Content + media
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [media, setMedia] = useState<UploadedBroadcastMedia | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [buttons, setButtons] = useState<BroadcastButton[]>([]);
  const [silent, setSilent] = useState(false);
  const [pinMessage, setPinMessage] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");

  const [repeat, setRepeat] = useState<RepeatChoice>("once");
  const [times, setTimes] = useState<string[]>(["09:00"]);
  const [weekdays, setWeekdays] = useState<number[]>([1]);
  const [minute, setMinute] = useState(0);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");

  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (isDistrictOperator && user?.districtId) {
      setDistrictId(user.districtId);
      setAudience("groups");
      setPinMessage(true);
      setRepeat("once");
    }
  }, [isDistrictOperator, user?.districtId]);

  const districts = useDistricts();
  const mahallas = useMahallas({ districtId: districtId ?? undefined });
  const categories = useActiveCategories();

  const send = useSendBroadcast();
  const test = useTestBroadcast();
  const createSchedule = useCreateSchedule();
  const uploadMedia = useUploadBroadcastMedia();

  const effectiveDistrictId = isDistrictOperator
    ? (user?.districtId ?? undefined)
    : (districtId ?? undefined);

  const showGroupPicker =
    (isDistrictOperator || audience === "groups") && pickSpecificGroups;

  const effectiveAudience: BroadcastAudience = showGroupPicker
    ? "chats"
    : isDistrictOperator
      ? "groups"
      : audience;

  // Catalog of groups for picker (always fetched with audience="groups")
  const catalogTarget = useMemo(
    () =>
      isDistrictOperator || audience === "groups"
        ? {
            audience: "groups" as BroadcastAudience,
            districtId: effectiveDistrictId,
          }
        : null,
    [isDistrictOperator, audience, effectiveDistrictId],
  );
  const catalog = useAudienceSize(catalogTarget);

  const target = useMemo(
    () => ({
      audience: effectiveAudience,
      districtId: effectiveDistrictId,
      mahallaId: showGroupPicker ? undefined : (mahallaId ?? undefined),
      activeDays: effectiveAudience === "citizens_active" ? activeDays : undefined,
      chatIds: showGroupPicker ? selectedChatIds : undefined,
    }),
    [
      effectiveAudience,
      effectiveDistrictId,
      showGroupPicker,
      mahallaId,
      activeDays,
      selectedChatIds,
    ],
  );

  const size = useAudienceSize(
    showGroupPicker && selectedChatIds.length === 0 ? null : target,
  );

  const selectedCategory = useMemo(
    () => (categories.data ?? []).find((c) => c.id === categoryId) ?? null,
    [categories.data, categoryId],
  );

  const activeTemplateDef = useMemo(
    () => REMINDER_TEMPLATES.find((t) => t.key === templateKey) ?? null,
    [templateKey],
  );

  const filteredGroupList = useMemo(() => {
    const list = catalog.data?.groupList ?? [];
    const q = groupSearch.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (g) =>
        (g.mahallaName ?? "").toLowerCase().includes(q) ||
        g.title.toLowerCase().includes(q),
    );
  }, [catalog.data?.groupList, groupSearch]);

  const applyTemplate = (
    nextKey: ReminderTemplateKey,
    nextFields: TemplateFieldValues,
    catName?: string | null,
  ) => {
    setTemplateKey(nextKey);
    setTemplateFields(nextFields);
    if (nextKey !== "none") {
      setMessage(renderReminderTemplate(nextKey, nextFields, catName));
    }
  };

  const handleCategoryChange = (value: string) => {
    const nextId = value === NONE_CATEGORY ? "" : value;
    setCategoryId(nextId);
    const cat = (categories.data ?? []).find((c) => c.id === nextId);
    if (cat) {
      const matched = matchTemplateForCategory(cat.name, cat.icon);
      if (templateKey !== "none" || message.trim().length === 0) {
        applyTemplate(matched, templateFields, cat.name);
      }
    }
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (file.size > MAX_MEDIA_BYTES) {
      toast.error("Fayl hajmi 50 MB dan oshmasligi kerak");
      return;
    }
    const form = new FormData();
    form.append("file", file);
    uploadMedia.mutate(form, {
      onSuccess: (res) => {
        setMedia(res);
      },
    });
  };

  const toggleChatId = (chatId: string) => {
    setSelectedChatIds((prev) =>
      prev.includes(chatId)
        ? prev.filter((id) => id !== chatId)
        : [...prev, chatId],
    );
    setConfirming(false);
  };

  const trimmed = message.trim();
  const hasContent = trimmed.length >= 3 || Boolean(media);
  const categoryMissing = isDistrictOperator && !categoryId;
  const groupsCount = showGroupPicker
    ? selectedChatIds.length
    : (size.data?.groups ?? 0);
  const effectiveTotal = showGroupPicker
    ? selectedChatIds.length
    : (size.data?.total ?? 0);
  const effectivePinCount = showGroupPicker
    ? (catalog.data?.groupList ?? []).filter(
        (g) => selectedChatIds.includes(g.chatId) && g.canPinMessages,
      ).length
    : (size.data?.canPinCount ?? 0);

  const canSend =
    hasContent &&
    trimmed.length <= MESSAGE_MAX &&
    !categoryMissing &&
    effectiveTotal > 0;

  const cleanButtons = buttons.filter(
    (button) => button.text.trim() && button.url.trim(),
  );

  const input: BroadcastInput = {
    ...target,
    mode: PANEL_MODE,
    title: title.trim() || selectedCategory?.name || undefined,
    message: trimmed,
    categoryId: categoryId || undefined,
    templateKey: templateKey !== "none" ? templateKey : undefined,
    mediaType: isFullAdmin && media ? media.mediaType : undefined,
    mediaPath: isFullAdmin && media ? media.mediaPath : undefined,
    mediaName: isFullAdmin && media ? media.mediaName : undefined,
    buttons: isFullAdmin ? cleanButtons : [],
    silent,
    pinMessage: hasChats(effectiveAudience) ? pinMessage : false,
    disablePreview: !showPreview,
    scheduledAt:
      repeat === "once" && scheduledAt
        ? new Date(scheduledAt).toISOString()
        : undefined,
  };

  const scheduleInput: ScheduleInput | null =
    !isFullAdmin || repeat === "once"
      ? null
      : {
          ...(({ scheduledAt: _once, ...rest }) => rest)(input),
          repeat,
          times: repeat === "hourly" ? [] : times.filter(Boolean),
          weekdays: repeat === "weekly" ? weekdays : [],
          minute: repeat === "hourly" ? minute : 0,
          startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
          endsAt: endsAt ? new Date(endsAt).toISOString() : undefined,
        };

  const problem = useMemo(() => {
    if (categoryMissing) return "Yo'nalishni tanlang";
    if (!hasContent) return "Xabar matnini yozing yoki fayl biriktiring";
    if (trimmed.length > MESSAGE_MAX) return "Xabar matni juda uzun";
    if (showGroupPicker && selectedChatIds.length === 0) {
      return "Kamida bitta MFY guruhini tanlang";
    }
    if (repeat === "once") return null;
    if (repeat !== "hourly" && times.filter(Boolean).length === 0) {
      return "Kamida bitta vaqt kiriting";
    }
    if (repeat === "weekly" && weekdays.length === 0) {
      return "Kamida bitta hafta kunini tanlang";
    }
    if (startsAt && endsAt && new Date(startsAt) >= new Date(endsAt)) {
      return "Tugash sanasi boshlanish sanasidan keyin bo'lishi kerak";
    }
    return null;
  }, [
    categoryMissing,
    hasContent,
    trimmed.length,
    showGroupPicker,
    selectedChatIds.length,
    repeat,
    times,
    weekdays,
    startsAt,
    endsAt,
  ]);

  const busy = send.isPending || createSchedule.isPending || uploadMedia.isPending;

  const resetAfterSend = () => {
    setConfirming(false);
    setTitle("");
    setMessage("");
    setMedia(null);
    setButtons([]);
    setTemplateKey("none");
    setTemplateFields({});
    setScheduledAt("");
    if (showGroupPicker) setSelectedChatIds([]);
  };

  const submit = () => {
    if (scheduleInput) {
      createSchedule.mutate(scheduleInput, { onSuccess: resetAfterSend });
      return;
    }
    send.mutate(input, { onSuccess: resetAfterSend });
  };

  const toggleWeekday = (day: number) =>
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day],
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          {isDistrictOperator ? "MFY guruhlariga eslatma yuborish" : "Yangi eslatma / tarqatma"}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* ══ 1. AUDITORIYA / GURUHLAR ═══════════════════════════════ */}
        {isFullAdmin ? (
          <div className="space-y-2">
            <Label>Kimga yuborilsin</Label>
            <div className="grid gap-2 sm:grid-cols-2">
              {FULL_AUDIENCES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setAudience(value);
                    setPickSpecificGroups(false);
                    setSelectedChatIds([]);
                    setConfirming(false);
                    if (value === "groups" || value === "channels" || value === "all") {
                      setPinMessage(true);
                    }
                  }}
                  className={cn(
                    "rounded-xl border p-3 text-left transition",
                    audience === value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:bg-secondary/60",
                  )}
                >
                  <span className="block text-sm font-medium">
                    {AUDIENCE_LABELS[value]}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    {AUDIENCE_HINTS[value]}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : null}

        {isFullAdmin && audience === "citizens_active" ? (
          <div className="space-y-1.5">
            <Label htmlFor="active-days">Oxirgi necha kun ichida faol</Label>
            <Input
              id="active-days"
              type="number"
              min={1}
              max={365}
              value={activeDays}
              onChange={(event) => setActiveDays(Number(event.target.value) || 30)}
              className="w-32"
            />
          </div>
        ) : null}

        {/* Hudud filtri (Admin) */}
        {isFullAdmin ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Tuman</Label>
              <Select
                value={districtId ?? ALL}
                onValueChange={(value) => {
                  setDistrictId(value === ALL ? null : value);
                  setMahallaId(null);
                  setSelectedChatIds([]);
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Butun viloyat" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={ALL}>Butun viloyat</SelectItem>
                  {districts.data?.map((district) => (
                    <SelectItem key={district.id} value={district.id}>
                      {district.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!pickSpecificGroups ? (
              <div className="space-y-1.5">
                <Label>MFY</Label>
                <Select
                  value={mahallaId ?? ALL}
                  onValueChange={(value) => setMahallaId(value === ALL ? null : value)}
                  disabled={!districtId}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Barcha MFYlar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL}>Barcha MFYlar</SelectItem>
                    {mahallas.data?.map((mahalla) => (
                      <SelectItem key={mahalla.id} value={mahalla.id}>
                        {mahalla.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Butun tuman vs Aniq MFY guruhlari toggle */}
        {isDistrictOperator || audience === "groups" ? (
          <div className="space-y-2.5 rounded-xl border border-border bg-secondary/20 p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Guruh qamrovi
              </Label>
              <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setPickSpecificGroups(false);
                    setConfirming(false);
                  }}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition",
                    !pickSpecificGroups
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {isDistrictOperator
                    ? "Butun tuman guruhlari"
                    : "Barcha tanlangan guruhlar"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPickSpecificGroups(true);
                    setConfirming(false);
                  }}
                  className={cn(
                    "rounded-md px-3 py-1.5 text-xs font-medium transition",
                    pickSpecificGroups
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  Aniq MFY guruhlarini tanlash
                </button>
              </div>
            </div>

            {pickSpecificGroups ? (
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-2.5 size-3.5 text-muted-foreground" />
                    <Input
                      value={groupSearch}
                      onChange={(e) => setGroupSearch(e.target.value)}
                      placeholder="MFY yoki guruh nomi bo'yicha qidirish..."
                      className="h-8 pl-8 text-xs"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-8 text-xs"
                    onClick={() =>
                      setSelectedChatIds(
                        filteredGroupList.map((g) => g.chatId),
                      )
                    }
                  >
                    Barchasini tanlash
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-8 text-xs"
                    onClick={() => setSelectedChatIds([])}
                  >
                    Tozalash
                  </Button>
                </div>

                {catalog.isLoading ? (
                  <div className="flex items-center gap-2 py-4 text-xs text-muted-foreground">
                    <Spinner className="size-3.5" />
                    Guruhlar ro&apos;yxati yuklanmoqda...
                  </div>
                ) : filteredGroupList.length === 0 ? (
                  <p className="py-3 text-xs text-muted-foreground">
                    Mos MFY guruhi topilmadi.
                  </p>
                ) : (
                  <div className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-border bg-background p-2">
                    {filteredGroupList.map((g) => {
                      const checked = selectedChatIds.includes(g.chatId);
                      return (
                        <button
                          key={g.chatId}
                          type="button"
                          onClick={() => toggleChatId(g.chatId)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition",
                            checked
                              ? "bg-primary/10 text-foreground"
                              : "hover:bg-secondary/70",
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            {checked ? (
                              <CheckSquare className="size-4 shrink-0 text-primary" />
                            ) : (
                              <Square className="size-4 shrink-0 text-muted-foreground" />
                            )}
                            <div className="min-w-0">
                              <p className="truncate font-medium">
                                {g.mahallaName ?? g.title}
                              </p>
                              {g.mahallaName && g.title !== g.mahallaName ? (
                                <p className="truncate text-[11px] text-muted-foreground">
                                  {g.title}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          {g.canPinMessages ? (
                            <Badge className="shrink-0 gap-1 border border-sky-200 bg-sky-50 text-[10px] font-medium text-sky-700 dark:border-sky-800 dark:bg-sky-950/50 dark:text-sky-300">
                              <Pin className="size-2.5" />
                              Pin
                            </Badge>
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Live auditoriya ko'rsatkichi */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-secondary/40 px-3.5 py-2.5 text-xs">
          <div className="flex items-center gap-2">
            <Users className="size-4 text-primary" />
            {size.isLoading || (showGroupPicker && catalog.isLoading) ? (
              <span className="text-muted-foreground">Auditoriya hisoblanmoqda...</span>
            ) : hasChats(effectiveAudience) ? (
              <span>
                Jami <b>{effectiveTotal}</b> ta manzil
                {groupsCount > 0 ? (
                  <>
                    {" "}
                    (Guruhlar: <b>{groupsCount}</b> · Pin huquqi:{" "}
                    <b>{effectivePinCount} ta</b>)
                  </>
                ) : null}
                {!showGroupPicker && (size.data?.citizens ?? 0) > 0 ? (
                  <> · Fuqarolar: <b>{size.data?.citizens}</b></>
                ) : null}
                {!showGroupPicker && (size.data?.channels ?? 0) > 0 ? (
                  <> · Kanallar: <b>{size.data?.channels}</b></>
                ) : null}
              </span>
            ) : (
              <span>
                Jami <b>{effectiveTotal}</b> ta fuqaro
              </span>
            )}
          </div>
        </div>

        {/* ══ 2. YO'NALISH VA SHABLONLAR ═════════════════════════════ */}
        <div className="space-y-3 rounded-xl border border-border p-3.5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label>
                Yo&apos;nalish{" "}
                {isDistrictOperator ? (
                  <span className="text-destructive">*</span>
                ) : (
                  <span className="text-xs font-normal text-muted-foreground">
                    (ixtiyoriy)
                  </span>
                )}
              </Label>
              <Select
                value={categoryId || NONE_CATEGORY}
                onValueChange={handleCategoryChange}
              >
                <SelectTrigger>
                  <SelectValue
                    placeholder={
                      isDistrictOperator
                        ? "Yo'nalishni tanlang..."
                        : "— Yo'nalishsiz (erkin xabar) —"
                    }
                  />
                </SelectTrigger>
                <SelectContent>
                  {!isDistrictOperator ? (
                    <SelectItem value={NONE_CATEGORY}>
                      — Yo&apos;nalishsiz (erkin xabar) —
                    </SelectItem>
                  ) : null}
                  {(categories.data ?? []).map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {categoryMissing ? (
                <p className="text-[11px] text-destructive">
                  Tuman operatori uchun yo&apos;nalish tanlash majburiy.
                </p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="broadcast-title">
                Sarlavha{" "}
                <span className="text-xs font-normal text-muted-foreground">
                  (tarixda ko&apos;rinadi)
                </span>
              </Label>
              <Input
                id="broadcast-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Masalan: Elektr tarmog'ida rejali ta'mirlash"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-1.5 text-xs">
              <Sparkles className="size-3.5 text-primary" />
              Eslatma shablonlari
            </Label>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setTemplateKey("none")}
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                  templateKey === "none"
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border text-muted-foreground hover:bg-secondary",
                )}
              >
                Erkin matn
              </button>
              {REMINDER_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.key}
                  type="button"
                  onClick={() =>
                    applyTemplate(tpl.key, templateFields, selectedCategory?.name)
                  }
                  className={cn(
                    "rounded-lg border px-2.5 py-1 text-xs font-medium transition",
                    templateKey === tpl.key
                      ? "border-primary bg-primary/10 text-primary"
                      : "border-border text-muted-foreground hover:bg-secondary",
                  )}
                >
                  {tpl.iconEmoji} {tpl.shortLabel}
                </button>
              ))}
            </div>

            {activeTemplateDef ? (
              <div className="grid gap-2.5 rounded-lg border border-border/70 bg-secondary/20 p-3 sm:grid-cols-2">
                {activeTemplateDef.fields.map((field) => (
                  <div
                    key={field.key}
                    className={cn(
                      "space-y-1",
                      (field.key === "area" ||
                        field.key === "reason" ||
                        field.key === "note") &&
                        "sm:col-span-2",
                    )}
                  >
                    <label className="text-[11px] font-medium text-muted-foreground">
                      {field.label}
                    </label>
                    <Input
                      value={templateFields[field.key] ?? ""}
                      placeholder={field.placeholder}
                      className="h-8 text-xs"
                      onChange={(e) => {
                        const nextFields = {
                          ...templateFields,
                          [field.key]: e.target.value,
                        };
                        applyTemplate(
                          activeTemplateDef.key,
                          nextFields,
                          selectedCategory?.name,
                        );
                      }}
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        </div>

        {/* ══ 3. MEDIA BIRIKTIRISH (FAQAT ADMIN) ═════════════════════ */}
        {isFullAdmin ? (
          <div className="space-y-2 rounded-xl border border-border p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <Label className="flex items-center gap-1.5">
                  <Paperclip className="size-3.5 text-muted-foreground" />
                  Media / fayl biriktirish
                </Label>
                <p className="text-xs text-muted-foreground">
                  Rasm (JPG, PNG, WEBP), video (MP4, MOV, WEBM) yoki hujjat (PDF, Word, Excel, ZIP · max 50 MB)
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.txt"
                onChange={handleFileChange}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={uploadMedia.isPending}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadMedia.isPending ? (
                  <Spinner className="size-3.5" />
                ) : (
                  <Paperclip className="size-3.5" />
                )}
                {media ? "Almashtirish" : "Fayl tanlash"}
              </Button>
            </div>

            {media ? (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-2 text-xs">
                <div className="flex min-w-0 items-center gap-2">
                  {media.mediaType === "photo" ? (
                    <ImageIcon className="size-4 shrink-0 text-primary" />
                  ) : media.mediaType === "video" ? (
                    <Film className="size-4 shrink-0 text-primary" />
                  ) : (
                    <FileText className="size-4 shrink-0 text-primary" />
                  )}
                  <span className="truncate font-medium">{media.mediaName}</span>
                  <span className="shrink-0 text-muted-foreground">
                    ({formatBytes(media.size)})
                  </span>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 px-2 text-xs text-destructive hover:text-destructive"
                  onClick={() => setMedia(null)}
                >
                  <X className="size-3.5" />
                  Olib tashlash
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* ══ 4. XABAR MATNI + TELEGRAM PREVIEW ══════════════════════ */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label htmlFor="broadcast-text">Xabar matni</Label>
            <span
              className={cn(
                "tabular text-xs",
                trimmed.length > MESSAGE_MAX
                  ? "text-destructive"
                  : "text-muted-foreground",
              )}
            >
              {trimmed.length} / {MESSAGE_MAX}
            </span>
          </div>
          <Textarea
            id="broadcast-text"
            rows={7}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            placeholder="Guruh va fuqarolarga yetkaziladigan xabar matni..."
          />
        </div>

        {/* Telegram ko'rinishi preview */}
        {trimmed || media ? (
          <div className="space-y-1.5">
            <Label className="text-xs text-muted-foreground">
              Telegram xabar ko&apos;rinishi
            </Label>
            <div className="rounded-xl border border-border bg-secondary/40 p-3.5">
              <div className="max-w-lg rounded-xl border border-border/80 bg-card p-3 shadow-xs">
                <div className="mb-1.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-primary">
                  <span>E-Murojaat Bot</span>
                  {hasChats(effectiveAudience) && pinMessage ? (
                    <span className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400">
                      <Pin className="size-3" />
                      Qadaladi
                    </span>
                  ) : null}
                </div>
                {media ? (
                  <div className="mb-2 flex items-center gap-2 rounded-lg bg-secondary/70 px-2.5 py-2 text-xs">
                    {media.mediaType === "photo" ? (
                      <ImageIcon className="size-4 text-primary" />
                    ) : media.mediaType === "video" ? (
                      <Film className="size-4 text-primary" />
                    ) : (
                      <FileText className="size-4 text-primary" />
                    )}
                    <span className="truncate font-medium">{media.mediaName}</span>
                  </div>
                ) : null}
                {trimmed ? (
                  <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                    {trimmed}
                  </p>
                ) : null}
                {isFullAdmin && cleanButtons.length > 0 ? (
                  <div className="mt-2.5 space-y-1 border-t border-border/70 pt-2">
                    {cleanButtons.map((b, idx) => (
                      <div
                        key={idx}
                        className="rounded-md bg-secondary/80 px-2.5 py-1 text-center text-xs font-medium text-primary"
                      >
                        {b.text} ↗
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
        ) : null}

        {/* ══ 5. TUGMALAR (ADMIN) ════════════════════════════════════ */}
        {isFullAdmin ? (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label>Havolali tugmalar (ixtiyoriy, max 3 ta)</Label>
              {buttons.length < 3 ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setButtons((prev) => [...prev, { text: "", url: "" }])
                  }
                >
                  <Plus className="size-3.5" />
                  Tugma qo&apos;shish
                </Button>
              ) : null}
            </div>
            {buttons.length > 0 ? (
              <div className="space-y-2">
                {buttons.map((button, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <Input
                      placeholder="Tugma nomi"
                      value={button.text}
                      onChange={(e) =>
                        setButtons((prev) =>
                          prev.map((item, i) =>
                            i === index ? { ...item, text: e.target.value } : item,
                          ),
                        )
                      }
                    />
                    <Input
                      placeholder="https://..."
                      value={button.url}
                      onChange={(e) =>
                        setButtons((prev) =>
                          prev.map((item, i) =>
                            i === index ? { ...item, url: e.target.value } : item,
                          ),
                        )
                      }
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      onClick={() =>
                        setButtons((prev) => prev.filter((_, i) => i !== index))
                      }
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}

        {/* ══ 6. SOZLAMALAR (PIN DEFAULT TRUE FOR GROUPS) ════════════ */}
        <div className="space-y-3 rounded-xl border border-border p-3.5">
          {hasChats(effectiveAudience) ? (
            <Option
              icon={Pin}
              label="Xabarni guruhda qadash (Pin)"
              hint="Pin huquqi bor guruhlarda xabar chat tepasiga mahkamlanadi"
              checked={pinMessage}
              onChange={setPinMessage}
            />
          ) : null}

          <Option
            icon={VolumeX}
            label="Ovozsiz yuborish"
            hint="Bildirishnoma ovozisiz boradi — tungi xabar uchun"
            checked={silent}
            onChange={setSilent}
          />

          {isFullAdmin ? (
            <Option
              icon={Link2}
              label="Havola ko'rinishi"
              hint="Matndagi havolaning surati va tavsifi chiqadi"
              checked={showPreview}
              onChange={setShowPreview}
            />
          ) : null}
        </div>

        {/* ══ 7. VAQT / REJALASHTIRISH ═══════════════════════════════ */}
        <div className="space-y-3 rounded-xl border border-border p-3.5">
          <Label className="flex items-center gap-1.5">
            {isFullAdmin ? (
              <Repeat className="size-3.5 text-muted-foreground" />
            ) : (
              <CalendarClock className="size-3.5 text-muted-foreground" />
            )}
            {isFullAdmin ? "Qachon yuborilsin" : "Yuborish vaqti (ixtiyoriy)"}
          </Label>

          {isFullAdmin ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {REPEAT_CHOICES.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setRepeat(value);
                    setConfirming(false);
                  }}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-sm font-medium transition",
                    repeat === value
                      ? "border-primary bg-primary/10"
                      : "border-border hover:bg-secondary",
                  )}
                >
                  {REPEAT_CHOICE_LABELS[value]}
                </button>
              ))}
            </div>
          ) : null}

          {repeat === "once" ? (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="broadcast-when"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-60"
              />
              {scheduledAt ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setScheduledAt("")}
                >
                  Hozir yuborish
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Bo&apos;sh qoldirilsa — darhol yuboriladi
                </span>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {repeat === "hourly" ? (
                <div className="flex items-center gap-2">
                  <Label className="text-xs">Har soatning nechanchi daqiqasida:</Label>
                  <Input
                    type="number"
                    min={0}
                    max={59}
                    value={minute}
                    onChange={(e) =>
                      setMinute(Math.max(0, Math.min(59, Number(e.target.value) || 0)))
                    }
                    className="w-20"
                  />
                </div>
              ) : (
                <div className="space-y-2">
                  <Label className="text-xs">Vaqtlar (Toshkent vaqti)</Label>
                  <div className="flex flex-wrap items-center gap-2">
                    {times.map((t, idx) => (
                      <div key={idx} className="flex items-center gap-1">
                        <Input
                          type="time"
                          value={t}
                          onChange={(e) =>
                            setTimes((prev) =>
                              prev.map((v, i) => (i === idx ? e.target.value : v)),
                            )
                          }
                          className="w-32"
                        />
                        {times.length > 1 ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setTimes((prev) => prev.filter((_, i) => i !== idx))
                            }
                          >
                            <X className="size-3.5" />
                          </Button>
                        ) : null}
                      </div>
                    ))}
                    {times.length < 6 ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => setTimes((prev) => [...prev, "18:00"])}
                      >
                        <Plus className="size-3.5" />
                        Vaqt
                      </Button>
                    ) : null}
                  </div>
                </div>
              )}

              {repeat === "weekly" ? (
                <div className="space-y-1.5">
                  <Label className="text-xs">Hafta kunlari</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {WEEKDAYS.map((day) => (
                      <button
                        key={day.value}
                        type="button"
                        onClick={() => toggleWeekday(day.value)}
                        className={cn(
                          "rounded-md border px-2.5 py-1 text-xs font-medium transition",
                          weekdays.includes(day.value)
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:bg-secondary",
                        )}
                      >
                        {day.short}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="space-y-1">
                  <Label className="text-xs">Boshlanish (ixtiyoriy)</Label>
                  <Input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Tugash (ixtiyoriy)</Label>
                  <Input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => setEndsAt(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {problem ? (
          <p className="text-xs text-amber-600 dark:text-amber-400">{problem}</p>
        ) : null}

        {/* ══ 8. YUBORISH TUGMALARI ══════════════════════════════════ */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          {isFullAdmin ? (
            <Button
              type="button"
              variant="outline"
              disabled={!hasContent || test.isPending}
              onClick={() => test.mutate(input)}
            >
              {test.isPending ? <Spinner /> : <TestTube2 className="size-4" />}
              O&apos;zimga sinov
            </Button>
          ) : (
            <div />
          )}

          <div className="flex flex-wrap items-center gap-2">
            {confirming ? (
              <>
                <Button type="button" disabled={busy} onClick={submit}>
                  {busy ? <Spinner /> : <Send className="size-4" />}
                  {repeat === "once"
                    ? `Ha, ${effectiveTotal} ta manzilga yuborilsin`
                    : `Ha, ${REPEAT_CHOICE_LABELS[repeat].toLowerCase()} yuborilsin`}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setConfirming(false)}
                >
                  Bekor qilish
                </Button>
              </>
            ) : (
              <Button
                type="button"
                disabled={!canSend || problem !== null}
                onClick={() => setConfirming(true)}
              >
                {repeat === "once" ? (
                  <Send className="size-4" />
                ) : (
                  <Repeat className="size-4" />
                )}
                {repeat !== "once"
                  ? "Takroriy qoida qo'shish"
                  : scheduledAt
                    ? "Rejalashtirish"
                    : "Yuborish"}
              </Button>
            )}
          </div>
        </div>

        {confirming ? (
          <p className="text-xs text-muted-foreground">
            {repeat === "once"
              ? "Yuborilgan xabarni guruhlardan qaytarib bo'lmaydi. "
              : "Qoida to'xtatilmaguncha belgilangan vaqtlarda qayta yuboriladi. "}
            Jami {effectiveTotal} ta manzil
            {hasChats(effectiveAudience) && pinMessage
              ? ` (Pin huquqi: ${effectivePinCount} ta)`
              : ""}
            .
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
};

const Option = ({
  icon: Icon,
  label,
  hint,
  checked,
  onChange,
}: {
  icon: typeof Pin;
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) => (
  <div className="flex items-start justify-between gap-3">
    <div className="flex items-start gap-2">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
    <Switch checked={checked} onCheckedChange={onChange} />
  </div>
);
