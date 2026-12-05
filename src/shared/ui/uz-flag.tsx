/**
 * O'ZBEKISTON RESPUBLIKASI DAVLAT BAYROG'I — BELGI SIFATIDA.
 *
 * ⚠️ BU FAYL `public/gerb.svg` NI ALMASHTIRMAYDI. Gerb — rasmiy
 * hujjat blankasida ishlatiladi va u yerda ASL vektor fayl kerak.
 * Bayroq esa panel sarlavhasidagi BREND belgisi: u 40px da
 * chiziladi va shu o'lchamda hech kim oy va yulduzlarning aniq
 * nisbatini o'lchamaydi.
 *
 * ⚠️ RASM EMAS, SVG: maketdagi bayroqcha — 76px li PNG bo'lagi va
 * u 40px da ham xira ko'rinardi. Vektor har qanday ekran
 * zichligida tiniq qoladi va tarmoqdan hech narsa so'ramaydi.
 *
 * ⚠️ RANGLAR TOKENDAN OLINMAYDI: davlat bayrog'ining ranglari
 * MAVZUGA bog'liq emas va tungi rejimda "moslashtirilishi"
 * mumkin emas. Bu — qoidadan ataylab qilingan istisno.
 *
 * ── NISBATLAR ────────────────────────────────────────────────
 * Bayroq 2:1 (viewBox 50×25). Ko'k/oq/yashil tasmalar teng,
 * ular orasida ingichka qizil chiziq. Oy va 12 yulduz — ko'k
 * tasmaning chap chekkasida.
 */
export const UzFlagMark = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 50 25"
    className={className}
    role="img"
    aria-label="O'zbekiston Respublikasi bayrog'i"
  >
    {/*
      ⚠️ `clipPath` KERAK: tasmalar to'g'ri burchakli, karta esa
      yumaloq. Usiz ko'k tasma burchagi yumaloq ramkadan chiqib
      turardi.
    */}
    <defs>
      <clipPath id="uz-flag-clip">
        <rect x="0" y="0" width="50" height="25" rx="3" />
      </clipPath>
    </defs>

    <g clipPath="url(#uz-flag-clip)">
      <rect x="0" y="0" width="50" height="25" fill="#0099b5" />
      <rect x="0" y="8.1" width="50" height="8.8" fill="#ce1126" />
      <rect x="0" y="8.6" width="50" height="7.8" fill="#ffffff" />
      <rect x="0" y="16.9" width="50" height="8.1" fill="#1eb53a" />

      {/*
        OY — IKKI DOIRA FARQI.
        ⚠️ `fill-rule: evenodd` o'rniga ikkinchi doira BAYROQ
        rangida chiziladi: shunda oy ustidagi yulduzlar bilan
        qoplanish tartibi oddiy qoladi.
      */}
      <circle cx="8.4" cy="4.2" r="2.9" fill="#ffffff" />
      <circle cx="9.7" cy="4.2" r="2.9" fill="#0099b5" />

      {/*
        12 YULDUZ — 3 + 4 + 5 qatorda (rasmiy joylashuv).
        ⚠️ Bitta `<path>` da emas, takrorlanuvchi `<circle>`
        da ham emas: yulduz SHAKLI o'qiladigan bo'lishi kerak,
        aks holda 40px da u oddiy nuqtaga aylanardi.
      */}
      <g fill="#ffffff">
        {[
          [14.6, 2.1],
          [17.6, 2.1],
          [20.6, 2.1],
          [13.1, 4.3],
          [16.1, 4.3],
          [19.1, 4.3],
          [22.1, 4.3],
          [14.6, 6.5],
          [17.6, 6.5],
          [20.6, 6.5],
          [23.6, 6.5],
          [11.6, 6.5],
        ].map(([x, y]) => (
          <path
            key={`${x}-${y}`}
            transform={`translate(${x} ${y}) scale(0.085)`}
            d="M0 -10 L2.9 -3.6 L9.8 -3.1 L4.5 1.4 L6.2 8.1 L0 4.4 L-6.2 8.1 L-4.5 1.4 L-9.8 -3.1 L-2.9 -3.6 Z"
          />
        ))}
      </g>
    </g>
  </svg>
);

/**
 * BAYROQ TASMASI — SARLAVHA BANNERINING PASTKI BURCHAGIDA.
 *
 * ⚠️ MAKETDA U SURATNING BIR QISMI EDI. Surat kesib olinsa,
 * tasma banner KENGLIGIGA bog'lanib qolardi: keng monitorda u
 * cho'zilib, tor ekranda qirqilardi. SVG esa har qanday
 * kenglikda o'z shaklini saqlaydi.
 *
 * ⚠️ `preserveAspectRatio="none"`: tasma — bezak, geometriya
 * emas. Uning cho'zilishi ko'zga tashlanmaydi, lekin u o'ziga
 * berilgan joyni TO'LIQ egallashi kerak.
 *
 * ⚠️ `vector-effect="non-scaling-stroke"` SHU SABABLI SHART:
 * viewBox tikkasiga qattiq siqiladi (40 birlik → 20px) va usiz
 * chiziqlar ham siqilib, tasma ipga aylanib qolardi.
 *
 * ⚠️ TO'LDIRISH EMAS, CHIZIQ (`fill="none"`): to'ldirilgan
 * shaklning pastki chegarasi viewBox tashqarisida qolib, har
 * brauzerda boshqacha qirqilardi.
 */
export const FlagRibbon = ({ className }: { className?: string }) => (
  <svg
    viewBox="0 0 400 40"
    preserveAspectRatio="none"
    className={className}
    aria-hidden
    fill="none"
  >
    {[
      { d: "M0 30 C 120 4, 260 0, 400 12", color: "#0099b5", width: 3 },
      { d: "M0 34 C 120 8, 260 4, 400 16", color: "#ce1126", width: 2 },
      { d: "M0 37 C 120 11, 260 7, 400 19", color: "#f2f5fa", width: 3 },
      { d: "M0 42 C 120 16, 260 12, 400 24", color: "#1eb53a", width: 5 },
    ].map((band) => (
      <path
        key={band.color}
        d={band.d}
        stroke={band.color}
        strokeWidth={band.width}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    ))}
  </svg>
);
