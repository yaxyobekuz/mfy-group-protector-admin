/**
 * SERVER JAVOBLARINING TURLARI.
 *
 * ⚠️ QO'LDA YOZILGAN va serverdagi Prisma turlari bilan QO'LDA
 * sinxron. Generatsiya (openapi-typescript, tRPC) to'g'riroq
 * bo'lardi, lekin u qurilish bosqichiga server ishga tushishini
 * talab qiladi — ya'ni panelni serversiz qurib bo'lmasdi (CI,
 * boshqa dasturchining mashinasi).
 *
 * Shuning uchun almashuv: turlar qo'lda, lekin ular FAQAT shu
 * faylda. Server javobi o'zgarsa, bitta joy tahrirlanadi.
 */

// ═══════════════════════════════════════════════════════════════════
//  SANOQLI QIYMATLAR
// ═══════════════════════════════════════════════════════════════════

export type ScopeKind = "province" | "district";
export type UserRole = "owner" | "admin" | "operator" | "viewer";

export type SignalKind = "complaint" | "suggestion" | "question";
export type SignalSeverity = "low" | "normal" | "high";
export type SignalStatus = "new" | "attached" | "dismissed" | "dismiss_pending";

export type IssueSource = "signal" | "bot" | "manual" | "mobile";
export type IssueChannel = "signal" | "bot" | "mini-app" | "mobile" | "manual";
export type IssueSourceFilter = IssueSource | "mini-app" | "mobile_app";
export type IssueStatus = "new" | "in_progress" | "resolved" | "rejected";
export type IssuePriority = "low" | "normal" | "high" | "urgent";

// ═══════════════════════════════════════════════════════════════════
//  UMUMIY
// ═══════════════════════════════════════════════════════════════════

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface Ref {
  id: string;
  name: string;
}

export interface PersonRef {
  id: string;
  firstName: string;
  lastName: string;
}

// ═══════════════════════════════════════════════════════════════════
//  KIRISH
// ═══════════════════════════════════════════════════════════════════

export interface AuthUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  role: UserRole;
  scopeKind: ScopeKind;
  districtId: string | null;
  districtName: string | null;
  permissions: string[];
  assignedCategoryIds?: string[];
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
}

/**
 * `GET /auth/me` javobi.
 *
 * ⚠️ `LoginResponse["user"]` DAN FARQ QILADI: `districtName` bu
 * yerda yo'q (guard faqat `districtId` ni o'qiydi). Panel tuman
 * nomini hudud ro'yxatidan oladi — ikkita manba bo'lsa, ular
 * ajralib ketardi.
 */
export interface AssignedCategoryRef {
  id: string;
  name: string;
  orgName: string | null;
}

export interface MeResponse {
  id: string;
  username: string;
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  telegramId?: string | null;
  role: UserRole;
  scopeKind: ScopeKind;
  districtId: string | null;
  districtName?: string | null;
  permissions: string[];
  assignedCategoryIds?: string[];
  assignedCategories?: AssignedCategoryRef[];
}

export interface DirectionBreakdownRow {
  categoryId: string;
  name: string;
  orgName: string | null;
  color: string | null;
  assignee: {
    id: string;
    firstName: string;
    lastName: string;
    username: string;
    phone: string | null;
  } | null;
  issues: {
    total: number;
    open: number;
    resolved: number;
    overdue: number;
    rejected: number;
    rejectPending: number;
    resolveRate: number;
  };
  signals: {
    total: number;
    newCount: number;
    highSeverity: number;
    attached: number;
    dismissPending: number;
    dismissed: number;
  };
}

export interface DirectionBreakdownResponse {
  district: { id: string; name: string } | null;
  isDistrictScoped: boolean;
  rows: DirectionBreakdownRow[];
  totals: {
    issues: DirectionBreakdownRow["issues"];
    signals: DirectionBreakdownRow["signals"];
  };
}

// ═══════════════════════════════════════════════════════════════════
//  HUDUD
// ═══════════════════════════════════════════════════════════════════

export interface District {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  isArchived: boolean;
  mahallaCount: number;
  /**
   * ⚠️ TUMANNING O'Z AHOLISI — rasmiy statistikadan.
   * `mahallaPopulation` dan ALOHIDA: MFY larning bir qismida
   * aholi to'ldirilmagan bo'lishi mumkin va yig'indi haqiqiy
   * aholidan kam chiqadi. "1000 kishiga" ko'rsatkichi esa
   * sun'iy ravishda KATTA bo'lib, tuman eng yomon ko'rinardi.
   */
  population: number | null;
  /** MFY lardagi aholi YIG'INDISI — to'liqligini tekshirish uchun. */
  mahallaPopulation: number;
  createdAt: string;
}

export interface Mahalla {
  id: string;
  code: string;
  name: string;
  district: Ref;
  chairmanName: string | null;
  chairmanPhone: string | null;
  population: number | null;
  sortOrder: number;
  isArchived: boolean;
  groupCount: number;
  issueCount: number;
  citizenCount?: number;
  _count?: { groups?: number; issues?: number; citizens?: number };
}

// ═══════════════════════════════════════════════════════════════════
//  GURUHLAR
// ═══════════════════════════════════════════════════════════════════

export interface MahallaWithDistrict {
  id: string;
  name: string;
  district: Ref;
}

export interface TelegramGroup {
  chatId: string;
  type: string;
  title: string;
  username: string | null;
  status: string;
  /** Bot hali guruh ichidami. */
  isPresent: boolean;
  canPostMessages: boolean;
  /** ⚠️ KUZATUVGA ROZILIK — eng sezgir belgi. */
  isOfficial: boolean;
  officialAt: string | null;
  officialBy: PersonRef | null;
  /**
   * ⚠️ `isOfficial` DAN ALOHIDA: qalqon aholini himoya qiladi
   * (zararli fayl/havolani o'chiradi), `isOfficial` esa
   * yozishmani O'QISHGA rozilik. Ikkisi bog'liq emas.
   */
  guardEnabled: boolean;
  guardAt: string | null;
  /**
   * ⚠️ QALQONNING HAQIQIY SHARTI. `guardEnabled` — ma'muriyat
   * XOHISHI, bu esa Telegram RUXSATI: bot guruhda administrator
   * bo'lmasa yoki unga "Xabarlarni o'chirish" huquqi berilmagan
   * bo'lsa, qalqon yoqilgan bo'lsa ham HECH NARSA o'chira olmaydi.
   * Telegram o'shanda `400: message can't be deleted` deb
   * qaytaradi va bot guruhga ogohlantirish YOZMAYDI — ya'ni buni
   * faqat shu maydon ko'rsatadi.
   */
  canDeleteMessages: boolean;
  canPinMessages?: boolean;
  /**
   * CHAT KANALMI — SERVER HAL QILADI.
   *
   * ⚠️ KANALDA QALQON UMUMAN ISHLAMAYDI: zararli kontentni o'sha
   * kanalning O'Z admini yozadi, ya'ni o'chiriladigan begona xabar
   * yo'q. Shuning uchun panel kanal qatorida qalqon tugmasini ham,
   * "bot o'chira olmaydi" ogohlantirishini ham KO'RSATMAYDI —
   * ikkisi ham tuzatib bo'lmaydigan vazifa berardi.
   *
   * ⚠️ `type` DAN QAYTA HISOBLANMAYDI: shart panelda o'nlab joyda
   * kerak va har joyda `type === "channel"` deb yozilsa, bittasi
   * albatta unutilardi.
   */
  isChannel: boolean;
  /** ⚠️ `null` — "hali o'qilmagan", `0` dan BOSHQA narsa. */
  memberCount: number | null;
  memberCountAt: string | null;
  /** ⚠️ `null` = hali biriktirilmagan. Bu NORMAL holat. */
  mahalla: MahallaWithDistrict | null;
  joinedAt: string;
  leftAt: string | null;
  /** Navbatda turgan, hali tahlil qilinmagan xabarlar. */
  pendingMessages: number;
  newSignals: number;
}

