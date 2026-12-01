"use client";

/**
 * TARTIBLANGAN JADVAL — "№ / nom / son / ulush".
 *
 * ⚠️ `CategoryBars` DAN FARQI — ANIQ QIYMAT VA ULUSH: ustunli
 * ro'yxat "qaysi biri katta" degan savolga ko'z bilan javob
 * beradi, bu jadval esa raqam bilan — "Andijon shahar, 742 ta,
 * 16%". Rahbariyat hisobotda aynan shu ikki raqamni so'raydi.
 *
 * ⚠️ TARTIB RAQAMI BOR: "uchinchi o'rinda qaysi tuman" degan
 * savolga javob sanab chiqishni talab qilardi.
 *
 * ⚠️ ULUSH JAMIDAN HISOBLANADI, ENG KATTASIDAN EMAS: foiz
 * "viloyatning qanchasi" degani. Eng kattasiga nisbatan olinsa,
 * birinchi qator HAR DOIM 100% bo'lib, foiz ma'nosini
 * yo'qotardi.
 *
 * ⚠️ JAMI BUTUN RO'YXATDAN, KESILGANIDAN EMAS: faqat ko'rsatilgan
 * yettitasi qo'shilsa, ularning ulushi har doim 100% chiqardi.
 *
 * ⚠️ USTUNCHA (BAR) YO'Q VA BU ATAYLAB: jadval uchdan bir
 * ustunda turadi va unga yana bitta katakcha qo'shilganda NOM
 * uchun 60 piksel qolib, "Andijon shahri" → "A…" bo'lib
 * qirqilardi. Taqqoslash uchun ustunlar yonidagi kartada
 * (`CategoryBars`) allaqachon bor — bu jadvalning ishi esa ANIQ
 * raqam va ulush.
 */

export interface RankRow {
  id: string;
  name: string;
  value: number;
}

export const RankTable = ({
  rows,
  limit = 7,
  unit = "Soni",
}: {
  rows: RankRow[];
  limit?: number;
  unit?: string;
}) => {
  const top = [...rows].sort((a, b) => b.value - a.value).slice(0, limit);
  const total = rows.reduce((sum, row) => sum + row.value, 0);

  if (top.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-muted-foreground">
        Hali ma&apos;lumot yo&apos;q
      </p>
    );
  }

  return (
    <table className="w-full">
      <thead>
        <tr className="text-left text-[11px] uppercase tracking-wide text-muted-foreground">
          <th className="w-6 pb-1.5 font-medium">№</th>
          <th className="pb-1.5 font-medium">Nomi</th>
          <th className="w-12 pb-1.5 text-right font-medium">{unit}</th>
          <th className="w-14 pb-1.5 text-right font-medium">Ulush</th>
        </tr>
      </thead>

      <tbody>
        {top.map((row, index) => {
          const share = total > 0 ? (row.value / total) * 100 : 0;

          return (
            <tr key={row.id} className="border-t border-border/60">
              <td className="tabular py-0.5 text-xs text-muted-foreground">
                {index + 1}
              </td>
              {/*
                ⚠️ NOM KATAKCHASIDA `max-w-0` + `truncate`: usiz
                uzun nom jadvalni kengaytirib, oxirgi ustunni
                kartadan tashqariga chiqarib yuborardi.
              */}
              <td className="max-w-0 truncate py-0.5 pr-2 text-sm">{row.name}</td>
              <td className="tabular py-0.5 text-right text-sm font-semibold">
                {row.value}
              </td>
              <td className="tabular py-0.5 pl-2 text-right text-xs text-muted-foreground">
                {share.toFixed(1)}%
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
};
