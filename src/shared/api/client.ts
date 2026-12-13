/**
 * API MIJOZI — serverga barcha so'rovlar shu yerdan o'tadi.
 *
 * ── TOKENLAR QAYERDA SAQLANADI ────────────────────────────────────────
 *
 * ⚠️ `localStorage` ISHLATILADI va bu ongli savdo. Eng xavfsiz
 * variant — `httpOnly` cookie, lekin u panel BOSHQA DOMENDA
 * bo'lgani uchun `SameSite=None; Secure` talab qiladi: HTTPS'siz
 * ishlamaydi va ba'zi brauzerlarda umuman bloklanadi. Bu ichki
 * panel (tashqi foydalanuvchi yo'q), XSS yuzasi kichik va
 * `localStorage` har muhitda bir xil ishlaydi.
 *
 * Shuning uchun himoya BOSHQA joydan keladi: access token QISQA
 * (15 daqiqa) va refresh ROTATSIYA bilan (serverda qayta
 * ishlatilgan token butun sessiyani yopadi).
 *
 * ── AVTOMATIK YANGILASH ───────────────────────────────────────────────
 *
 * ⚠️ 401 OLGANDA BIR MARTA refresh qilinadi va so'rov QAYTA
 * YUBORILADI. Usiz foydalanuvchi har 15 daqiqada tizimdan chiqib
 * ketardi.
 *
 * ⚠️ PARALLEL 401'LAR BITTA REFRESH'NI KUTADI (`refreshPromise`).
 * Sahifa yuklanganda 5 ta so'rov birga ketadi va hammasi 401 olsa,
 * ularning har biri alohida refresh yuborardi — serverdagi
 * ROTATSIYA esa birinchisidan keyin qolganlarini "qayta
 * ishlatilgan token" deb hisoblab, BUTUN SESSIYANI yopardi. Ya'ni
 * foydalanuvchi har sahifa yangilashda tizimdan chiqib ketardi.
 */

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api";

/**
 * YUKLANGAN FAYLLAR ILDIZI.
 *
 * ⚠️ `/api` OLIB TASHLANADI: fayllar `api` prefiksidan TASHQARIDA
 * turadi (`server/src/main.ts#useStaticAssets`) va server `/uploads/...`
 * nisbiy manzilini qaytaradi. Fuqaro yuborgan dalil suratlari panelda
 * shu orqali ko'rsatiladi.
 */
const FILE_ORIGIN = API_URL.replace(/\/api\/?$/, "");

export const fileUrl = (path: string | null | undefined): string | null => {
  if (!path) return null;
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  return `${FILE_ORIGIN}${path}`;
};

const ACCESS_KEY = "vsh.access";
const REFRESH_KEY = "vsh.refresh";

/** Server qaytaradigan xato shakli (`AllExceptionsFilter`). */
export interface ApiErrorBody {
  statusCode: number;
  message: string;
  errors?: Record<string, string[]>;
}

/**
 * ⚠️ XATO KLASSI: `fetch` 4xx/5xx da xato OTMAYDI va buni har
 * chaqiruv joyida tekshirish kerak bo'lardi. TanStack Query esa
 * otilgan xatoni o'zi ushlaydi (`isError`), ya'ni bu yerda otish
 * to'g'ri yo'l.
 */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// ═══════════════════════════════════════════════════════════════════
//  TOKEN SAQLASH
// ═══════════════════════════════════════════════════════════════════

/**
 * ⚠️ `typeof window` TEKSHIRILADI: Next'da bu modul SERVER
 * tomonida ham yuklanishi mumkin (komponent import zanjiri orqali)
 * va u yerda `localStorage` YO'Q — `ReferenceError` bilan butun
 * sahifa yiqilardi.
 */
const isBrowser = (): boolean => typeof window !== "undefined";