export interface GroupStats {
  total: number;
  official: number;
  /**
   * REYESTRDAGI KANALLAR — QALQON SANOQCHILARIDAN TASHQARIDA.
   *
   * ⚠️ `total` DAN AYIRILMAYDI: reyestr bitta va "jami 120 chat"
   * degan son to'g'ri. Lekin `guarded` va `guardBlind` faqat
   * guruhlarni oladi — son aytilmasa, ma'muriyat "120 dan 40
   * tasida qalqon" degan raqamni ko'rib, qolgan 80 tasini yoqishga
   * urinib yurardi.
   */
  channels: number;
  unassigned: number;
  pendingMessages: number;
  /** Qalqon yoqilgan guruhlar soni. */
  guarded: number;
  /**
   * ⚠️ QALQON YOQILGAN, LEKIN BOT O'CHIRA OLMAYDI — eng xavfli
   * holat: ma'muriyat himoya bor deb o'ylaydi, amalda esa yo'q.
   *
   * ⚠️ KANALLAR HISOBGA OLINMAYDI: u yerda qalqon umuman ishga
   * tushmaydi, ya'ni "o'chirish huquqi yo'q" degan ogohlantirishni
   * TUZATIB BO'LMASDI va u panelda abadiy turardi.
   */
  guardBlind: number;
  /**
   * GURUHLARDAGI A'ZOLAR YIG'INDISI (kanallar BUNDAN TASHQARI).
   *
   * ⚠️ BOTDAGI FUQAROLAR SONI BILAN QO'SHILMAYDI: guruhdagi odam
   * botga yozmagan bo'lishi mumkin va teskarisi ham — qo'shilsa,
   * bir odam ikki marta sanalardi.
   */
  groupMembers: number;
  /**
   * KANAL OBUNACHILARI — GURUH A'ZOLARIDAN ALOHIDA SON.
   *
   * ⚠️ QO'SHILMAYDI, CHUNKI BIR ODAM IKKALASIDA HAM BO'LADI: MFY
   * ning guruhi ham, kanali ham bo'lsa, o'sha mahalla aholisi
   * odatda ikkalasiga a'zo. Qo'shilsa, "auditoriya 2 400 kishi"
   * degan son haqiqiydan ikki barobar katta chiqardi.
   *
   * ⚠️ SO'Z HAM BOSHQA: guruhda "a'zo", kanalda "obunachi".
   */
  channelMembers: number;
}

/**
 * OMMAVIY AMALNING QAMROVI — ekrandagi FILTR.
 *
 * ⚠️ `page`/`limit` YO'Q va bu ataylab: amal butun filtr
 * natijasiga tegishli, ko'rinib turgan sahifaga emas. Sahifa
 * yuborilsa, "hammasiga" degan va'da buzilardi.
 *
 * ⚠️ `chatId` RO'YXATI HAM YO'Q: ro'yxat sahifalangan va panel
 * faqat 50 tasini biladi. Id ro'yxati yuborilsa, "hammasiga
 * yoqdim" degan odam aslida birinchi sahifani yoqqan bo'lardi va
 * buni HECH NARSA ko'rsatmasdi.
 *
 * ⚠️ NIMA UCHUN `shared` DA: bu shakl IKKI feature'da ishlatiladi —
 * `groups` (kuzatuv) va `security` (qalqon). Ikkisi panelning AYNI
 * ro'yxati ustida ishlaydi, lekin feature'lar bir-birini import
 * QILMAYDI (FSD qatlam qoidasi: import faqat pastga).
 */
export interface BulkGroupInput {
  filterIsOfficial?: boolean;
  /**
   * ⚠️ TUMAN FILTRI HAM UZATILADI: ommaviy amalning qamrovi —
   * EKRANDAGI filtr natijasi. Bu maydon tushib qolsa, operator bitta
   * tumanni ko'rib turib, amalni BUTUN VILOYATGA bajarardi.
   */
  filterDistrictId?: string;
  filterMahallaId?: string;
  filterUnassigned?: boolean;
  filterSearch?: string;
  /** Chat turi filtri — kanalda qalqon yo'q (`labels.ts`). */
  filterChatType?: "group" | "channel";
  /** Tasdiqlash oynasida ko'rsatilgan guruhlar soni. */
  expectedCount: number;
}

/**
 * ⚠️ `skippedNoMahalla` va `purgedMessages` IXTIYORIY: ular faqat
 * KUZATUV amalida bo'ladi. Qalqon MFY dan mustaqil (hududsiz
 * guruhdagi odamni ham himoya qilish mumkin) va navbat tozalash
 * ham unga tegishli emas.
 */
export interface BulkResult {
  changed: number;
  unchanged: number;
  matched: number;
  skippedNoMahalla?: number;
  purgedMessages?: number;
  /**
   * OMMAVIY QALQONDA O'TKAZIB YUBORILGAN KANALLAR.
   *
   * ⚠️ JIM O'TKAZILMAYDI: filtrda kanal turgani uchun amal
   * to'xtamaydi (qolgan 40 guruhga qalqon yoqmay qo'yish
   * operatorni boshi berk ko'chaga olib borardi), lekin soni
   * AYTILADI — aks holda "50 ta tanlagandim, 47 tasiga tushdi"
   * degan farq tushuntirilmagan qolardi.
   */
  skippedChannels?: number;
}

// ═══════════════════════════════════════════════════════════════════
//  XAVFSIZLIK
// ═══════════════════════════════════════════════════════════════════

