"use client";

/**
 * TARQATMA YIG'UVCHI — AUDITORIYA, MAZMUN, SOZLAMALAR.
 *
 * ⚠️ ALOHIDA KOMPONENT: sahifaning o'zida ro'yxat, tafsilot va
 * jurnal ham bor va hammasi bitta faylda bo'lsa, u ming qatordan
 * oshib, qaysi holat qaysi blokka tegishli ekanini topib
 * bo'lmasdi.
 *
 * ⚠️ HAR O'ZGARISHDA AUDITORIYA QAYTA SANALADI: "1 240 kishiga
 * yuboriladi" degan son hudud noto'g'ri tanlanganini TO'XTATADI.
 * Guruhga yuborilgan xabarni o'chirib bo'lmaydi va u yuzlab
 * odamning ko'z o'ngida turadi.
 */

import { useMemo, useState } from "react";
import {
  CalendarClock,
  Link2,
  Megaphone,
  Pin,
  Plus,
  Repeat,
  Send,
  TestTube2,
  Trash2,
  VolumeX,
} from "lucide-react";

import {
  useAudienceSize,
  useCreateSchedule,
  useSendBroadcast,
  useTestBroadcast,
  type BroadcastInput,
  type ScheduleInput,
} from "@/features/broadcasts/api";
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
  REPEAT_LABELS,
  WEEKDAYS,
} from "@/shared/config/labels";
import { cn } from "@/shared/lib/cn";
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
const MESSAGE_MAX = 4000;

/**
 * ⚠️ PANELDAN FAQAT MATN: `forward`/`copy` Telegram'dan
 * `(from_chat_id, message_id)` juftligini talab qiladi va u
 * adminning SHAXSIY CHATI — ya'ni uni faqat botdan berish mumkin
 * (doktrina: "uzatilgan xabar faqat botdan").
 */
const PANEL_MODE: BroadcastMode = "text";

/**
 * ⚠️ `chats` RO'YXATDA YO'Q: u qayta yuborishda AVTOMATIK
 * tanlanadi va qo'lda tanlansa, operator chat id'larini qo'lda
 * yozishi kerak bo'lardi.
 */
const AUDIENCES: BroadcastAudience[] = [
  "citizens",
  "citizens_active",
  "groups",
  "channels",
  "both",
  "all",
];

/**
 * YUBORISH TARTIBI.
 *
 * ⚠️ `once` SERVERGA UMUMAN BORMAYDI: u faqat PANELDAGI tanlov va
 * "bir martalik tarqatma" degani. Serverda `BroadcastRepeat` da
 * bunday qiymat YO'Q — qo'shilsa, "bir marta takrorlanadigan
 * qoida" degan ma'nosiz yozuv bazada paydo bo'lardi.
 */
type RepeatChoice = "once" | BroadcastRepeat;

const REPEAT_CHOICES: RepeatChoice[] = ["once", "hourly", "daily", "weekly"];

const REPEAT_CHOICE_LABELS: Record<RepeatChoice, string> = {
  once: "Bir marta",
  ...REPEAT_LABELS,
} as Record<RepeatChoice, string>;

/** Auditoriyada chat (guruh/kanal) bormi — qadash shunga bog'liq. */
const hasChats = (audience: BroadcastAudience): boolean =>
  audience !== "citizens" && audience !== "citizens_active";