export const tokens = {
  access: (): string | null => (isBrowser() ? localStorage.getItem(ACCESS_KEY) : null),
  refresh: (): string | null => (isBrowser() ? localStorage.getItem(REFRESH_KEY) : null),

  save(access: string, refresh: string): void {
    if (!isBrowser()) return;
    localStorage.setItem(ACCESS_KEY, access);
    localStorage.setItem(REFRESH_KEY, refresh);
  },

  clear(): void {
    if (!isBrowser()) return;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
  },
};

// ═══════════════════════════════════════════════════════════════════
//  YANGILASH
// ═══════════════════════════════════════════════════════════════════

/** Hozir ishlayotgan refresh (bo'lmasa `null`) — yuqoridagi izoh. */
let refreshPromise: Promise<boolean> | null = null;
const AUTH_CHANNEL_NAME = "emurojaat.auth";
const authChannel: BroadcastChannel | null =
  typeof window !== "undefined" && typeof BroadcastChannel !== "undefined"
    ? (() => {
        try {
          return new BroadcastChannel(AUTH_CHANNEL_NAME);
        } catch {
          return null;
        }
      })()
    : null;

if (authChannel) {
  authChannel.onmessage = (event) => {
    const msg = event.data as
      | { type: "refreshed"; accessToken: string; refreshToken: string }
      | { type: "logout" }
      | null;
    if (!msg) return;
    if (msg.type === "refreshed" && msg.accessToken && msg.refreshToken) {
      tokens.save(msg.accessToken, msg.refreshToken);
    } else if (msg.type === "logout") {
      tokens.clear();
      onSessionEnd?.();
    }
  };
}

/**
 * Fallback cross-tab sync for backgrounded/sleeping tabs that may miss
 * BroadcastChannel frames while suspended: adopt newly rotated tokens from
 * localStorage immediately and end session if another tab cleared them.
 */
if (isBrowser()) {
  window.addEventListener("storage", (event) => {
    if (event.storageArea && event.storageArea !== window.localStorage) return;
    if (event.key === null) {
      if (!tokens.access() && !tokens.refresh()) {
        onSessionEnd?.();
      }
      return;
    }
    if (event.key !== ACCESS_KEY && event.key !== REFRESH_KEY) return;
    if (event.newValue) {
      // Another tab rotated tokens; ensure localStorage holds the latest pair
      // (already visible via tokens.access()/tokens.refresh()) and reset any
      // idle assumption on next request.
      return;
    }
    if (event.oldValue && !tokens.access() && !tokens.refresh()) {
      onSessionEnd?.();
    }
  });
}

/**
 * Sessiya tugaganda chaqiriladi — `AuthProvider` o'rnatadi.
 *
 * ⚠️ `router.push` BU YERDA ISHLATILMAYDI: bu modul React
 * daraxtidan TASHQARIDA va unda hook chaqirib bo'lmaydi.
 * Yo'naltirishni provider qiladi.
 */
let onSessionEnd: (() => void) | null = null;

export const setSessionEndHandler = (handler: (() => void) | null): void => {
  onSessionEnd = handler;
};