/**
 * ⚠️ `SecurityEvent` — `Signal` EMAS. Signal AI taxmini va u odam
 * qaroriga muhtoj; bu yerda esa qoida qat'iy va bot ALLAQACHON
 * harakat qilgan. Shuning uchun kartada "biriktirish" tugmasi yo'q.
 */
export type ThreatKind =
  | "apk_file"
  | "unknown_file"
  | "suspicious_url"
  | "shortened_url"
  | "masked_url"
  | "scam_text";

export type ThreatAction = "deleted" | "detected" | "delete_failed";

export interface SecurityEvent {
  id: string;
  chatId: string;
  messageId: string | null;

  kind: ThreatKind;
  action: ThreatAction;

  senderTgId: string | null;
  senderName: string | null;
  senderUsername: string | null;

  fileName: string | null;
  fileMime: string | null;
  fileSize: number | null;
  fileUniqueId: string | null;

  url: string | null;
  urlHost: string | null;

  /** Qoida kaliti (`installer_extension:apk`). */
  reason: string;

  /** ⚠️ Xabar o'chirilgan — matn faqat shu yerda qoladi. */
  messageText: string | null;
  errorMessage: string | null;

  sentAt: string | null;
  createdAt: string;

  /**
   * XODIM "NOTO'G'RI O'CHIRILDI" DEB BELGILAGAN.
   *
   * ⚠️ YOZUV O'CHIRILMAYDI, BELGILANADI: `security_events` —
   * append-only (doktrina) va noto'g'ri o'chirishlar ro'yxati
   * qoidani tuzatish uchun YAGONA manba. Tozalansa, o'sha dalil
   * yo'q bo'lardi.
   */
  isFalsePositive: boolean;
  reviewedBy: string | null;
  reviewedAt: string | null;

  group: {
    chatId: string;
    title: string;
    username: string | null;
    guardEnabled: boolean;
    mahalla: MahallaWithDistrict | null;
  };
}

export interface SecurityStats {
  total: number;
  deleted: number;
  /** ⚠️ O'chirilmagan — bot admin emas yoki Telegram rad etdi. */
  failed: number;
  last24h: number;
  byKind: Partial<Record<ThreatKind, number>>;
  guardedGroups: number;
  totalGroups: number;
  /**
   * ⚠️ QALQON YOQILGAN, LEKIN BOT O'CHIRA OLMAYDI — eng xavfli
   * holat: panelda "yoqilgan" bo'lib ko'rinadi, amalda esa hech
   * narsa o'chirilmaydi va bot guruhga ogohlantirish ham yozmaydi.
   */
  blindGroups: number;
  /**
   * NOTO'G'RI O'CHIRISHLAR — QOIDA SIFATINING YAGONA O'LCHOVI.
   *
   * ⚠️ O'SMAYOTGAN BO'LSA qoida aniq ishlayapti; o'syotgan
   * bo'lsa ro'yxatni ko'rib chiqish kerak. Usiz "oddiy
   * havolalar ham bloklanyapti" degan shikoyatni raqam bilan
   * tekshirib bo'lmasdi.
   */
  falsePositives: number;
  /**
   * KANALLAR — QALQON SANOQCHILARIDAN TASHQARIDA.
   *
   * ⚠️ `totalGroups` GA QO'SHILMAYDI: kanalda qalqon ishlamaydi,
   * ya'ni u "himoyalanmagan guruh" emas — "himoya tegishli
   * bo'lmagan chat". Qo'shilsa, "40/120" degan son hech qachon
   * to'lmasdi.
   */
  channels: number;
}

// ═══════════════════════════════════════════════════════════════════
//  SIGNALLAR
// ═══════════════════════════════════════════════════════════════════

export interface SignalSibling {
  id: string;
  status: SignalStatus;
  isDuplicate: boolean;
  categoryId: string | null;
  categoryName: string | null;
  issue: {
    id: string;
    publicNo: string;
    status: IssueStatus;
    groupReplySentAt: string | null;
  } | null;
}

export interface UtilityReport {id:string;text:string;sentAt:string}
export interface UtilityMass {messages:number;people:number;first:string;last:string;preview?:UtilityReport[]}
export interface Signal {
  mass?:UtilityMass|null;
  groupKey?: string | null;
  isDuplicate?: boolean;
  siblings?: SignalSibling[];
  id: string;
  kind: SignalKind;
  severity: SignalSeverity;
  /** ⚠️ XABARNING O'Z MATNI — AI yozgan xulosa EMAS. */
  summary: string;
  status: SignalStatus;

  /**
   * AI TAXMIN QILGAN YO'NALISH — `null` BO'LISHI MUMKIN.
   *
   * ⚠️ `Issue.category` BILAN BIR XIL EMAS: bu TAXMIN, u esa odam
   * tasdiqlagan fakt. Biriktirish oynasida taxmin oldindan
   * tanlangan holda ko'rsatiladi, lekin qarorni ODAM qiladi.
   *
   * ⚠️ `null` — "aniqlanmadi", "Boshqa" EMAS. Panel ikkisini
   * AJRATIB ko'rsatadi.
   */
  category: {
    id: string;
    name: string;
    /** Ota yo'nalish — "Kommunal xizmatlar → Ichimlik suvi". */
    parentName: string | null;
    color: string | null;
  } | null;

  senderTgId?: string | null;
  senderName: string | null;
  senderUsername?: string | null;
  senderPhone?: string | null;
  originalText?: string | null;
  sentAt: string | null;
  /** AI nechta xabarni ko'rib shu xulosaga kelgan. */
  messageCount: number;
  model: string | null;
  createdAt: string;

  group: {
    chatId: string;
    title: string;
    username?: string | null;
    mahalla: MahallaWithDistrict | null;
  };

  /** `null` — yopiq guruh va `-100` prefiksi yo'q. */
  messageLink: string | null;

  issue: { id: string; publicNo: string; status: IssueStatus } | null;
  attachedBy: PersonRef | null;
  attachedAt: string | null;
  dismissedBy: PersonRef | null;
  dismissedAt: string | null;
  dismissedReason: string | null;
  dismissReason?: string | null;
  dismissRequestedBy?: PersonRef | null;
  dismissRequestedAt?: string | null;
  dismissReviewedBy?: PersonRef | null;
  dismissReviewedAt?: string | null;
  dismissReviewNote?: string | null;
  suggestedCategoryId?: string | null;
  suggestedCategory?: {
    id: string;
    name?: string;
    nameUz: string;
    color?: string | null;
    icon?: string | null;
  } | null;
}

export interface SignalCounts {
  new: number;
  attached: number;
  dismissed: number;
  dismiss_pending?: number;
  highNew: number;
  newCount?: number;
  highSeverity?: number;
  dismissPending?: number;
}
export type SignalStats = SignalCounts;

