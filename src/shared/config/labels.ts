/**
 * SANOQLI QIYMATLARNING O'ZBEKCHA YORLIQLARI — YAGONA MANBA.
 *
 * ⚠️ YORLIQ KOMPONENT ICHIDA YOZILMAYDI. Holat nomi o'nlab joyda
 * ko'rinadi (ro'yxat, filtr, karta, hisobot) va har joyda qo'lda
 * yozilsa, ular ajralib ketardi: bir ekranda "Hal qilindi",
 * boshqasida "Yopildi".
 *
 * ⚠️ RANG HAM SHU YERDA: holat rangi ma'noni tashiydi (qizil —
 * e'tibor kerak) va u ham bir xil bo'lishi shart.
 */

import type {
  IssueChannel,
  IssuePriority,
  IssueSource,
  IssueSourceFilter,
  IssueStatus,
  ScopeKind,
  SignalKind,
  SignalSeverity,
  SignalStatus,
  ThreatAction,
  ThreatKind,
  UserRole,
} from "../api/types";

/** Tailwind klasslari — `badge` uchun. */
interface LabelDef {
  label: string;
  className: string;
}

export const SIGNAL_KIND: Record<SignalKind, LabelDef> = {
  complaint: {
    label: "Shikoyat",
    className: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  },
  suggestion: {
    label: "Taklif",
    className: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  },
  /**
   * ⚠️ NAFAQAGA CHIQQAN TOIFA — 2026-11-25 dan AI uni QAYTARMAYDI
   * (`signal-ai.constants.ts#PRODUCIBLE_KINDS`), eski yozuvlar esa
   * migratsiyada o'chirildi.
   *
   * YORLIQ SHUNDA HAM QOLADI: Prisma enum'ida qiymat bor, ya'ni
   * API uni nazariy jihatdan qaytarishi mumkin. Olib tashlansa
   * `SIGNAL_KIND[signal.kind]` `undefined` berib, karta BUTUNLAY
   * yiqilardi (`kind.label` → xato) — bitta eski yozuv uchun butun
   * ro'yxat oq ekran bo'lardi.
   *
   * ⚠️ FILTR RO'YXATIDA YO'Q: `SIGNAL_KIND_FILTERS` ga qara.
   */
  question: {
    label: "Savol (eskirgan)",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
};

/**
 * FILTRDA KO'RSATILADIGAN TOIFALAR.
 *
 * ⚠️ `SIGNAL_KIND` DAN ALOHIDA: yorliqlar ro'yxati HAMMA qiymatni
 * qoplashi kerak (eski yozuvni chizish uchun), filtr esa faqat
 * HAQIQATAN uchraydiganini taklif qilishi kerak. "Savol" filtri
 * qoldirilsa, u har doim bo'sh ro'yxat berib, operatorni "nega
 * hech narsa yo'q" deb izlashga majbur qilardi.
 */
export const SIGNAL_KIND_FILTERS: SignalKind[] = ["complaint", "suggestion"];

export const SIGNAL_SEVERITY: Record<SignalSeverity, LabelDef> = {
  low: {
    label: "Past",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
  normal: {
    label: "O'rta",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  high: {
    label: "Yuqori",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
};

export const SIGNAL_STATUS: Record<SignalStatus, LabelDef> = {
  new: {
    label: "Yangi",
    className: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  },
  attached: {
    label: "Muammoga biriktirilgan",
    className: "bg-primary/10 text-primary dark:bg-primary/20",
  },
  dismiss_pending: {
    label: "Tasdiqlash kutilmoqda",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  dismissed: {
    label: "E'tiborsiz qoldirilgan",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-400",
  },
};

export const ISSUE_STATUS: Record<IssueStatus, LabelDef> = {
  new: {
    label: "Yangi",
    className: "bg-blue-50 text-blue-700 dark:bg-blue-950/40 dark:text-blue-300",
  },
  in_progress: {
    label: "Ko'rib chiqilmoqda",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  resolved: {
    label: "Hal qilindi",
    className: "bg-primary/10 text-primary dark:bg-primary/20",
  },
  rejected: {
    label: "Rad etildi",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-400",
  },
};

export const ISSUE_PRIORITY: Record<IssuePriority, LabelDef> = {
  low: {
    label: "Past",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
  normal: {
    label: "Oddiy",
    className: "bg-stone-100 text-stone-700 dark:bg-zinc-800 dark:text-zinc-200",
  },
  high: {
    label: "Yuqori",
    className: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
  },
  urgent: {
    label: "Shoshilinch",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
};

/**
 * ⚠️ MANBA YORLIG'I MUHIM: "AI topdi" va "odam yubordi" ni ajratib
 * ko'rsatish AI'ning foydasini baholashning yagona yo'li.
 */
export const ISSUE_SOURCE: Record<IssueSource, LabelDef> = {
  signal: {
    label: "AI signali",
    className: "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
  },
  bot: {
    label: "Telegram bot",
    className: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  },
  manual: {
    label: "Qo'lda",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
  mobile: {
    label: "Mobil ilova",
    className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
};

export const ISSUE_CHANNEL: Record<IssueChannel, LabelDef> = {
  signal: ISSUE_SOURCE.signal,
  bot: ISSUE_SOURCE.bot,
  "mini-app": {
    label: "Mini-App",
    className: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
  },
  mobile: ISSUE_SOURCE.mobile,
  manual: ISSUE_SOURCE.manual,
};

export const ISSUE_SOURCE_FILTERS: ReadonlyArray<{
  value: IssueSourceFilter;
  label: string;
}> = [
  { value: "signal", label: "AI signali" },
  { value: "bot", label: "Telegram bot" },
  { value: "mini-app", label: "Mini-App" },
  { value: "mobile_app", label: "Mobil ilova" },
  { value: "manual", label: "Qo'lda" },
];

export const getIssueChannelDef = (
  source: IssueSource,
  channel?: IssueChannel | null,
): LabelDef => {
  if (channel && channel in ISSUE_CHANNEL) {
    return ISSUE_CHANNEL[channel];
  }
  return ISSUE_CHANNEL[source] ?? ISSUE_SOURCE[source];
};

export const USER_ROLE: Record<UserRole, string> = {
  owner: "Tizim egasi",
  admin: "Ma'muriyat",
  operator: "Operator",
  viewer: "Kuzatuvchi",
};

export const SCOPE_KIND: Record<ScopeKind, string> = {
  province: "Butun viloyat",
  district: "Bitta tuman",
};

/** Sanoq so'zi — "12 ta murojaat". */
export const plural = (count: number, word: string): string => `${count} ta ${word}`;

/**
 * KATTA SON — MINGLIK AJRATGICH BILAN ("1 240 580").
 *
 * ⚠️ YAGONA MANBA (`plural` bilan yonma-yon): aholi soni va
 * murojaat soni panelning o'nlab joyida chiqadi va har joyda
 * qo'lda yozilsa, bir sahifada "1240580", boshqasida "1,240,580"
 * ko'rinardi.
 *
 * ⚠️ `toLocaleString("uz")` ISHLATILMAYDI: u ishlayotgan muhitning
 * mintaqa sozlamasiga tayanadi (`date.ts` dagi ayni sabab) va
 * brauzerga qarab vergul ham, nuqta ham chiqishi mumkin. Bo'shliq
 * — rasmiy hujjatlardagi shakl.
 *
 * ⚠️ ODDIY BO'SHLIQ EMAS, UZILMAS BO'SHLIQ (`\u00a0`): oddiy
 * bo'shliqda "1 240" jadval ustuni torayganda ikki qatorga
 * bo'linib ketardi.
 *
 * ⚠️ BELGI `\u00a0` KO'RINISHIDA YOZILADI, ko'rinmas belgi
 * sifatida emas: tahrirlovchida u oddiy bo'shliqdan farq
 * qilmaydi va keyingi tahrirda bilmasdan almashtirib
 * yuborilardi.
 */
export const formatPeople = (value: number): string =>
  Math.round(value)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0");

// ═══════════════════════════════════════════════════════════════════
//  XAVFSIZLIK
// ═══════════════════════════════════════════════════════════════════

/**
 * ⚠️ TUR MA'NO TASHIYDI va rang shunga qarab beriladi: apk — qasddan
 * tarqatilgan dastur (qizil), qisqartirilgan havola esa ko'pincha
 * oddiy e'lon (sariq). Ikkisini bitta rangga bo'yash ma'muriyatga
 * "nima jiddiyroq" degan savolda yordam bermasdi.
 */
export const THREAT_KIND: Record<ThreatKind, LabelDef> = {
  apk_file: {
    label: "O‘rnatma fayl (APK / EXE va boshqalar)",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
  unknown_file: {
    label: "Noma'lum fayl",
    className: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
  },
  suspicious_url: {
    label: "Shubhali havola",
    className: "bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-300",
  },
  shortened_url: {
    label: "Qisqartirilgan havola",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  masked_url: {
    label: "Yashirilgan manzil",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
  scam_text: {
    label: "Firibgarlik matni",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
};

/**
 * ⚠️ "O'CHIRILDI" VA "O'CHIRILMADI" ANIQ AJRATILGAN: bot admin
 * bo'lmasa o'chira olmaydi va bu holat ko'rinmasa, ma'muriyat
 * "himoya ishlayapti" deb o'ylab yuraverardi.
 */
export const THREAT_ACTION: Record<ThreatAction, LabelDef> = {
  deleted: {
    label: "O'chirildi",
    className: "bg-primary/10 text-primary dark:bg-primary/20",
  },
  detected: {
    label: "O'chirilmadi",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  delete_failed: {
    label: "Xato — o'chmadi",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
};

/**
 * QOIDA KALITINI O'ZBEKCHAGA AYLANTIRADI.
 *
 * ⚠️ KALIT `turi:qiymat` SHAKLIDA (`installer_extension:apk`) —
 * qiymat o'zgaruvchan, shuning uchun prefiks bo'yicha mos keladi.
 * Tanilmagan kalit KALIT ko'rinishida chiqadi (boshqa ro'yxatlar bilan ayni
 * yondashuv): bu `undefined` dan yaxshi va yangi qoida qo'shilganda
 * panel darhol ishlayveradi.
 */
export const threatReason = (reason: string): string => {
  const [key, value] = reason.split(":");

  switch (key) {
    case "installer_extension":
      return `O'rnatma fayl kengaytmasi (.${value})`;
    case "installer_mime":
      return "O'rnatma fayl turi";
    case "archive_extension":
      return `Arxiv — ichidagi noma'lum (.${value})`;
    case "double_extension":
      return `Ikki kengaytmali nom (.${value} yashirilgan)`;
    case "blocked_host":
      return "Qora ro'yxatdagi domen";
    // ⚠️ TASHQI RO'YXAT QO'LDAGISIDAN AJRATILGAN: ma'muriyat
    // "qayerdan bilindi" degan savolga javob olishi kerak — aks
    // holda tashqi ro'yxatning foydasi umuman ko'rinmasdi.
    case "feed_host":
      return "Tashqi fishing ro'yxatida";
    case "url_shortener":
      return "Qisqartirgich — manzil ko'rinmaydi";
    case "userinfo_in_url":
      return "Havolada @ belgisi — manzil yashirilgan";
    case "raw_ip_host":
      return "Domen o'rniga IP manzil";
    case "domain_mismatch":
      return `Ko'rinishda ${value}, amalda boshqa sayt`;
    case "scam_phrase":
      return `Firibgarlik iborasi ("${value}") + ishonchsiz havola`;
    case "scam_phrase_money":
      return `Firibgarlik iborasi ("${value}") + katta summa`;
    case "scam_phrase_urgency":
      return `Firibgarlik iborasi ("${value}") + shoshiltirish`;
    default:
      return reason;
  }
};

// ═══════════════════════════════════════════════════════════════════
//  TARQATMA
// ═══════════════════════════════════════════════════════════════════

/**
 * ⚠️ ATAMA BOTDAGI BILAN AYNI (`bot/src/shared/texts.ts`): xodim
 * panelda "Bot foydalanuvchilari" deb o'qib, botda "Fuqarolar" degan
 * boshqa so'zni ko'rsa, ikkisi boshqa narsa deb o'ylardi.
 */
/**
 * MUDDAT MANBASI — ODAM O'QIYDIGAN IZOH.
 *
 * ⚠️ "Muddat qanday belgilanyapti?" degan savolga javob. Sana
 * yolg'iz turganda xodim uni "tizim o'ylab topgan" deb qabul qilardi
 * — va kech qolganda ham sababini izlamasdi.
 */
export const DUE_SOURCE_LABELS: Record<string, string> = {
  category: "yo'nalish muddati",
  rule: "MFY qoidasi",
  manual: "qo'lda qo'yilgan",
  ai: "AI tahlili",
};

/**
 * AI BAHOLAGAN SHOSHILINCHLIK — `mobile-ai.constants.ts` BILAN AYNI
 * TO'PLAM.
 *
 * ⚠️ NOMLAR IKKI JOYDA (server va panel) va bu ataylab: server
 * nomni FUQAROGA (ilovada), panel esa XODIMGA ko'rsatadi. Serverdan
 * nom tashish uchun har murojaat bilan qo'shimcha maydon kerak
 * bo'lardi — holbuki daraja to'plami SANALGAN va o'zgarmaydi.
 */
export const URGENCY_LABELS: Record<string, LabelDef> = {
  emergency: {
    label: "Favqulodda",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
  urgent: {
    label: "Shoshilinch",
    className: "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
  },
  soon: {
    label: "Tez orada",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  routine: {
    label: "Oddiy",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
};

export const AUDIENCE_LABELS: Record<string, string> = {
  citizens: "Bot foydalanuvchilari",
  citizens_active: "Faol foydalanuvchilar",
  groups: "MFY guruhlari",
  channels: "MFY kanallari",
  chats: "Tanlangan chatlar",
  both: "Fuqarolar va guruhlar",
  all: "Hammaga",
};

/**
 * ⚠️ QISQA IZOH — TANLOV YONIDA: "Faol foydalanuvchilar" degan
 * yorliq o'zi "qanchalik faol?" degan savol tug'diradi va
 * operator uni taxmin qilib tanlardi.
 */
export const AUDIENCE_HINTS: Record<string, string> = {
  citizens: "Botga yozgan hamma fuqaro",
  citizens_active: "Oxirgi kunlarda botni ishlatganlar",
  groups: "Bot a'zo bo'lgan MFY guruhlari",
  channels: "Bot admin bo'lgan rasmiy kanallar",
  chats: "Qayta yuborishda avtomatik tanlanadi",
  both: "Fuqarolar + MFY guruhlari",
  all: "Fuqarolar + guruhlar + kanallar",
};

/**
 * TAKRORLANISH — YAGONA MANBA.
 *
 * ⚠️ YANGI LUG'AT YOZILMADI, SHU FAYL KENGAYTIRILDI (doktrina):
 * yorliq botda ham, panelda ham ko'rinadi va ikkinchi nusxa bir
 * kuni ajralib ketardi.
 */
export const REPEAT_LABELS: Record<string, string> = {
  hourly: "Har soat",
  daily: "Har kuni",
  weekly: "Har hafta",
};

/**
 * HAFTA KUNLARI — `0` = YAKSHANBA.
 *
 * ⚠️ TARTIB DUSHANBADAN BOSHLANADI, LEKIN INDEKS O'ZGARMAYDI:
 * O'zbekistonda hafta dushanbadan boshlanadi, `Date.getUTCDay()`
 * esa yakshanbani `0` deb beradi. Massiv tartibini o'zgartirib
 * indeksni ham surish eng ko'p xato qilinadigan joy bo'lardi.
 */
export const WEEKDAYS: { value: number; short: string; label: string }[] = [
  { value: 1, short: "Du", label: "Dushanba" },
  { value: 2, short: "Se", label: "Seshanba" },
  { value: 3, short: "Ch", label: "Chorshanba" },
  { value: 4, short: "Pa", label: "Payshanba" },
  { value: 5, short: "Ju", label: "Juma" },
  { value: 6, short: "Sh", label: "Shanba" },
  { value: 0, short: "Ya", label: "Yakshanba" },
];

export const BROADCAST_MODE_LABELS: Record<string, string> = {
  text: "Matn",
  forward: "Uzatilgan (manba bilan)",
  copy: "Asl holatda",
};

/** Yetkazish natijasi — jurnalda. */
export const DELIVERY_LABELS: Record<string, LabelDef> = {
  sent: {
    label: "Yetdi",
    className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  /**
   * ⚠️ "XATO" EMAS, "BLOKLAGAN": bu nosozlik emas va operator uni
   * tuzatishga urinmasligi kerak — odam botni o'zi bloklagan.
   */
  blocked: {
    label: "Bloklagan",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
  failed: {
    label: "Yetmadi",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
};

/** Manzil turi — jurnalda. */
export const TARGET_KIND_LABELS: Record<string, string> = {
  citizen: "Fuqaro",
  group: "Guruh",
  channel: "Kanal",
};

/**
 * ⚠️ `sending` ALOHIDA HOLAT: tarqatma fon'da ketadi va minglab
 * xabar bir necha daqiqa davom etadi. Uni "yuborildi" deb
 * ko'rsatish xodimni "nega sonlar o'zgaryapti" degan savolga
 * olib kelardi.
 */
export const BROADCAST_STATUS: Record<string, LabelDef> = {
  draft: {
    label: "Qoralama",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
  /**
   * ⚠️ "NAVBATDA" DAN AJRATILGAN: rejalashtirilgan tarqatma hali
   * BOSHLANMAGAN va uni bekor qilish mumkin — navbatdagisi esa
   * hozir ketyapti.
   */
  scheduled: {
    label: "Rejalashtirilgan",
    className: "bg-violet-50 text-violet-700 dark:bg-violet-950/40 dark:text-violet-300",
  },
  /**
   * ⚠️ "XATO" EMAS: operator uni O'ZI to'xtatgan va bu nosozlik
   * emas. Bitta rangda ko'rsatilsa, u tizim xatosi bo'lib
   * ko'rinardi.
   */
  cancelled: {
    label: "To'xtatilgan",
    className: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
  },
  pending: {
    label: "Navbatda",
    className: "bg-stone-100 text-stone-600 dark:bg-zinc-800 dark:text-zinc-300",
  },
  sending: {
    label: "Yuborilmoqda",
    className: "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
  },
  done: {
    label: "Tugadi",
    className: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300",
  },
  failed: {
    label: "Xato",
    className: "bg-red-100 text-red-800 dark:bg-red-950/60 dark:text-red-200",
  },
};

// ═══════════════════════════════════════════════════════════════════
//  CHAT TURI — GURUH VA KANAL
// ═══════════════════════════════════════════════════════════════════

/**
 * ⚠️ NIMA UCHUN AJRATILADI: bot kanalda ham admin qilib qo'yiladi,
 * lekin KANAL — GURUH EMAS. U yerda aholi yozmaydi, faqat rais
 * post qiladi — ya'ni kuzatuv (post → AI → signal) ishlaydi, QALQON
 * esa ma'nosiz: zararli kontentni o'sha kanalning O'Z admini
 * yozadi.
 *
 * ⚠️ PANELDA BU FARQ KO'RINISHI SHART: aks holda kanal qatorida
 * "qalqon ishlamayapti" degan — TUZATIB BO'LMAYDIGAN —
 * ogohlantirish turardi va ma'muriyat uni tuzatishga urinib
 * yurardi. Yolg'on ogohlantirish haqiqiysini ko'rinmas qiladi.
 */
export const CHAT_TYPE_LABELS: Record<string, string> = {
  /**
   * ⚠️ `group` VA `supergroup` BITTA YORLIQ: Telegram oddiy guruhni
   * a'zo soni oshganda JIMGINA supergroup'ga aylantiradi va
   * operator uchun ikkisi BIR XIL narsa. Ikki yorliq bo'lsa,
   * ro'yxatda bir xil guruhlar ikki boshqa turdek ko'rinardi.
   */
  group: "Guruh",
  supergroup: "Guruh",
  channel: "Kanal",
};

/**
 * Chat KANALMI.
 *
 * ⚠️ `type === "channel"` QO'LDA YOZILMAYDI: shart panelda o'nlab
 * joyda kerak (qalqon tugmasi, ogohlantirish yorlig'i, ustunlar) va
 * har joyda takrorlansa bittasi albatta unutilardi.
 *
 * ⚠️ SERVER HAM `isChannel` BAYROG'INI QAYTARADI
 * (`TelegramGroup.isChannel`) — ro'yxat qatorida o'shani ishlatish
 * afzal. Bu funksiya server bayroq bermaydigan joylar uchun
 * (masalan `type` yolg'iz kelgan ro'yxatlar).
 */
export const isChannelType = (type: string | null | undefined): boolean =>
  type === "channel";

/**
 * QALQON SHU CHATDA MA'NOLIMI.
 *
 * ⚠️ ALOHIDA NOM, `!isChannelType` EMAS: shart "kanal emas" degani
 * emas, "qalqon bu yerda ma'noli" degani — keyin yangi tur
 * qo'shilsa, o'zgarish bitta joyda bo'ladi
 * (`server/src/common/chat-type.ts` bilan AYNI yondashuv).
 */
export const guardAppliesTo = (type: string | null | undefined): boolean =>
  !isChannelType(type);

/** Chat turining o'qiladigan nomi — noma'lum tur ham bo'lishi mumkin. */
export const chatTypeLabel = (type: string | null | undefined): string =>
  (type ? CHAT_TYPE_LABELS[type] : undefined) ?? "Guruh";

/**
 * QAMROVDAGI QALQON HOLATI — MFY KESIMI UCHUN.
 *
 * ⚠️ `null` ("qalqon tegishli emas") CHIZIQCHA BO'LIB QOLADI:
 * kanalda ham, bot umuman yo'q MFY da ham o'chiriladigan begona
 * xabar yo'q. "Ishlamayapti" deb yozilsa, xodim TUZATIB
 * BO'LMAYDIGAN vazifa olardi (`guardAppliesTo` bilan ayni sabab).
 *
 * ⚠️ MATN EKSPORTDAGI BILAN AYNI (`reports-export.service.ts`):
 * fayl va ekran bir holatni boshqacha atasa, xodim ularni ikki
 * boshqa narsa deb o'qirdi.
 */
export const COVERAGE_GUARD_LABELS: Record<string, string> = {
  ok: "Ishlaydi",
  "not-admin": "Admin emas",
  "no-delete": "O'chirish huquqi yo'q",
};
