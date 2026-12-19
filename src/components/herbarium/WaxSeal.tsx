"use client";

import { getSealTheme } from "@/components/herbarium/theme";
import { Lock } from "lucide-react";

interface WaxSealProps {
  sealId: string;
  size?: "sm" | "md" | "lg";
  locked?: boolean;
  cracking?: boolean;
  interactive?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export default function WaxSeal({
  sealId,
  size = "md",
  locked = false,
  cracking = false,
  interactive = false,
  onClick,
  ariaLabel = "Botanical wax seal",
}: WaxSealProps) {
  const seal = getSealTheme(sealId);
  const dims =
    size === "lg"
      ? "w-16 h-16 sm:w-[72px] sm:h-[72px]"
      : size === "sm"
      ? "w-10 h-10"
      : "w-14 h-14";

  const iconSize = size === "lg" ? 24 : size === "sm" ? 15 : 20;

  const content = (
    <div className={`relative ${dims} flex items-center justify-center ${cracking ? "animate-seal-crack" : ""}`}>
      {/* Organic scalloped outer wax rim */}
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0 w-full h-full drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
        aria-hidden="true"
      >
        <defs>
          <radialGradient id={`wax-${seal.id}-${size}`} cx="34%" cy="30%" r="72%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.42)" />
            <stop offset="35%" stopColor={seal.accentHex} />
            <stop offset="100%" stopColor="rgba(0,0,0,0.55)" />
          </radialGradient>
        </defs>
        <path
          d="M50 3 C57 3 62 7 68 8 C75 9 81 12 85 18 C89 24 94 29 95 36 C96 43 98 49 96 56 C94 63 93 70 89 76 C84 82 79 88 72 91 C65 94 58 97 50 96 C42 95 35 95 28 91 C21 87 15 82 11 76 C7 69 4 62 4 55 C4 48 3 41 6 34 C9 27 13 20 19 15 C25 10 31 7 38 6 C43 5 46 3 50 3 Z"
          fill={seal.accentHex}
          stroke={seal.ring}
          strokeWidth="1.5"
        />
        <path
          d="M50 3 C57 3 62 7 68 8 C75 9 81 12 85 18 C89 24 94 29 95 36 C96 43 98 49 96 56 C94 63 93 70 89 76 C84 82 79 88 72 91 C65 94 58 97 50 96 C42 95 35 95 28 91 C21 87 15 82 11 76 C7 69 4 62 4 55 C4 48 3 41 6 34 C9 27 13 20 19 15 C25 10 31 7 38 6 C43 5 46 3 50 3 Z"
          fill={`url(#wax-${seal.id}-${size})`}
          opacity="0.72"
        />
        {cracking && (
          <path
            d="M50 10 L46 38 L55 52 L43 74 L52 92 M18 38 L46 44 L78 60"
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="2.2"
            strokeLinecap="round"
            fill="none"
          />
        )}
      </svg>

      {/* Inner stamped ring */}
      <div
        className="relative z-10 w-[72%] h-[72%] rounded-full flex items-center justify-center border shadow-inner"
        style={{
          background: seal.bg,
          borderColor: "rgba(255,255,255,0.28)",
          color: seal.text,
          boxShadow: `${seal.glow}, inset 0 2px 6px rgba(0,0,0,0.45)`,
        }}
      >
        {locked ? (
          <Lock style={{ width: iconSize * 0.85, height: iconSize * 0.85 }} />
        ) : (
          /* Embossed botanical crest */
          <svg
            width={iconSize}
            height={iconSize}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-90"
            aria-hidden="true"
          >
            <path d="M12 3c2.4 2.8 3.6 5.6 3.6 8.2A3.6 3.6 0 0 1 12 14.8a3.6 3.6 0 0 1-3.6-3.6C8.4 8.6 9.6 5.8 12 3Z" />
            <path d="M12 14.8c2.6-1.8 5.2-2.2 7.5-1.2-.5 2.4-2.1 4.4-4.7 5.2-1 .3-2 .2-2.8-.2" />
            <path d="M12 14.8c-2.6-1.8-5.2-2.2-7.5-1.2.5 2.4 2.1 4.4 4.7 5.2 1 .3 2 .2 2.8-.2" />
            <path d="M12 14.8v6.2" />
          </svg>
        )}
      </div>
    </div>
  );

  if (interactive && onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={ariaLabel}
        className="group relative inline-flex items-center justify-center rounded-full transition-transform duration-300 hover:scale-105 active:scale-95 cursor-pointer focus:outline-none"
      >
        <span
          className="absolute inset-0 rounded-full animate-ping opacity-20 pointer-events-none"
          style={{ background: seal.accentHex }}
        />
        {content}
      </button>
    );
  }

  return content;
}