export interface AnalysisSummary {
  analyzed: number;
  signals: number;
  groups: number;
  /** AI yiqilgan guruhlar — keyin qayta ko'riladi. */
  failedGroups: number;
  pending: number;
  /**
   * Shovqin filtri to'sgan signallar.
   *
   * ⚠️ OPERATORGA KO'RSATILADI: filtr jim ishlasa, u juda qattiq
   * bo'lib ketganini hech kim sezmasdi.
   */
  filtered: number;
  /** Takror deb avvalgi signalga qo'shilganlar (qamrovi oshdi). */
  merged: number;
  /** AI o'chirilgan yoki kalit yo'q. */
  skipped: boolean;
}

export interface SignalJobStatus {
  aiEnabled: boolean;
  model: string;
  isRunning: boolean;
  lastRunAt: string | null;
  lastResult: AnalysisSummary | null;
}

// ═══════════════════════════════════════════════════════════════════
//  MUAMMOLAR
// ═══════════════════════════════════════════════════════════════════

export interface IssueCategory {
  id: string;
  name: string;
  color: string | null;
  description: string | null;
  /** Belgi KALITI (`category-icons.ts`) — ilovada ko'rinadi. */
  icon: string | null;
  slaHours: number;
  orgName: string | null;
  sortOrder: number;
  isActive: boolean;
  issueCount: number;
  /**
   * ── KICHIK YO'NALISH (ota-bola) ───────────────────────
   *
   * ⚠️ `null` — bu ASOSIY yo'nalish. Daraxt ATIGI IKKI DARAJA:
   * bolaning bolasi bo'lmaydi (server tekshiradi).
   *
   * ⚠️ ICHIDA BOLALARI BOR YO'NALISH TANLANMAYDI: fuqaro
   * "Kommunal xizmatlar" ni tanlab qo'ysa, bo'linishning ma'nosi
   * yo'qolardi — hisobotda yana bitta katta uyum paydo bo'lardi.
   */
  parentId: string | null;
  childCount: number;
}

/** Ilovadan kelgan murojaat muallifi — FUQARO (xodim emas). */
export interface CitizenRef {
  id: string;
  name: string;
}

