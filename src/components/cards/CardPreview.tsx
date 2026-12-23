import { useId } from "react";
import { BankCard } from "@/types";
import { RevolutLogo } from "@/components/ui/RevolutLogo";
import { Snowflake } from "@/components/ui/OfficialIcons";
import { OfficialIcon } from "@/components/ui/ReferenceIcons";

export function CardPreview({
  card,
  details = false,
}: {
  card: BankCard;
  details?: boolean;
}) {
  const gradient = useId().replaceAll(":", "");
  return (
    <span
      data-card-id={card.id}
      data-artwork={card.theme}
      role="img"
      aria-label={`${card.name}, ${card.scheme}, ending ${card.last4}${card.isFrozen ? ", frozen" : ""}`}
      className={`reference-card-preview card-theme-${card.theme} ${card.isFrozen ? "card-frozen" : ""}`}
    >
      {details && (
        <>
          <span className="card-wordmark">{card.name}</span>
          <span className="card-virtual">VIRTUAL</span>
          <span className="card-number">·· {card.last4}</span>
        </>
      )}
      <RevolutLogo
        className="card-r"
        variant={card.name.includes("Lavender") ? "black" : "white"}
      />
      {card.id === "card-shirt" && (
        <img className="city-badge" src="/city-sash.svg" draggable={false} alt="" />
      )}
      {card.theme === "cyan_glow" && (
        <svg viewBox="0 0 180 113" preserveAspectRatio="none" className="card-drips">
          <path
            id={`arc-${gradient}`}
            d="M-25 102H70C110 102 131 49 109 -16" fill="none"
          />
          <defs>
            <filter id={`diffuse-${gradient}`} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="5" />
            </filter>
          </defs>
          <g filter={`url(#diffuse-${gradient})`}>
          {([ [98, "#002c90", .07], [76, "#005ac3", .12], [53, "#0080ee", .17],
              [36, "#028afd", .23], [23, "#60cfff", .31], [15, "#9feaff", .39],
              [9, "#ddf7ff", .54], [4, "#fff", .68] ] as const).map(([width,color,opacity]) => (
            <use key={width} href={`#arc-${gradient}`} stroke={color} strokeWidth={width} opacity={opacity} />
          ))}
          </g>
          <use href={`#arc-${gradient}`} stroke="white" opacity=".48" strokeWidth="2.5" />
        </svg>
      )}
      {card.theme === "blood_drip" && (
        <svg viewBox="0 0 180 113" preserveAspectRatio="none" className="card-drips">
          <defs>
            <linearGradient id={`drip-${gradient}`} x2=".07" y2="1">
              <stop stopColor="#0d0002" />
              <stop offset=".27" stopColor="#210003" />
              <stop offset=".54" stopColor="#5a000a" />
              <stop offset=".8" stopColor="#360005" />
              <stop offset="1" stopColor="#ab0012" />
            </linearGradient>
            <linearGradient id={`glint-${gradient}`}>
              <stop stopColor="#970010" />
              <stop offset=".24" stopColor="#ffdeee" />
              <stop offset=".4" stopColor="#9b001c" />
              <stop offset=".7" stopColor="#460003" />
              <stop offset="1" stopColor="#d31020" />
            </linearGradient>
          </defs>
          <path
            d="M-1 -1H181V40 C175 44 168 52 172 72 C178 96 152 92 159 73 C172 38 151 7 138 23 C123 41 136 62 130 76 C126 85 116 78 120 65 C128 38 121 8 115 18 C109 27 114 58 102 58 C91 58 93 34 84 34 C71 34 76 63 74 78 C72 89 78 101 71 102 C65 101 70 95 68 84 C64 66 74 34 57 33 C38 32 47 67 34 70 C20 74 22 51 24 46 C29 31 16 32 13 43 C10 53 2 50 -1 44Z"
            stroke="#60000d" strokeWidth=".45" fill={`url(#drip-${gradient})`}
          />
          <path
            fill="none"
            stroke={`url(#glint-${gradient})`}
            strokeLinejoin="round" strokeLinecap="round" strokeWidth="1.5"
            d="M14 39Q32 26 25 51Q22 64 31 69 M54 33C74 29 64 66 69 84L70 93 M76 44Q81 27 90 39 M116 17Q127 19 121 65Q117 77 125 79 M147 20Q170 29 161 73Q158 86 166 87"
          />
          <path
            fill="none"
            stroke="#ffe0ef"
            strokeLinecap="round"
            strokeWidth=".84"
            d="M25 51Q23 58 26 61 M67 50L67 66 M69 77L70 85 M69 94L69 98 M121 25Q124 39 122 56 M122 62L120 70 M163 46Q165 53 162 66 M162 70Q159 78 162 80 M170 71L171 79"
          />
        </svg>
      )}
      <span className="card-scheme" data-scheme={card.scheme}>
        <OfficialIcon name={card.scheme === "visa" ? "logo-visa" : "logo-mc"} />
      </span>
      {card.isFrozen && (
        <span className="card-freeze">
          <Snowflake />
        </span>
      )}
    </span>
  );
}