export const BroadcastComposer = () => {
  const [audience, setAudience] = useState<BroadcastAudience>("citizens");
  const [districtId, setDistrictId] = useState<string | null>(null);
  const [mahallaId, setMahallaId] = useState<string | null>(null);
  const [activeDays, setActiveDays] = useState(30);

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");

  const [buttons, setButtons] = useState<BroadcastButton[]>([]);
  const [silent, setSilent] = useState(false);
  const [pinMessage, setPinMessage] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [scheduledAt, setScheduledAt] = useState("");

  const [repeat, setRepeat] = useState<RepeatChoice>("once");
  const [times, setTimes] = useState<string[]>(["09:00"]);
  const [weekdays, setWeekdays] = useState<number[]>([1]);
  const [minute, setMinute] = useState(0);
  const [startsAt, setStartsAt] = useState("");
  const [endsAt, setEndsAt] = useState("");

  const [confirming, setConfirming] = useState(false);

  const districts = useDistricts();
  const mahallas = useMahallas(districtId ? { districtId } : {});

  const send = useSendBroadcast();
  const test = useTestBroadcast();
  const createSchedule = useCreateSchedule();

  const target = useMemo(
    () => ({
      audience,
      districtId: districtId ?? undefined,
      mahallaId: mahallaId ?? undefined,
      activeDays: audience === "citizens_active" ? activeDays : undefined,
    }),
    [audience, districtId, mahallaId, activeDays],
  );

  const size = useAudienceSize(target);

  const trimmed = message.trim();
  const canSend = trimmed.length >= 3 && (size.data?.total ?? 0) > 0;

  const input: BroadcastInput = {
    ...target,
    mode: PANEL_MODE,
    title: title.trim() || undefined,
    message: trimmed,
    buttons: buttons.filter((button) => button.text.trim() && button.url.trim()),
    silent,
    pinMessage: hasChats(audience) ? pinMessage : false,
    disablePreview: !showPreview,
    /**
     * ⚠️ MAHALLIY VAQT ISO GA O'GIRILADI: `datetime-local` zonasiz
     * satr beradi va uni to'g'ridan-to'g'ri yuborish serverda
     * UTC deb o'qilardi — ya'ni e'lon besh soat kechikardi.
     */
    scheduledAt:
      repeat === "once" && scheduledAt
        ? new Date(scheduledAt).toISOString()
        : undefined,
  };

  /**
   * ⚠️ VAQT SATRLARI O'ZGARTIRILMASDAN KETADI: ular Toshkent
   * DEVOR-SOATI va ularni `Date` ga o'girish zonani qo'shib,
   * "09:00" ni "14:00" ga aylantirardi. Boshlanish/tugash sanasi
   * esa aniq MOMENT — u ISO ga o'giriladi.
   */
  const scheduleInput: ScheduleInput | null =
    repeat === "once"
      ? null
      : {
          /*
           * ⚠️ `scheduledAt` CHIQARIB TASHLANADI: u bir martalik
           * tarqatmaning maydoni va qoidada "bir marta qachon"
           * degan savol MA'NOSIZ — server uni rad etardi.
           */
          ...(({ scheduledAt: _once, ...rest }) => rest)(input),
          repeat,
          times: repeat === "hourly" ? [] : times.filter(Boolean),
          weekdays: repeat === "weekly" ? weekdays : [],
          minute: repeat === "hourly" ? minute : 0,
          startsAt: startsAt ? new Date(startsAt).toISOString() : undefined,
          endsAt: endsAt ? new Date(endsAt).toISOString() : undefined,
        };

  /**
   * QOIDA MAZMUNAN TO'G'RIMI — SERVERDAGI `validateRepeat` NING
   * KO'ZGUSI.
   *
   * ⚠️ SERVER BARIBIR TEKSHIRADI: bu yerdagi tekshiruv uning
   * o'rnini BOSMAYDI, faqat xodimga tugmani bosmasdan oldin
   * aytadi — aks holda u matnni yozib bo'lib, keyin xatoga
   * urilardi.
   */
  const repeatProblem = (): string | null => {
    if (repeat === "once") return null;
    if (repeat === "hourly") return null;

    const picked = times.filter(Boolean);
    if (picked.length === 0) return "Kamida bitta vaqt kiriting";
    if (new Set(picked).size !== picked.length) return "Bir xil vaqt ikki marta";
    if (repeat === "weekly" && weekdays.length === 0) {
      return "Kamida bitta hafta kunini tanlang";
    }
    return null;
  };

  const problem = repeatProblem();

  const reset = () => {
    setTitle("");
    setMessage("");
    setButtons([]);
    setScheduledAt("");
    setSilent(false);
    setPinMessage(false);
    setShowPreview(false);
    setConfirming(false);
    /*
     * ⚠️ TAKRORLANISH HAM TOZALANADI: qolsa, keyingi xabarni
     * yozgan odam uni bexosdan takroriy qilib yuborardi — va
     * buni faqat ertasi kuni sezardi.
     */
    setRepeat("once");
    setTimes(["09:00"]);
    setWeekdays([1]);
    setMinute(0);
    setStartsAt("");
    setEndsAt("");
  };

  const submit = () => {
    if (scheduleInput) {
      createSchedule.mutate(scheduleInput, { onSuccess: reset });
      return;
    }
    send.mutate(input, { onSuccess: reset });
  };

  const busy = send.isPending || createSchedule.isPending;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Megaphone className="size-4 text-muted-foreground" />
          Yangi tarqatma
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* ══ AUDITORIYA ══════════════════════════════════════ */}
        <div className="space-y-2">
          <Label>Kimga</Label>

          {/*
            ⚠️ TUGMALAR, DROPDOWN EMAS: auditoriya — tarqatmaning
            ENG XAVFLI tanlovi (kanalga yuborilgan xabarni o'chirib
            bo'lmaydi) va u ro'yxat ichiga yashirilsa, operator uni
            o'qimasdan o'tib ketardi.
          */}
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {AUDIENCES.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setAudience(value)}
                className={cn(
                  "rounded-xl border px-3 py-2 text-left transition",
                  audience === value
                    ? "border-primary bg-primary/10"
                    : "border-border hover:bg-secondary",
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

        {audience === "citizens_active" ? (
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

        {/* ══ HUDUD ══════════════════════════════════════════ */}
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Tuman</Label>
            <Select
              value={districtId ?? ALL}
              onValueChange={(value) => {
                setDistrictId(value === ALL ? null : value);
                // ⚠️ MFY TOZALANADI: eski tanlov yangi tumanga
                // tegishli bo'lmasligi mumkin va server uni rad
                // etardi — operator sababini tushunmasdi.
                setMahallaId(null);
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

          <div className="space-y-1.5">
            <Label>MFY</Label>
            <Select
              value={mahallaId ?? ALL}
              onValueChange={(value) => setMahallaId(value === ALL ? null : value)}
              disabled={!districtId}
            >
              <SelectTrigger>
                <SelectValue placeholder="Hammasi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>Hammasi</SelectItem>
                {mahallas.data?.map((mahalla) => (
                  <SelectItem key={mahalla.id} value={mahalla.id}>
                    {mahalla.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* ══ AUDITORIYA HAJMI ═══════════════════════════════ */}
        {/*
          ⚠️ YUBORISHDAN OLDIN KO'RSATILADI: "1 240 kishiga
          yuboriladi" degan son hudud noto'g'ri tanlanganini
          to'xtatadi. Usiz xato faqat yuborilgandan keyin bilinardi.
        */}
        <div className="rounded-xl bg-secondary/60 px-3.5 py-3">
          {size.isLoading ? (
            <p className="text-sm text-muted-foreground">Hisoblanmoqda…</p>
          ) : size.data ? (
            <div className="flex flex-wrap items-baseline gap-x-5 gap-y-1">
              <span className="metric text-2xl font-semibold">
                {size.data.total}
              </span>
              <span className="text-sm text-muted-foreground">ta manzil</span>
              {size.data.citizens > 0 ? (
                <span className="text-xs text-muted-foreground">
                  fuqaro: {size.data.citizens}
                </span>
              ) : null}
              {size.data.groups > 0 ? (
                <span className="text-xs text-muted-foreground">
                  guruh: {size.data.groups}
                </span>
              ) : null}
              {size.data.channels > 0 ? (
                <span className="text-xs text-muted-foreground">
                  kanal: {size.data.channels}
                </span>
              ) : null}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">Auditoriya aniqlanmadi</p>
          )}
        </div>

        {/* ══ MAZMUN ═════════════════════════════════════════ */}
        <div className="space-y-1.5">
          <Label htmlFor="broadcast-title">Sarlavha (faqat panelda ko‘rinadi)</Label>
          <Input
            id="broadcast-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Masalan: Suv o'chishi haqida ogohlantirish"
            maxLength={120}
          />
        </div>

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
            placeholder="Fuqarolarga yetkaziladigan xabar…"
          />
        </div>

        {/* ══ TUGMALAR ═══════════════════════════════════════ */}
        {/*
          ⚠️ UCHTADAN KO'P EMAS: tugmalar bitta ustunda chiziladi
          va telefonda xabarning o'zidan uzun bo'lib ketardi.

          ⚠️ FAQAT HAVOLALI: bosilganda botga hodisa yuboradigan
          tugma uchun ishlovchi kod kerak bo'lardi — aks holda
          tugma bosiladi-yu, hech narsa bo'lmaydi.
        */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <Label>Tugmalar</Label>
            {buttons.length < 3 ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setButtons((prev) => [...prev, { text: "", url: "" }])}
              >
                <Plus className="size-3.5" />
                Qo&apos;shish
              </Button>
            ) : null}
          </div>

          {buttons.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Xabar ostida havolali tugma chiqadi — masalan «Batafsil»
            </p>
          ) : (
            <div className="space-y-2">
              {buttons.map((button, index) => (
                <div key={index} className="flex gap-2">
                  <Input
                    value={button.text}
                    onChange={(event) =>
                      setButtons((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, text: event.target.value } : item,
                        ),
                      )
                    }
                    placeholder="Tugma matni"
                    maxLength={48}
                    className="w-40 shrink-0"
                  />
                  <Input
                    value={button.url}
                    onChange={(event) =>
                      setButtons((prev) =>
                        prev.map((item, i) =>
                          i === index ? { ...item, url: event.target.value } : item,
                        ),
                      )
                    }
                    placeholder="https://…"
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
          )}
        </div>

        {/* ══ SOZLAMALAR ═════════════════════════════════════ */}
        <div className="space-y-3 rounded-xl border border-border p-3.5">
          <Option
            icon={VolumeX}
            label="Ovozsiz yuborish"
            hint="Bildirishnoma kelmaydi — tungi xabar uchun"
            checked={silent}
            onChange={setSilent}
          />

          <Option
            icon={Link2}
            label="Havola ko'rinishi"
            hint="Matndagi havolaning surati va tavsifi chiqadi"
            checked={showPreview}
            onChange={setShowPreview}
          />

          {/*
            ⚠️ QADASH FAQAT CHAT AUDITORIYASIDA: shaxsiy chatda
            Telegram uni rad etadi va hisobotda yolg'on "xato"
            paydo bo'lardi.
          */}
          {hasChats(audience) ? (
            <Option
              icon={Pin}
              label="Guruh va kanalda qadash"
              hint="Xabar chat tepasiga mahkamlanadi"
              checked={pinMessage}
              onChange={setPinMessage}
            />
          ) : null}
        </div>

        {/* ══ QACHON VA QANCHA MARTA ══════════════════ */}
        {/*
          ⚠️ BIR MARTALIK VA TAKRORIY BITTA JOYDA: ikki alohida
          shakl bo'lsa, xodim matnni qayta yozishi kerak bo'lardi
          — "shu xabarni har kuni yuborsin" degan eng ko'p
          uchraydigan ehtiyoj esa aynan yozilgan xabar ustida
          paydo bo'ladi.

          ⚠️ VAQT TOSHKENT BO'YICHA DEB OCHIQ YOZILADI: server
          `+5` ni doimiy deb oladi va brauzer zonasi boshqa bo'lsa
          (chet elda turgan rahbar), "9:00" boshqa vaqtda chiqib,
          sababini hech kim topa olmasdi.
        */}
        <div className="space-y-3 rounded-xl border border-border p-3.5">
          <Label className="flex items-center gap-1.5">
            <Repeat className="size-3.5 text-muted-foreground" />
            Qachon yuborilsin
          </Label>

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

          {repeat === "once" ? (
            <div className="flex flex-wrap items-center gap-2">
              <Input
                id="broadcast-when"
                type="datetime-local"
                value={scheduledAt}
                onChange={(event) => setScheduledAt(event.target.value)}
                className="w-56"
              />
              {scheduledAt ? (
                <Button variant="outline" size="sm" onClick={() => setScheduledAt("")}>
                  Hoziroq yuborish
                </Button>
              ) : (
                <span className="text-xs text-muted-foreground">
                  Bo&apos;sh bo&apos;lsa — hoziroq
                </span>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {repeat === "hourly" ? (
                <div className="space-y-1.5">
                  <Label htmlFor="repeat-minute">
                    Har soatning qaysi daqiqasida
                  </Label>
                  <div className="flex items-center gap-2">
                    <Input
                      id="repeat-minute"
                      type="number"
                      min={0}
                      max={59}
                      value={minute}
                      onChange={(event) =>
                        setMinute(
                          Math.min(59, Math.max(0, Number(event.target.value) || 0)),
                        )
                      }
                      className="w-24"
                    />
                    <span className="text-xs text-muted-foreground">
                      Masalan 0 — har soat 00 da (09:00, 10:00, …)
                    </span>
                  </div>
                </div>
              ) : (
                <>
                  {repeat === "weekly" ? (
                    <div className="space-y-1.5">
                      <Label>Hafta kunlari</Label>
                      <div className="flex flex-wrap gap-1.5">
                        {WEEKDAYS.map((day) => (
                          <button
                            key={day.value}
                            type="button"
                            title={day.label}
                            onClick={() =>
                              setWeekdays((prev) =>
                                prev.includes(day.value)
                                  ? prev.filter((item) => item !== day.value)
                                  : [...prev, day.value],
                              )
                            }
                            className={cn(
                              "size-10 rounded-lg border text-sm font-medium transition",
                              weekdays.includes(day.value)
                                ? "border-primary bg-primary/10"
                                : "border-border hover:bg-secondary",
                            )}
                          >
                            {day.short}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {/*
                    ⚠️ BIR NECHA VAQT: "ertalab va kechqurun"
                    degan talab eng ko'p uchraydiganlardan va u
                    ikkita alohida qoida bilan hal qilinsa,
                    matnni tahrirlagan odam bittasini unutardi.
                  */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <Label>Yuborish vaqtlari</Label>
                      {times.length < 12 ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setTimes((prev) => [...prev, "18:00"])}
                        >
                          <Plus className="size-3.5" />
                          Vaqt qo&apos;shish
                        </Button>
                      ) : null}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {times.map((value, index) => (
                        <div key={index} className="flex items-center gap-1">
                          <Input
                            type="time"
                            value={value}
                            onChange={(event) =>
                              setTimes((prev) =>
                                prev.map((item, i) =>
                                  i === index ? event.target.value : item,
                                ),
                              )
                            }
                            className="w-28"
                          />
                          {times.length > 1 ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              onClick={() =>
                                setTimes((prev) => prev.filter((_, i) => i !== index))
                              }
                            >
                              <Trash2 className="size-4" />
                            </Button>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}

              {/*
                ⚠️ BOSHLANISH VA TUGASH IXTIYORIY: ko'p qoida
                "to'xtatilmaguncha" ishlaydi va majburiy sana
                har qoidaga keraksiz qadam qo'shardi.
              */}
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label
                    htmlFor="repeat-from"
                    className="flex items-center gap-1.5 text-xs"
                  >
                    <CalendarClock className="size-3.5 text-muted-foreground" />
                    Boshlanishi (ixtiyoriy)
                  </Label>
                  <Input
                    id="repeat-from"
                    type="datetime-local"
                    value={startsAt}
                    onChange={(event) => setStartsAt(event.target.value)}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="repeat-to" className="text-xs">
                    Tugashi (ixtiyoriy)
                  </Label>
                  <Input
                    id="repeat-to"
                    type="datetime-local"
                    value={endsAt}
                    onChange={(event) => setEndsAt(event.target.value)}
                  />
                </div>
              </div>

              <p className="text-xs text-muted-foreground">
                Vaqt <b>Toshkent</b> bo&apos;yicha. Qoida to&apos;xtatilmaguncha
                har safar yangi tarqatma yaratiladi va tarixda alohida qator
                bo&apos;lib turadi.
              </p>

              {problem ? (
                <p className="text-xs text-destructive">{problem}</p>
              ) : null}
            </div>
          )}
        </div>

        {/* ══ AMALLAR ════════════════════════════════════════ */}
        <div className="flex flex-wrap items-center gap-2 border-t border-border pt-4">
          {/*
            ⚠️ SINOV TUGMASI YUBORISHDAN CHAPDA: guruhga yuborilgan
            xabarni o'chirib bo'lmaydi va uning qanday ko'rinishini
            (tugmalar, havola, formatlash) OLDIN ko'rish kerak.
          */}
          <Button
            variant="outline"
            disabled={trimmed.length < 3 || test.isPending}
            onClick={() => test.mutate(input)}
          >
            {test.isPending ? <Spinner /> : <TestTube2 className="size-4" />}
            O&apos;zimga sinov
          </Button>

          {confirming ? (
            <>
              <Button disabled={busy} onClick={submit}>
                {busy ? <Spinner /> : <Send className="size-4" />}
                {repeat === "once"
                  ? `Ha, ${size.data?.total ?? 0} ta manzilga yuborilsin`
                  : `Ha, ${REPEAT_CHOICE_LABELS[repeat].toLowerCase()} yuborilsin`}
              </Button>
              <Button variant="outline" onClick={() => setConfirming(false)}>
                Bekor qilish
              </Button>
            </>
          ) : (
            <Button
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

        {/*
          ⚠️ TASDIQLASH MATNI AUDITORIYANI TAKRORLAYDI: tugmadagi
          son bilan birga u "nimaga rozilik berayapman" degan
          savolga to'liq javob beradi — bosilgandan keyin
          qaytarib bo'lmaydi.
        */}
        {confirming ? (
          <p className="text-xs text-muted-foreground">
            {repeat === "once"
              ? "Yuborilgan xabarni o'chirib bo'lmaydi. "
              : "Qoida to'xtatilmaguncha xabar BELGILANGAN VAQTLARDA qayta-qayta ketadi. "}
            {AUDIENCE_LABELS[audience]}
            {size.data?.channels ? " — kanallar ham kiradi" : ""}.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
};

/** Yoqish/o'chirish qatori — belgi, nom va izoh bilan. */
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