export interface IssueListItem {
  signalId?:string;
  mass?:UtilityMass|null;
  operatorTask?:"transfer"|"recheck"|null;
  id: string;
  publicNo: string;
  title: string;
  status: IssueStatus;
  priority: IssuePriority;
  source: IssueSource;
  channel?: IssueChannel;
  category: { id: string; name: string; color: string | null };
  mahalla: MahallaWithDistrict | null;
  assignee: PersonRef | null;
  author: PersonRef | null;
  /** ⚠️ `source==="mobile"` da muallif shu (xodim emas). */
  citizen: CitizenRef | null;
  dueAt: string | null;
  /** ⚠️ MUDDAT — MO'LJAL, majburiyat emas. Faqat ajratib ko'rsatiladi. */
  isOverdue: boolean;
  commentCount: number;
  /**
   * SHU MUROJAATGA ULANGAN TAKRORIYLAR SONI.
   *
   * ⚠️ OMMAVIY HODISA BELGISI: transformator o'chganda 20 kishi
   * "svet yo'q" deb yozadi va ularning hammasi ALOHIDA murojaat
   * bo'lib navbatga tushardi. Bu son "bu bitta hodisa" deb
   * aytadi.
   */
  duplicateCount: number;
  /** ⚠️ `true` — bu murojaatning O'ZI boshqasiga ulangan. */
  isDuplicate: boolean;
  duplicateOfId: string | null;
  /**
   * TIZIM "BU MUROJAATMI?" DEB SHUBHA QILGAN.
   *
   * ⚠️ FAQAT BELGI, RAD ETISH EMAS: murojaat baribir
   * yaratilgan va fuqaro "qabul qilindi" degan javobni olgan.
   * Avtomatik rad etish xato bo'lsa, HAQIQIY muammo jimgina
   * yo'qolardi.
   */
  isSuspicious: boolean;
  suspicionReason: string | null;
  replyDraft?: string | null;
  replyReviewReason?: string | null;
  rejectPending?: boolean;
  rejectRequestReason?: string | null;
  rejectRequestedAt?: string | null;
  rejectRequestedBy?: PersonRef | null;
  body?: string;
  attachmentCount?: number;
  photoCount?: number;
  videoCount?: number;
  occurredAt?: string | null;
  sourceMeta?: Record<string, unknown> | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface IssueComment {
  delivery?:string|null;
  replyToId?:string|null;
  id: string;
  body: string;
  /** ⚠️ `true` bo'lsa izoh botdagi/fuqarodagi MUALLIFGA ham ketgan. */
  isPublic: boolean;
  createdAt: string;
  /** Xodim yozgan bo'lsa to'ladi. */
  user: PersonRef | null;
  /** Fuqaro yozgan "qo'shimcha" bo'lsa to'ladi. */
  citizen: PersonRef | null;
}

export interface IssueAttachment {
  id: string;
  kind: "photo" | "video";
  /** `/uploads/...` — to'liq manzilga `fileUrl()` orqali aylanadi. */
  path: string;
  mimeType: string;
  size: number;
  originalName?: string | null;
}

export interface IssueDetail {
  mass?:UtilityMass|null;
  operatorTask?:"transfer"|"recheck"|null;
  operatorReason?:string|null;
  operatorTargetId?:string|null;
  id: string;
  publicNo: string;
  title: string;
  body: string;
  status: IssueStatus;
  priority: IssuePriority;
  source: IssueSource;
  channel?: IssueChannel;
  category: { id: string; name: string; color: string | null; icon: string | null };
  mahalla:
    | (MahallaWithDistrict & { chairmanName: string | null; chairmanPhone: string | null })
    | null;
  assignee: PersonRef | null;
  author: PersonRef | null;
  /** ⚠️ `source==="mobile"` da muallif shu (telefon, username bilan). */
  citizen: (PersonRef & { username: string | null; phone: string | null; telegramId: string }) | null;
  reviewer: PersonRef | null;
  /** Mobil murojaatda: xaritadagi nuqta, manzil, bayroqlar, dalil fayllari. */
  lat: number | null;
  lng: number | null;
  address: string | null;
  isHazard: boolean;
  isLongStanding: boolean;
  isRepeatAppeal: boolean;
  occurredAt: string | null;
  attachments: IssueAttachment[];
  /** Manba haqida barcha ma'lumot — shakli manbaga qarab BOSHQA
   * (`sourceMeta.ai` — imzolangan AI taklifi; `sourceMeta.flags`). */
  sourceMeta: Record<string, unknown> | null;
  signal: {
    id: string;
    kind: SignalKind;
    severity: SignalSeverity;
    senderTgId?: string | null;
    senderName: string | null;
    senderUsername?: string | null;
    senderPhone?: string | null;
    originalText?: string | null;
    sentAt: string | null;
  } | null;
  dueAt: string | null;
  /**
   * MUDDAT QAYERDAN KELDI — `category` | `rule` | `manual` | `ai`.
   *
   * ⚠️ "Muddat qanday belgilanyapti?" degan savolga javob. Avval
   * panelda faqat sana turardi va xodim uni "tizim o'ylab topgan" deb
   * qabul qilardi — kech qolganda ham sababini izlamasdi.
   *
   * ⚠️ TANILMAGAN QIYMAT KALIT KO'RINISHIDA chiqadi: server yangi
   * manba qo'shsa, panel yiqilmasligi kerak.
   */
  dueSource: string | null;
  resolution: string | null;
  reviewedAt: string | null;
  comments: IssueComment[];
  /**
   * ⚠️ SHU MUROJAATGA ULANGAN TAKRORIYLAR: ular bilan BIRGA
   * yopiladi (`issues.service.ts#closeDuplicates`) va har biriga
   * javob ALOHIDA yetadi — ya'ni 20 kishiga 20 marta qo'lda
   * javob yozish kerak emas.
   */
  duplicates: Array<{
    id: string;
    publicNo: string;
    createdAt: string;
    citizen: { firstName: string; lastName: string | null } | null;
  }>;
  /** ⚠️ `null` emas bo'lsa — bu murojaat ASOSIY emas, takroriy. */
  duplicateOf: { id: string; publicNo: string; title: string } | null;
  isSuspicious: boolean;
  suspicionReason: string | null;
  replyDraft?: string | null;
  replyReviewReason?: string | null;
  rejectPending?: boolean;
  rejectRequestReason?: string | null;
  rejectRequestedBy?: string | null;
  rejectRequestedAt?: string | null;
  rejectReviewedBy?: string | null;
  rejectReviewedAt?: string | null;
  rejectReviewNote?: string | null;
  rejectRequestedUser?: PersonRef | null;
  rejectReviewedUser?: PersonRef | null;
  signalGroupKey?: string | null;
  groupReplySentAt?: string | null;
  siblingIssues?: Array<{
    id: string;
    publicNo: string;
    status: IssueStatus;
    categoryName: string;
    organizationName: string;
    resolvedAt: string | null;
    groupReplySentAt: string | null;
  }>;
  openSiblingSignals?: Array<{
    id: string;
    status: SignalStatus;
    categoryName: string | null;
  }>;
  createdAt: string;
}

export interface IssueStats {
  dueSoon?: number;
  replyPending?: number;
  new: number;
  in_progress: number;
  resolved: number;
  rejected: number;
  total?: number;
  open: number;
  overdue: number;
  resolveRate?: number;
  unmapped?: number;
  unassignedMahalla: number;
  rejectPending?: number;
}

// ═══════════════════════════════════════════════════════════════════
//  XODIMLAR
// ═══════════════════════════════════════════════════════════════════

export interface StaffUser {
  id: string;
  username: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: UserRole;
  scopeKind: ScopeKind;
  telegramId: string | null;
  permissions: string[];
  isActive: boolean;
  isArchived: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  district: Ref | null;
  _count: { assignedIssues: number };
}

export interface PermissionDef {
  key: string;
  label: string;
  hint?: string;
}

export interface PermissionGroup {
  key: string;
  label: string;
  items: PermissionDef[];
}

export interface PermissionCatalog {
  groups: PermissionGroup[];
  roleDefaults: Record<string, string[]>;
}

// ═══════════════════════════════════════════════════════════════════
//  HISOBOT
// ═══════════════════════════════════════════════════════════════════

/**
 * QAMROV — BITTA TUMAN QATORI.
 *
 * ⚠️ UCH HOLAT UCH USTUNDA va ular BIR-BIRIGA QO'SHILMAYDI: har
 * biri BOSHQA choraga olib boradi (botni qo'shish / admin huquqi
 * so'rash / huquqlarni to'g'rilash). Bitta "qamrov 60%" degan son
 * ma'muriyatga nima qilishni aytmasdi.
 */
export interface CoverageRow {
  districtId: string;
  districtName: string;
  /** Tumandagi arxivlanmagan MFY lar soni. */
  mahallaTotal: number;
  /** Kamida bitta guruhida bot BOR MFY lar. */
  covered: number;
  /**
   * ⚠️ BOT UMUMAN KIRMAGAN: guruh reyestrda yo'q, yoki bor-u bot
   * undan chiqarib tashlangan. Ikkisi uchun chora AYNI — raisga
   * murojaat qilib, botni qo'shish.
   */
  notAttached: number;
  /**
   * ⚠️ BOT BOR, ADMIN EMAS: kuzatuv ISHLAYDI (xabarlarni
   * o'qiydi), lekin zararli xabarni o'chira olmaydi. Chora boshqa:
   * guruhni qayta qo'shish emas, mavjud botga huquq berish.
   */
  notAdmin: number;
  /**
   * ⚠️ ADMIN, LEKIN O'CHIRISH HUQUQI YO'Q — eng jim holat:
   * Telegram'da admin huquqlari ALOHIDA belgilanadi va panelda bot
   * admin bo'lib ko'rinadi, qalqon esa ishlamaydi.
   */
  adminNoDelete: number;
  /**
   * QOPLANGAN, LEKIN FAQAT KANAL BILAN.
   *
   * ⚠️ `covered` NING BIR BO'LAGI, UNGA QO'SHIMCHA EMAS: bu MFY lar
   * kuzatuvda (postlari o'qiladi, signal chiqadi), lekin qalqon
   * ustunlari ularga tegishli emas — kanalda o'chiriladigan begona
   * xabar yo'q.
   *
   * ⚠️ USTUN KO'RSATILADI: usiz "qoplangan 50, admin emas 10,
   * o'chirish yo'q 5" sonlari qo'shilmay qolgani tushunarsiz
   * bo'lardi.
   */
  channelOnly: number;
  canPinCount?: number;
  /** ⚠️ MFY si yo'q tumanda `null`, `0` EMAS. */
  coverageRate: number | null;
}

/**
 * MFY DARAJASIDAGI QATOR — "QAYSI BIRI ULANDI".
 *
 * ⚠️ TUMAN KESIMI "NECHTASI" GA JAVOB BERADI, BU "QAYSI BIRI" GA:
 * "42 MFY dan 30 tasi qoplangan" degan qator xodimga ISHLASH uchun
 * yetmaydi — raisga qo'ng'iroq qilish kerak bo'lgan mahallaning
 * NOMI o'sha ro'yxatda.
 */
export interface CoverageChatDetail {
  chatId: string;
  title: string;
  status: string;
  canDeleteMessages: boolean;
  canPinMessages?: boolean;
  guardEnabled: boolean;
  memberCount: number | null;
  isChannel: boolean;
}

export interface UnassignedCoverageGroup {
  chatId: string;
  title: string;
  username: string | null;
  type: string;
  status: string;
  memberCount: number | null;
  isOfficial: boolean;
  guardEnabled: boolean;
  canDeleteMessages: boolean;
  joinedAt: string;
}

export interface MahallaCoverageRow {
  districtId: string;
  districtName: string;
  mahallaName: string;
  /** Bot kamida bitta chatda ichkarida. */
  connected: boolean;
  /**
   * ⚠️ "ULANMAGAN" QATORDA HAM TO'LADI: guruh reyestrda bor-u bot
   * undan chiqarib yuborilganmi degan savolga javob shu yerda
   * (chora ham boshqa: guruh ochish emas, botni qaytarish).
   */
  chats: string[];
  chatDetails?: CoverageChatDetail[];
  /**
   * ⚠️ KANAL VA BOTSIZ MFY UCHUN `null`: u yerda o'chiriladigan
   * begona xabar yo'q va "admin emas" yorlig'i TUZATIB
   * BO'LMAYDIGAN vazifa bo'lardi.
   */
  guard: "ok" | "not-admin" | "no-delete" | null;
}

/** Tuman bo'yicha guruhlangan MFY kesimi. */
export interface MahallaCoverageGroup {
  districtName: string;
  rows: MahallaCoverageRow[];
}

export interface CoverageReport {
  districts: CoverageRow[];
  /**
   * ⚠️ TUMAN KESIMIDA KO'RSATILMAYDI va ko'rsatib ham bo'lmaydi:
   * bu guruhlarning qaysi tumanga tegishli ekani NOMA'LUM — aynan
   * shuning uchun ular biriktirilmagan.
   */
  unassignedGroups: number;
  totals: {
    mahallaTotal: number;
    covered: number;
    notAttached: number;
    notAdmin: number;
    adminNoDelete: number;
    channelOnly: number;
    canPinCount?: number;
    coverageRate: number | null;
  };
}

export interface CategoryReportRow {
  categoryId: string;
  name: string;
  /** Ota yo'nalish nomi — "Kommunal xizmatlar → Ichimlik suvi". */
  parentName: string | null;
  color: string | null;
  icon: string | null;
  count: number;
  /**
   * MUDDATI O'TGAN VA HALI YOPILMAGANLARI.
   *
   * ⚠️ JAMI BILAN BIRGA KERAK: "400 ta murojaat" degan son
   * yo'nalish yomon ishlayotganini aytmaydi — "400 tadan 120
   * tasi muddatdan o'tgan" esa aytadi.
   */
  overdue: number;
}

export interface DailyPoint {
  date: string;
  total: number;
  resolved: number;
  /**
   * ⚠️ O'SHA KUNI KELGAN, HOZIR KECHIKKANLARI: sana — murojaat
   * KELGAN kun, muddati o'tgan kun emas. Ikki xil sana bitta
   * grafikda aralashsa, uchinchi chiziq qolgan ikkitasidan
   * surilib ketardi.
   */
  overdue: number;
}

// ═══════════════════════════════════════════════════════════════════
//  SOZLAMA
// ═══════════════════════════════════════════════════════════════════

export interface Settings {
  id: string;
  orgName: string;
  aiEnabled: boolean;
  aiIntervalMinutes: number;
  aiMaxMessagesPerRun: number;
  messageRetentionHours: number;
  alertChatIds: string[];
  alertMinSeverity: SignalSeverity;