const doRefresh = async (failedAccessToken: string | null): Promise<boolean> => {
  const execute = async (): Promise<boolean> => {
    const latestAccess = tokens.access();
    if (failedAccessToken && latestAccess && latestAccess !== failedAccessToken) {
      return true;
    }

    const refreshToken = tokens.refresh();
    if (!refreshToken) return false;

    try {
      const response = await fetch(`${API_URL}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });

      if (!response.ok) {
        const afterAccess = tokens.access();
        if (failedAccessToken && afterAccess && afterAccess !== failedAccessToken) {
          return true;
        }
        return false;
      }

      const data = (await response.json()) as {
        accessToken: string;
        refreshToken: string;
      };

      tokens.save(data.accessToken, data.refreshToken);
      try {
        authChannel?.postMessage({
          type: "refreshed",
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        });
      } catch {
        // ignore
      }
      return true;
    } catch {
      return false;
    }
  };

  if (
    typeof navigator !== "undefined" &&
    "locks" in navigator &&
    typeof navigator.locks?.request === "function"
  ) {
    try {
      return await navigator.locks.request("emurojaat.auth.refresh", execute);
    } catch {
      return execute();
    }
  }
  return execute();
};

const refreshOnce = (failedAccessToken: string | null): Promise<boolean> => {
  const currentAccess = tokens.access();
  if (failedAccessToken && currentAccess && currentAccess !== failedAccessToken) {
    return Promise.resolve(true);
  }
  if (!refreshPromise) {
    refreshPromise = doRefresh(failedAccessToken).finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
};

// ═══════════════════════════════════════════════════════════════════
//  SO'ROV
// ═══════════════════════════════════════════════════════════════════

interface RequestOptions {
  method?: "GET" | "POST" | "PATCH" | "PUT" | "DELETE";
  body?: unknown;
  /** Query parametrlari — `undefined` va `null` TASHLANADI. */
  params?: Record<string, string | number | boolean | undefined | null>;
  /** Tokensiz so'rov (login, refresh). */
  skipAuth?: boolean;
  /**
   * FAYL YUKLASH — TANA `FormData`.
   *
   * ⚠️ `Content-Type` QO'YILMAYDI: `multipart/form-data` ga
   * BOUNDARY kerak va uni brauzer o'zi yozadi. Qo'lda yozilsa
   * boundary tushib qolib, server "Fayl bo'sh" deb rad etardi —
   * sababini topish esa uzoq davom etardi.
   */
  form?: FormData;
}

/**
 * ⚠️ `undefined` VA `null` PARAMETRLAR TASHLANADI. Aks holda
 * `?status=undefined` ketib, server `@IsEnum` da yiqilardi — va
 * panel "filtr tanlanmagan" holatini shunday yuborishi tabiiy.
 */
const buildUrl = (path: string, params?: RequestOptions["params"]): string => {
  const url = new URL(`${API_URL}${path}`);

  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined || value === null || value === "") continue;
      url.searchParams.set(key, String(value));
    }
  }

  return url.toString();
};

async function send<T>(path: string, options: RequestOptions, retried: boolean): Promise<T> {
  // ⚠️ `FormData` DA SARLAVHA BO'SH — yuqoridagi izoh.
  const headers: Record<string, string> = options.form
    ? {}
    : { "Content-Type": "application/json" };

  const sentToken = !options.skipAuth ? tokens.access() : null;
  if (sentToken) {
    headers.Authorization = `Bearer ${sentToken}`;
  }

  const response = await fetch(buildUrl(path, options.params), {
    method: options.method ?? "GET",
    headers,
    body:
      options.form ??
      (options.body === undefined ? undefined : JSON.stringify(options.body)),
  });

  if (response.status === 401 && !options.skipAuth && !retried) {
    const refreshed = await refreshOnce(sentToken);

    if (refreshed) return send<T>(path, options, true);

    // ⚠️ YANGILANMADI — SESSIYA TUGADI. Tokenlar tozalanadi va
    // provider login sahifasiga yo'naltiradi. Tozalanmasa, panel
    // eskirgan token bilan cheksiz 401 olib aylanardi.
    tokens.clear();
    onSessionEnd?.();

    throw new ApiError(401, "Sessiya tugadi — qaytadan kiring");
  }

  const text = await response.text();
  const payload = text ? (JSON.parse(text) as unknown) : null;

  if (!response.ok) {
    const error = payload as ApiErrorBody | null;
    throw new ApiError(
      response.status,
      // ⚠️ SERVER MATNI ISHLATILADI: u o'zbek tilida va
      // foydalanuvchiga mo'ljallangan ("Bu oxirgi faol
      // kategoriya..."). Panelda ikkinchi marta tarjima qilish
      // ikki joyda matn saqlashga olib kelardi.
      error?.message ?? `Server xatosi (${response.status})`,
      error?.errors,
    );
  }

  return payload as T;
}

export const api = {
  get: <T>(path: string, params?: RequestOptions["params"]): Promise<T> =>
    send<T>(path, { method: "GET", params }, false),

  post: <T>(path: string, body?: unknown, options?: { skipAuth?: boolean }): Promise<T> =>
    send<T>(path, { method: "POST", body, skipAuth: options?.skipAuth }, false),

  patch: <T>(path: string, body?: unknown): Promise<T> =>
    send<T>(path, { method: "PATCH", body }, false),

  delete: <T>(path: string): Promise<T> => send<T>(path, { method: "DELETE" }, false),

  /**
   * FAYL YUKLASH — `multipart/form-data`.
   *
   * ⚠️ AYNI `send` ORQALI O'TADI, alohida `fetch` emas: 401 da
   * tokenni yangilab qayta urinish mantig'i shu yerda va uni
   * ikkinchi joyda takrorlash kerak emas. Nusxa yozilsa, sessiya
   * tugaganda fayl yuklash JIM muvaffaqiyatsiz bo'lardi.
   */
  upload: <T>(path: string, form: FormData): Promise<T> =>
    send<T>(path, { method: "POST", form }, false),

  /**
   * FAYLNI YUKLAB OLISH (XLSX hisobot).
   *
   * ⚠️ `send` DAN ALOHIDA: u javobni `JSON.parse` qiladi va XLSX
   * o'sha yerda yiqilardi (u — IKKILIK fayl, matn emas). Shuning
   * uchun bu yerda javob `Blob` sifatida olinadi.
   *
   * ⚠️ FAYL NOMI SERVERDAN OLINADI (`Content-Disposition`): panelda
   * qo'lda yasalsa, server kesim nomini o'zgartirganda ikki joyda
   * tuzatish kerak bo'lardi.
   *
   * ⚠️ TOKEN SARLAVHADA, URL DA EMAS: `<a href>` bilan yuklab olish
   * tokenni query satriga chiqarishga majbur qilardi — u esa
   * brauzer tarixida va server logida qolardi.
   */
  download: async (
    path: string,
    params?: RequestOptions["params"],
    retried = false,
  ): Promise<{ blob: Blob; filename: string | null }> => {
    const token = tokens.access();

    const response = await fetch(buildUrl(path, params), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });

    if (response.status === 401 && !retried) {
      const refreshed = await refreshOnce(token);

      if (!refreshed) {
        tokens.clear();
        onSessionEnd?.();
        throw new ApiError(401, "Sessiya tugadi — qaytadan kiring");
      }

      return api.download(path, params, true);
    }

    if (!response.ok) {
      throw new ApiError(response.status, `Yuklab olinmadi (${response.status})`);
    }

    const disposition = response.headers.get("Content-Disposition") ?? "";
    let parsedFilename: string | null = null;
    const utf8Match = /filename\*\s*=\s*(?:UTF-8''|utf-8'')([^;]+)/i.exec(disposition);
    if (utf8Match?.[1]) {
      const raw = utf8Match[1].trim().replace(/^"|"$/g, "");
      try {
        parsedFilename = decodeURIComponent(raw);
      } catch {
        parsedFilename = raw;
      }
    }
    if (!parsedFilename) {
      const plainMatch = /filename\s*=\s*"?([^";]+)"?/i.exec(disposition);
      if (plainMatch?.[1]) {
        parsedFilename = plainMatch[1].trim();
      }
    }

    return {
      blob: await response.blob(),
      filename: parsedFilename,
    };
  },
};

/**
 * BLOB NI FAYL QILIB SAQLAYDI.
 *
 * ⚠️ `URL.revokeObjectURL` MAJBURIY: har yuklab olishda brauzer
 * xotirasida blob qoladi va rahbariyat o'n marta bosganda u
 * yig'ilib boradi (hisobot 5000 qatorli bo'lishi mumkin).
 */
export const saveBlob = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
};
