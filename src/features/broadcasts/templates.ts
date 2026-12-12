export type ReminderTemplateKey =
  | "none"
  | "power_outage"
  | "gas_cylinder"
  | "gas_outage"
  | "water_outage"
  | "waste_schedule"
  | "general_reminder";

export interface TemplateFieldDef {
  key: "date" | "startTime" | "endTime" | "time" | "area" | "reason" | "note";
  label: string;
  placeholder: string;
}

export interface ReminderTemplateDef {
  key: Exclude<ReminderTemplateKey, "none">;
  shortLabel: string;
  title: string;
  iconEmoji: string;
  fields: TemplateFieldDef[];
}

export type TemplateFieldValues = Partial<Record<TemplateFieldDef["key"], string>>;

export const REMINDER_TEMPLATES: ReminderTemplateDef[] = [
  {
    key: "power_outage",
    shortLabel: "Elektr (o'chirilishi)",
    title: "Elektr energiyasi — ta'mirlash / vaqtincha o'chirilishi",
    iconEmoji: "⚡",
    fields: [
      { key: "date", label: "Sana", placeholder: "Masalan: 13-dekabr" },
      { key: "startTime", label: "Boshlanish soati", placeholder: "09:00" },
      { key: "endTime", label: "Tugash soati", placeholder: "17:00" },
      { key: "area", label: "Hudud / MFY / ko'cha", placeholder: "Bog'ishamol MFY, 1-3 ko'chalar" },
      { key: "reason", label: "Sabab", placeholder: "Rejali profilaktika va ta'mirlash ishlari" },
    ],
  },
  {
    key: "gas_cylinder",
    shortLabel: "Gaz ballon",
    title: "Suyultirilgan gaz balloni yetkazib berish",
    iconEmoji: "🔵",
    fields: [
      { key: "date", label: "Sana", placeholder: "Masalan: 13-dekabr" },
      { key: "time", label: "Vaqt", placeholder: "10:00 — 14:00" },
      { key: "area", label: "Hudud / MFY / ko'cha", placeholder: "Mustaqillik MFY hududi" },
      { key: "note", label: "Izoh", placeholder: "ID karta va bo'sh balonlarni tayyorlab qo'ying" },
    ],
  },
  {
    key: "gas_outage",
    shortLabel: "Tabiiy gaz",
    title: "Tabiiy gaz vaqtincha to'xtatilishi",
    iconEmoji: "🔥",
    fields: [
      { key: "date", label: "Sana", placeholder: "Masalan: 13-dekabr" },
      { key: "startTime", label: "Boshlanish soati", placeholder: "09:00" },
      { key: "endTime", label: "Tugash soati", placeholder: "16:00" },
      { key: "area", label: "Hudud / MFY / ko'cha", placeholder: "Navro'z MFY, barcha xonadonlar" },
      { key: "reason", label: "Sabab", placeholder: "Yuqori bosimli gaz quvurida ta'mirlash ishlari" },
    ],
  },
  {
    key: "water_outage",
    shortLabel: "Ichimlik suvi",
    title: "Ichimlik suvi vaqtincha to'xtatilishi",
    iconEmoji: "💧",
    fields: [
      { key: "date", label: "Sana", placeholder: "Masalan: 13-dekabr" },
      { key: "startTime", label: "Boshlanish soati", placeholder: "08:30" },
      { key: "endTime", label: "Tugash soati", placeholder: "17:00" },
      { key: "area", label: "Hudud / MFY / ko'cha", placeholder: "Guliston MFY, ko'p qavatli uylar" },
      { key: "reason", label: "Sabab", placeholder: "Nasos stansiyasida ta'mirlash ishlari" },
    ],
  },
  {
    key: "waste_schedule",
    shortLabel: "Toza hudud",
    title: "Toza hudud — chiqindi mashinasi jadvali",
    iconEmoji: "🚛",
    fields: [
      { key: "date", label: "Sana", placeholder: "Masalan: Har chorshanba / 13-dekabr" },
      { key: "time", label: "Vaqt", placeholder: "08:00 — 12:00" },
      { key: "area", label: "Hudud / MFY / ko'cha", placeholder: "Do'stlik MFY, barcha ko'chalar" },
      { key: "note", label: "Izoh", placeholder: "Chiqindilarni belgilangan joyga olib chiqib qo'ying" },
    ],
  },
  {
    key: "general_reminder",
    shortLabel: "Umumiy eslatma",
    title: "Yo'l / Internet / Obodonlashtirish / Umumiy eslatma",
    iconEmoji: "📢",
    fields: [
      { key: "date", label: "Sana", placeholder: "Masalan: 13-dekabr" },
      { key: "time", label: "Vaqt", placeholder: "09:00 — 18:00" },
      { key: "area", label: "Hudud / MFY / ko'cha", placeholder: "Tuman markazi / tegishli MFYlar" },
      { key: "note", label: "Izoh", placeholder: "Asosiy ma'lumot va tavsiyalar..." },
    ],
  },
];