  /** ── XAVFSIZLIK QALQONI ─────────────────────────────────────── */
  guardDeleteFiles: boolean;
  guardDeleteUrls: boolean;
  /** ⚠️ Faqat domen (`evil.com`), to'liq havola EMAS. */
  guardBlockedHosts: string[];
  /** ⚠️ Qora ro'yxatdan USTUN turadi. */
  guardAllowedHosts: string[];

  /** ── MINI APP (FUQARO MUROJAATLARI) ─────────────────────────── */
  /** ⚠️ `0` — cheksiz. Chegara — BLOK EMAS, sekinlatish. */
  mobileDailyLimit: number;
  mobileMaxAttachments: number;
  /**
   * TELEFON RAQAMI MAJBURIYMI (murojaat yuborishda).
   *
   * ⚠️ O'CHIRISH — JIDDIY QADAM: telefonsiz murojaatda xodim
   * odamga bog'lana olmaydi (Telegram ismi ixtiyoriy, hudud esa
   * ko'rsatilmagan bo'lishi mumkin) va murojaat navbatda turib
   * qoladi.
   */
  requirePhone: boolean;

  updatedAt: string;
  updatedBy: string | null;
}

// ═══════════════════════════════════════════════════════════════════
//  FUQARO VA YANGILIK (MINI APP)
// ═══════════════════════════════════════════════════════════════════

/**
 * TUMAN KESIMI — XARITA UCHUN.
 *
 * ⚠️ UCH OQIM ALOHIDA MAYDON: `issues`, `signals`, `security` bir
 * songa QO'SHILMAYDI — muammo rasmiy fakt, signal AI taxmini,
 * xavfsizlik hodisasi esa qat'iy qoida natijasi. Qo'shilsa,
 * xaritadagi rang nimani bildirishini aytib bo'lmasdi.
 */
export interface DistrictMapRow {
  id: string;
  code: string;
  name: string;
  isArchived: boolean;

  issues: number;
  open: number;
  inProgress: number;
  resolved: number;
  rejected: number;
  overdue: number;

  signals: number;
  signalsNew: number;
  signalsHigh: number;

  security: number;

