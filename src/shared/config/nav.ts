/**
 * NAVIGATSIYA — sahifalar va ularga kerakli ruxsat.
 *
 * ⚠️ RUXSAT SHU YERDA E'LON QILINADI va `AppSidebar` menyuni shunga
 * qarab filtrlaydi. Lekin bu FAQAT KO'RINISH: haqiqiy himoya
 * serverda (`@RequirePermissions`). Menyuni yashirish — qulaylik,
 * xavfsizlik emas: foydalanuvchi URL'ni qo'lda yozsa ham server uni
 * to'xtatadi.
 */

import type { LucideIcon } from "lucide-react";
import {
  BarChart3,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  MessageSquareWarning,
  ClipboardCheck, Inbox,
  Network,
  Send,
  UserCog,
  Radio,
  Settings,
  ShieldAlert,
  Trophy,
  UserCircle,
  Users,
} from "lucide-react";

import type { UserRole } from "@/shared/api/types";

export interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  /** Ko'rinishi uchun kerakli ruxsat (`undefined` — hammaga). */
  permission?: string;
  /**
   * BANDNI KO'RSATISH UCHUN SHULARDAN BIRORTASI YETARLI.
   *
   * ⚠️ `permission` BILAN ADASHTIRMANG: u — "SHU ruxsat
   * SHART", `anyOf` esa "shulardan biri bo'lsa bas". "Tahlil"
   * sahifasida ikki tab bor (murojaat va signal) va ularning
   * BIRORTASINI ko'ra oladigan xodimga band kerak. Yagona
   * `permission` bilan yozilsa, faqat signalni ko'radigan
   * xodim bu sahifani umuman topa olmasdi.
   */
  anyOf?: string[];
  /** Yonidagi raqam qaysi sanoqdan olinadi. */
  excludeRoles?: UserRole[];
  badge?: "signals" | "issues" | "approvals" | "feedback";
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Boshqaruv paneli", icon: LayoutDashboard },
  {
    href: "/signals",
    label: "Signallar",
    icon: Radio,
    permission: "signals.view",
    badge: "signals",
  },
  {
    href: "/issues",
    label: "Murojaatlar",
    icon: MessageSquareWarning,
    permission: "issues.view",
    badge: "issues",
  },
  { href:"/feedback",label:"Fuqaro javoblari",icon:Inbox,permission:"issues.view",badge:"feedback" },
  {
    href: "/approvals",
    label: "Tasdiqlash kutilmoqda",
    icon: ClipboardCheck,
    anyOf: ["signals.dismiss", "issues.resolve", "issues.view", "signals.view"],
    excludeRoles: ["viewer"],
    badge: "approvals",
  },
  /**
   * ⚠️ BU SAHIFA AVVAL BOSHQARUV PANELINING TABLARI EDI.
   * Mijoz maketida (`dashboard.PNG`) tab qatori yo'q va panel
   * bitta ekranga sig'ishi kerak — shuning uchun chuqur
   * kesimlar alohida sahifaga ko'chirildi. Menyuda bandi
   * bo'lmasa, ular faqat manzilni qo'lda yozgan odamga
   * ochilardi, ya'ni amalda YO'QOLARDI.
   */
  {
    href: "/analytics",
    label: "Tahlil",
    icon: BarChart3,
    anyOf: ["issues.view", "signals.view"],
  },
  { href: "/groups", label: "Guruh va kanallar", icon: Radio, permission: "groups.view" },
  {
    href: "/security",
    label: "Xavfsizlik",
    icon: ShieldAlert,
    permission: "security.view",
  },
  {
    href: "/citizens",
    label: "Fuqarolar",
    icon: UserCircle,
    permission: "citizens.view",
  },
  {
    href: "/rating",
    label: "Reyting",
    icon: Trophy,
    anyOf: ["reports.view", "citizens.view"],
  },
  /**
   * ⚠️ "IJROCHILAR" MUROJAATLAR YONIDA, "ADMINLAR" YONIDA EMAS:
   * bu sahifa XODIM boshqarish emas, murojaat TAQSIMOTI haqida.
   * Adminlar bo'limiga qo'yilsa, operator uni "menga tegishli emas"
   * deb o'tkazib yuborardi.
   */
  {
    href: "/assignees",
    label: "Ijrochilar",
    icon: UserCog,
    permission: "issues.assign",
  },
  /* Yangiliklar (/announcements) sahifasi hali faol ishlatilmagani uchun yon menyudan yashirildi; URL to'g'ridan-to'g'ri ochiladi.
  {
    href: "/announcements",
    label: "Yangiliklar",
    icon: Megaphone,
    permission: "announcements.manage",
  },
  */
  /**
   * ⚠️ TARQATMA — ALOHIDA SAHIFA, "Fuqarolar" ichidagi oyna EMAS.
   * Sabab: u endi guruhlarga ham boradi va tarixi bor (kim, qachon,
   * kimga nima yuborgan). Oynada tarix ko'rsatib bo'lmasdi.
   */
  {
    href: "/broadcasts",
    label: "Eslatmalar",
    icon: Send,
    anyOf: ["broadcast.send", "broadcast.district_remind"],
  },
  { href: "/territory", label: "Hudud", icon: MapPin, permission: "territory.view" },
  { href: "/map", label: "Xarita", icon: MapIcon, permission: "reports.view" },
  /**
   * ⚠️ QAMROV — ALOHIDA SAHIFA, "Hisobotlar" ichidagi tab EMAS.
   * Sabab: u BOSHQA savolga javob beradi. Hisobotlar — kelgan
   * murojaatlar haqida ("nima bo'ldi"), qamrov esa tizimning
   * O'ZIDAGI bo'shliq haqida ("nimani ko'rmayapmiz"). Tab bo'lsa,
   * u murojaat kesimlari orasida yo'qolib ketardi — holbuki
   * "MFY da bot yo'q" degan xabar hamma murojaat hisobotidan
   * MUHIMROQ: o'sha mahalladan umuman ma'lumot kelmayapti.
   *
   * ⚠️ `reports.view` BILAN: yig'ma son rahbariyatga kerak.
   * Biriktirilmagan guruhlar RO'YXATI esa `groups.view` talab
   * qiladi va tugma o'sha ruxsatsiz ko'rinmaydi.
   */
  {
    href: "/coverage",
    label: "Qamrov",
    icon: Network,
    permission: "reports.view",
  },
  { href: "/users", label: "Adminlar", icon: Users, permission: "users.view" },
  { href: "/settings", label: "Sozlamalar", icon: Settings, permission: "settings.manage" },
];