export const matchTemplateForCategory = (
  categoryName?: string | null,
  icon?: string | null,
): Exclude<ReminderTemplateKey, "none"> => {
  const ic = (icon ?? "").toLowerCase();
  const nm = (categoryName ?? "").toLowerCase();
  if (ic === "power" || nm.includes("elektr")) return "power_outage";
  if (ic === "gas" || ic === "flame" || nm.includes("gaz")) return "gas_outage";
  if (ic === "water" || ic === "sewer" || nm.includes("suv")) return "water_outage";
  if (ic === "trash" || nm.includes("chiqindi") || nm.includes("toza")) {
    return "waste_schedule";
  }
  return "general_reminder";
};

export const renderReminderTemplate = (
  key: Exclude<ReminderTemplateKey, "none">,
  values: TemplateFieldValues,
  categoryName?: string | null,
): string => {
  const date = values.date?.trim() || "____";
  const start = values.startTime?.trim() || "____";
  const end = values.endTime?.trim() || "____";
  const time = values.time?.trim() || "____";
  const area = values.area?.trim() || "____";
  const reason = values.reason?.trim() || "Rejali ta'mirlash va profilaktika ishlari";
  const note = values.note?.trim() || "";

  switch (key) {
    case "power_outage":
      return [
        "⚡ DIQQAT, ESLATMA! (Elektr energiyasi)",
        "",
        "Hurmatli fuqarolar!",
        `📅 Sana: ${date}`,
        `⏰ Vaqt: ${start} dan ${end} gacha`,
        `📍 Hudud: ${area}`,
        `🔧 Sabab: ${reason}`,
        "",
        "Shu vaqt oralig'ida elektr energiyasi ta'minoti vaqtincha to'xtatiladi. Noqulayliklar uchun uzr so'raymiz.",
      ].join("\n");

    case "gas_cylinder":
      return [
        "🔵 ESLATMA! (Gaz ballon yetkazib berish)",
        "",
        "Hurmatli fuqarolar!",
        `📅 Sana: ${date}`,
        `⏰ Vaqt: ${time}`,
        `📍 Hudud: ${area}`,
        ...(note ? [`ℹ️ Izoh: ${note}`] : []),
        "",
        "Belgilangan vaqtda suyultirilgan gaz balonlari tarqatiladi.",
      ].join("\n");

    case "gas_outage":
      return [
        "🔥 DIQQAT, ESLATMA! (Tabiiy gaz)",
        "",
        "Hurmatli fuqarolar!",
        `📅 Sana: ${date}`,
        `⏰ Vaqt: ${start} dan ${end} gacha`,
        `📍 Hudud: ${area}`,
        `🔧 Sabab: ${reason}`,
        "",
        "Tabiiy gaz ta'minoti vaqtincha to'xtatiladi. Gaz jihozlarining jo'mraklarini yopiq holda saqlashingizni so'raymiz.",
      ].join("\n");

    case "water_outage":
      return [
        "💧 DIQQAT, ESLATMA! (Ichimlik suvi)",
        "",
        "Hurmatli fuqarolar!",
        `📅 Sana: ${date}`,
        `⏰ Vaqt: ${start} dan ${end} gacha`,
        `📍 Hudud: ${area}`,
        `🔧 Sabab: ${reason}`,
        "",
        "Ichimlik suvi ta'minoti vaqtincha to'xtatiladi. Oldindan zarur suv zaxirasini yaratib olishingizni so'raymiz.",
      ].join("\n");

    case "waste_schedule":
      return [
        "🚛 ESLATMA! (Toza hudud — chiqindi olib chiqish jadvali)",
        "",
        "Hurmatli mahalladoshlar!",
        `📅 Sana: ${date}`,
        `⏰ Vaqt: ${time}`,
        `📍 Hudud: ${area}`,
        ...(note ? [`ℹ️ Izoh: ${note}`] : []),
        "",
        "Mahalla ozodaligini saqlashda faol bo'ling!",
      ].join("\n");

    case "general_reminder": {
      const heading = categoryName
        ? `📢 ESLATMA! (${categoryName})`
        : "📢 HURMATLI FUQAROLAR, ESLATMA!";
      return [
        heading,
        "",
        `📅 Sana: ${date}`,
        ...(values.time?.trim() ? [`⏰ Vaqt: ${time}`] : []),
        `📍 Hudud: ${area}`,
        ...(note ? ["", note] : ["", "Qo'shimcha ma'lumot..."]),
      ].join("\n");
    }
  }
};