  avgResolutionHours: number | null;
  resolutionRate: number | null;
}

/** Tumansiz (MFY biriktirilmagan) yozuvlar — xaritada bo'yalmaydi. */
export type DistrictMapTotals = Omit<
  DistrictMapRow,
  "id" | "code" | "name" | "isArchived"
>;

export interface DistrictMapResponse {
  /** `true` — kategoriya filtri yoqilgan, signal/xavfsizlik 0 qaytgan. */
  categoryFiltered: boolean;
  districts: DistrictMapRow[];
  unassigned: DistrictMapTotals;
}

export interface CitizenListItem {
  id: string;
  telegramId: string;
  name: string;
  username: string | null;
  phone: string | null;
  photoUrl: string | null;
  districtName: string | null;
  points: number;
  appeals: number;
  isBlocked: boolean;
  blockReason: string | null;
  createdAt: string;
}

/**
 * REYTING QATORI.
 *
 * ⚠️ `rank` SERVERDAN KELADI, ro'yxat indeksidan HISOBLANMAYDI:
 * tartib `points desc` bo'yicha serverda chiqadi va mijozda qayta
 * raqamlash filtr/saralash o'zgarganda yolg'on o'rin ko'rsatardi.
 */
export interface RatingRow {
  rank: number;
  id: string;
  name: string;
  username: string | null;
  photoUrl: string | null;
  points: number;
  appeals: number;
  districtName: string | null;
  createdAt: string;
}

export interface RatingResponse {
  items: RatingRow[];
  /** Bali 0 dan katta, bloklanmagan fuqarolar soni (TOP emas, JAMI). */
  totalActive: number;
  totalPoints: number;
}

export interface CitizenDetail {
  id: string;
  telegramId: string;
  name: string;
  username: string | null;
  phone: string | null;
  photoUrl: string | null;
  languageCode: string;
  districtName: string | null;
  mahallaName: string | null;
  points: number;
  isBlocked: boolean;
  blockReason: string | null;
  createdAt: string;
  stats: { total: number; open: number; resolved: number };
}

// ── MOBIL ANALITIKA VA XARITA ──────────────────────────────────────

export interface MobileReport {
  total: number;
  status: Record<IssueStatus, number>;
  open: number;
  overdue: number;
  resolutionRate: number | null;
  avgResponseHours: number | null;
  slaOnTimeRate: number | null;
  /**
   * ⚠️ "OBUNACHI" DEGAN BITTA SON YO'Q — uchta alohida sanoq:
   *   total    — ro'yxatdan o'tganlar (bot + ilova)
   *   telegram — Telegram orqali XABAR YUBORSA BO'LADIGANLAR
   *   recent   — oxirgi 30 kunda ishlatganlar
   *
   * ⚠️ `telegram` ≠ `total`: Google bilan kirgan fuqaroda `telegramId`
   * yo'q va unga tarqatma bormaydi.
   */
  citizens: {
    total: number;
    active: number;
    blocked: number;
    telegram: number;
    recent: number;
  };
  categories: {
    id: string;
    name: string;
    color: string | null;
    icon: string | null;
    count: number;
  }[];
  topCitizens: { id: string; name: string; points: number; appeals: number }[];
}

export interface MapIssue {
  id: string;
  publicNo: string;
  title: string;
  lat: number;
  lng: number;
  status: IssueStatus;
  source: IssueSource;
  createdAt: string;
  category: { id: string; name: string; color: string | null; icon: string | null };
  /**
   * ⚠️ O'RNI TAXMINIY: murojaatning o'z koordinatasi YO'Q va u
   * `includeNoLocation` bilan so'ralganda o'z MFY si markazi
   * atrofiga qo'yilgan (`reports.service.ts#mapPoints`).
   *
   * ⚠️ PANEL BUNI KO'RSATISHI SHART (`leaflet-map.tsx#dot` — ichi
   * bo'sh halqa): aniq koordinata bilan taxminiy o'rinni bir xil
   * nuqta qilib chizish xaritaga yolg'on aniqlik berardi — operator
   * uni ko'chagacha aniq deb o'qirdi.
   */
  isApproximate: boolean;
}

/**
 * E'LONGA QO'SHILGAN FAYL.
 *
 * ⚠️ `coverUrl` NING O'RNINI BOSMAYDI: muqova — ro'yxatdagi BITTA
 * surat, media esa e'lon ICHIDAGI galereya. Bittasini ikkinchisiga
 * aylantirsak, eski e'lonlarning ro'yxatdagi ko'rinishi buzilardi.
 */
export interface AnnouncementMedia {
  id: string;
  kind: "photo" | "video";
  url: string;
  mimeType: string;
  size: number;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  coverUrl: string | null;
  isPinned: boolean;
  districtId: string | null;
  districtName: string | null;
  publishedAt: string | null;
  /**
   * ⚠️ `publishedAt` DAN ALOHIDA: biri O'TMISH ("qachon chiqdi"),
   * ikkinchisi KELAJAK ("qachon chiqadi"). Nashr etilgandan keyin
   * server uni TOZALAYDI, ya'ni ikkisi bir vaqtda to'la bo'lmaydi.
   */
  scheduledAt: string | null;
  viewCount: number;
  createdAt: string;
  media: AnnouncementMedia[];
}

// ════════════════════════════════════════════════════════════════════
//  IJROCHI QOIDALARI — TUMAN × YO'NALISH → XODIM
// ════════════════════════════════════════════════════════════════════

export interface AssignmentRule {
  id: string;
  categoryId: string;
  category: { id: string; name: string; icon: string | null; slaHours: number };
  /** ⚠️ `null` — yo'nalishning umumiy SLA'si ishlatiladi. */
  slaHours: number | null;
  user: PersonRef & { isActive: boolean; isArchived: boolean };
  /**
   * ⚠️ QOIDA BOR, LEKIN ISHLAMAYDI: xodim arxivlangan yoki
   * o'chirilgan. Yashirilsa, ma'muriyat "ijrochi belgilangan" deb
   * o'ylab yuraverardi.
   */
  isBroken: boolean;
}

/**
 * ⚠️ AVVAL BU `MahallaRules` EDI: qoida MFY darajasida turardi va
 * 878 MFY × 22 yo'nalish ≈ 19 000 katakcha hech qachon
 * to'ldirilmasdi — to'ldirilmagani esa avtomatik taqsimotni
 * JIMGINA o'chirardi. Serverdagi `assignment-rules.service.ts`
 * izohiga qarang.
 */
export interface DistrictRules {
  id: string;
  name: string;
  rules: AssignmentRule[];
}

// ════════════════════════════════════════════════════════════════════
//  TARQATMA
// ════════════════════════════════════════════════════════════════════

/**
 * ⚠️ `channels` GURUHDAN AJRATILGAN: kanalda e'lon yuzlab odamga
 * bir xabar bilan yetadi va uni o'chirib bo'lmaydi — operator
 * "guruhlarga yubordim" deb o'ylab, rasmiy kanallarga ham
 * tarqatgan bo'lardi.
 *
 * ⚠️ `chats` — QAYTA YUBORISH UCHUN: faqat yetib bormaganlariga.
 */
export type BroadcastAudience =
  | "citizens"
  | "citizens_active"
  | "groups"
  | "channels"
  | "chats"
  | "both"
  | "all";

export type BroadcastMode = "text" | "forward" | "copy";

export type BroadcastStatus =
  | "draft"
  | "scheduled"
  | "pending"
  | "sending"
  | "done"
  | "failed"
  | "cancelled";

export type BroadcastParseMode = "plain" | "html";

export type BroadcastDelivery = "sent" | "failed" | "blocked";

export type BroadcastTargetKind = "citizen" | "group" | "channel";

/** Inline tugma — faqat havolali. */
export interface BroadcastButton {
  text: string;
  url: string;
}

export interface Broadcast {
  id: string;
  title: string | null;
  audience: BroadcastAudience;
  mode: BroadcastMode;

