/* eslint-disable @next/next/no-img-element */
import { cn } from "@/shared/lib/cn";

/**
 * O'ZBEKISTON RESPUBLIKASI DAVLAT BAYROG'I — RASMIY BELGI.
 *
 * Rasmiy Wikimedia Commons `Flag_of_Uzbekistan.svg` (1280x640 PNG, `public/uz-flag.png`)
 * asosida chiziladi — oy va 12 yulduz qonuniy nisbatda to'g'ri ko'rinadi.
 */
export const UzFlagMark = ({ className }: { className?: string }) => (
  <img
    src="/uz-flag.png"
    alt="O'zbekiston bayrog'i"
    className={cn(
      "inline-block shrink-0 rounded-[4px] object-cover ring-1 ring-white/25",
      className,
    )}
  />
);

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