  text: string | null;
  status: BroadcastStatus;

  total: number;
  sent: number;
  failed: number;
  /**
   * ⚠️ `failed` DAN ALOHIDA: "bot bloklangan" — NORMAL hol va u
   * bilan hech narsa qilib bo'lmaydi, tarmoq xatosi esa qayta
   * yuborishni talab qiladi.
   */
  blocked: number;

  error: string | null;
  via: string;

  parseMode: BroadcastParseMode;
  disablePreview: boolean;
  silent: boolean;
  pinMessage: boolean;
  categoryId?: string | null;
  templateKey?: string | null;
  mediaType?: "photo" | "video" | "document" | null;
  mediaPath?: string | null;
  mediaName?: string | null;
  buttons: BroadcastButton[] | null;

  scheduledAt: string | null;
  cancelledAt: string | null;
  activeDays: number | null;

  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;

  district: { id: string; name: string } | null;
  mahalla: { id: string; name: string } | null;
  author: PersonRef | null;
}

/**
 * TAKRORIY TARQATMA QOIDASI.
 *
 * ⚠️ `Broadcast` DAN ALOHIDA TUR: qoida — "nima va qachon
 * yuborilsin" degan BUYRUQ, `Broadcast` esa "nima yuborildi"
 * degan DALIL. Bitta turga sig'dirilsa, panelda "yuborildi: 0"
 * degan qator paydo bo'lardi — holbuki qoida hali chiqmagan.
 */
export type BroadcastRepeat = "hourly" | "daily" | "weekly";

export interface BroadcastSchedule {
  id: string;
  title: string | null;
  audience: BroadcastAudience;
  mode: BroadcastMode;
  text: string | null;

  districtId: string | null;
  activeDays: number | null;

  parseMode: BroadcastParseMode;
  disablePreview: boolean;
  silent: boolean;
  pinMessage: boolean;
  buttons: BroadcastButton[] | null;

  repeat: BroadcastRepeat;
  /** `"HH:MM"` — Toshkent vaqti. */
  times: string[];
  /** 0 = yakshanba … 6 = shanba. */
  weekdays: number[];
  minute: number | null;

  startsAt: string | null;
  endsAt: string | null;

  isActive: boolean;
  nextRunAt: string | null;
  lastRunAt: string | null;
  runCount: number;
  /** Oxirgi urinishdagi nosozlik — qoida baribir to'xtamaydi. */
  lastError: string | null;

  createdAt: string;

  district: { id: string; name: string } | null;
  mahalla: { id: string; name: string } | null;
  author: PersonRef | null;
}

/** Yetkazish jurnalining bitta qatori. */
export interface BroadcastRecipient {
  id: string;
  chatId: string;
  kind: BroadcastTargetKind;
  status: BroadcastDelivery;
  error: string | null;
  title: string | null;
  createdAt: string;
}

export interface AudienceGroupItem {
  id: string;
  chatId: string;
  title: string;
  mahallaName: string | null;
  canPinMessages: boolean;
}

export interface AudienceSize {
  citizens: number;
  groups: number;
  channels: number;
  total: number;
  canPinCount?: number;
  groupList?: AudienceGroupItem[];
}

// ════════════════════════════════════════════════════════════════════
//  TASHQI TAHDID RO'YXATLARI
// ════════════════════════════════════════════════════════════════════

export type ThreatFeedFormat = "hosts" | "domains" | "adguard" | "urlhaus";

/**
 * O'ZI YANGILANADIGAN FISHING / ZARARLI DOMEN RO'YXATI.
 *
 * ⚠️ QO'LDAGI QORA RO'YXAT O'RNINI BOSMAYDI, QO'SHIMCHA: mahalliy
 * firibgar domenlar tashqi ro'yxatlarga umuman tushmaydi.
 *
 * ⚠️ `lastError` KO'RSATILISHI SHART: ro'yxat bir hafta
 * yuklanmay turgan bo'lsa, himoya eskirib ketganini faqat shu
 * maydon aytadi.
 */
export interface ThreatFeed {
  id: string;
  name: string;
  url: string;
  format: ThreatFeedFormat;
  isEnabled: boolean;
  lastFetchedAt: string | null;
  lastCount: number;
  lastError: string | null;
}

/**
 * MFY KESIMI — XARITADAGI ISSIQLIK VA POLIGONLAR UCHUN.
 *
 * ⚠️ `MapIssue` DAN FARQI: u bitta murojaatning NUQTASI, bu esa
 * butun MFY ning SANOG'I — koordinatasiz murojaatlar bilan birga.
 * "Qaysi MFY da muammo ko'p" degan savolga faqat shu javob beradi.
 */
export interface MahallaMapItem {
  id: string;
  name: string;
  district: { id: string; name: string };
  /** ⚠️ `null` — markaz hali qo'yilmagan (chegara ham bo'lmasligi mumkin). */
  lat: number | null;
  lng: number | null;
  /** GeoJSON `Polygon`/`MultiPolygon` geometriyasi yoki `null`. */
  geoJson: unknown;
  /**
   * ⚠️ MARKAZ TAXMINIY: MFY chegarasi hali import qilinmagan va
   * nuqta o'sha MFY dagi murojaatlarning O'RTACHA koordinatasidan
   * olingan. Aniq chegara bilan taxminiy nuqtani bir xil ko'rsatish
   * xaritaga ortiqcha ishonch berardi.
   */
  isApproximate: boolean;
  total: number;
  /** ⚠️ Yo'nalish bo'yicha kesim — filtr mijozda, so'rovsiz ishlashi uchun. */
  byCategory: Record<string, number>;
}
export interface RatingMetrics {
  issues: {
    total: number;
    resolved: number;
    open: number;
    overdue: number;
    rejected: number;
    resolveRate: number;
    avgResolveHours: number | null;
  };
  overallRate?: number;
  signals: {
    newCount: number;
    dismissPending?: number;
    attached: number;
    dismissed: number;
  };
}

export interface DistrictRatingRow extends RatingMetrics {
  rank: number;
  districtId: string;
  districtName: string;
}

export interface DirectionRatingRow extends RatingMetrics {
  rank: number;
  categoryId: string;
  categoryName: string;
  orgName: string | null;
  icon: string | null;
}

export interface RatingsReportResponse {
  district: { id: string; name: string } | null;
  isDistrictScoped: boolean;
  districts: DistrictRatingRow[];
  directions: DirectionRatingRow[];
}
