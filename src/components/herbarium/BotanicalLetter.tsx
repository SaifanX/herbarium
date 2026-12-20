"use client";

import { ReactNode } from "react";
import { getSpecimenById } from "@/lib/herbarium/specimens";
import { getPaperTheme, getSealTheme } from "@/components/herbarium/theme";
import WaxSeal from "@/components/herbarium/WaxSeal";

interface BotanicalLetterProps {
  flowerId: string;
  flowerIds?: string[];
  recipientName: string;
  recipientRelation?: string;
  senderName: string;
  occasion: string;
  letterTitle: string;
  letterBody: string;
  signature?: string;
  sealColor: string;
  paperTone: string;
  dateLabel: string;
  footerSlot?: ReactNode;
}

function SpecimenWatermark({ flowerId }: { flowerId: string }) {
  if (flowerId === "red-spider-lily" || flowerId === "blue-spider-lily") {
    return (
      <svg
        viewBox="0 0 200 260"
        fill="none"
        className="pointer-events-none absolute right-5 bottom-8 w-40 h-52 opacity-[0.06]"
        aria-hidden="true"
      >
        <path d="M100 248 V120" stroke="currentColor" strokeWidth="2" />
        <path d="M100 120 C75 95 45 92 26 112" stroke="currentColor" strokeWidth="1.4" />
        <path d="M100 120 C125 95 155 92 174 112" stroke="currentColor" strokeWidth="1.4" />
        <path d="M100 120 C68 78 52 46 66 20" stroke="currentColor" strokeWidth="1.3" />
        <path d="M100 120 C132 78 148 46 134 20" stroke="currentColor" strokeWidth="1.3" />
        <path d="M100 120 C96 76 92 42 100 14" stroke="currentColor" strokeWidth="1.3" />
        <path d="M100 120 C82 140 52 152 38 140" stroke="currentColor" strokeWidth="1.5" />
        <path d="M100 120 C118 140 148 152 162 140" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  if (flowerId === "wisteria") {
    return (
      <svg
        viewBox="0 0 200 260"
        fill="none"
        className="pointer-events-none absolute right-5 bottom-8 w-40 h-52 opacity-[0.06]"
        aria-hidden="true"
      >
        <path d="M35 28 C80 20 135 26 175 40" stroke="currentColor" strokeWidth="2.2" />
        <path d="M104 26 C104 88 102 156 100 226" stroke="currentColor" strokeWidth="1.4" />
        <ellipse cx="90" cy="64" rx="18" ry="12" stroke="currentColor" strokeWidth="1.3" />
        <ellipse cx="114" cy="76" rx="17" ry="12" stroke="currentColor" strokeWidth="1.3" />
        <ellipse cx="92" cy="108" rx="15" ry="10" stroke="currentColor" strokeWidth="1.3" />
        <ellipse cx="112" cy="126" rx="14" ry="10" stroke="currentColor" strokeWidth="1.3" />
        <ellipse cx="96" cy="158" rx="11" ry="8" stroke="currentColor" strokeWidth="1.3" />
        <ellipse cx="106" cy="186" rx="8" ry="6" stroke="currentColor" strokeWidth="1.3" />
      </svg>
    );
  }
  if (flowerId === "velvet-roses") {
    return (
      <svg
        viewBox="0 0 200 260"
        fill="none"
        className="pointer-events-none absolute right-5 bottom-8 w-40 h-52 opacity-[0.06]"
        aria-hidden="true"
      >
        <path d="M100 248 C98 195 102 145 100 110" stroke="currentColor" strokeWidth="2" />
        <path d="M100 170 C130 158 156 164 166 184 C140 190 118 182 100 170 Z" stroke="currentColor" strokeWidth="1.4" />
        <path d="M100 194 C72 182 48 188 38 208 C64 214 84 206 100 194 Z" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="100" cy="74" r="38" stroke="currentColor" strokeWidth="1.5" />
        <path d="M100 44 C118 44 130 58 128 74 C126 92 108 102 92 98 C76 94 70 76 76 62 C82 50 96 48 106 56 C114 64 112 78 100 82" stroke="currentColor" strokeWidth="1.5" />
      </svg>
    );
  }
  if (flowerId === "sakura") {
    return (
      <svg
        viewBox="0 0 200 260"
        fill="none"
        className="pointer-events-none absolute right-5 bottom-8 w-40 h-52 opacity-[0.06]"
        aria-hidden="true"
      >
        <path d="M22 215 C68 176 118 126 178 48" stroke="currentColor" strokeWidth="2.2" />
        <circle cx="114" cy="112" r="24" stroke="currentColor" strokeWidth="1.4" strokeDasharray="10 6" />
        <circle cx="114" cy="112" r="5" stroke="currentColor" strokeWidth="1.4" />
        <circle cx="148" cy="70" r="18" stroke="currentColor" strokeWidth="1.3" strokeDasharray="8 5" />
        <circle cx="72" cy="154" r="16" stroke="currentColor" strokeWidth="1.3" strokeDasharray="8 5" />
      </svg>
    );
  }
  if (flowerId === "moon-lotus") {
    return (
      <svg
        viewBox="0 0 200 260"
        fill="none"
        className="pointer-events-none absolute right-5 bottom-8 w-40 h-52 opacity-[0.06]"
        aria-hidden="true"
      >
        <path d="M100 245 V165" stroke="currentColor" strokeWidth="2" />
        <ellipse cx="100" cy="176" rx="68" ry="16" stroke="currentColor" strokeWidth="1.5" />
        <path d="M100 62 C118 92 122 128 100 156 C78 128 82 92 100 62 Z" stroke="currentColor" strokeWidth="1.5" />
        <path d="M100 156 C126 142 146 112 144 82 C122 92 108 120 100 156 Z" stroke="currentColor" strokeWidth="1.4" />
        <path d="M100 156 C74 142 54 112 56 82 C78 92 92 120 100 156 Z" stroke="currentColor" strokeWidth="1.4" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 200 260"
      fill="none"
      className="pointer-events-none absolute right-5 bottom-8 w-40 h-52 opacity-[0.055]"
      aria-hidden="true"
    >
      <path d="M100 245 C100 185 102 125 100 45" stroke="currentColor" strokeWidth="2.2" />
      <path d="M100 50 C122 65 135 90 132 118 C115 112 103 95 100 50 Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M100 50 C78 65 65 90 68 118 C85 112 97 95 100 50 Z" stroke="currentColor" strokeWidth="1.6" />
      <path d="M100 118 C130 112 156 125 166 150 C140 156 116 144 100 118 Z" stroke="currentColor" strokeWidth="1.5" />
      <path d="M100 135 C70 128 44 140 34 166 C60 172 84 160 100 135 Z" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="100" cy="40" r="8" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function CornerFiligree({
  color,
  className,
}: {
  color: string;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      className={`w-9 h-9 sm:w-11 sm:h-11 pointer-events-none ${className || ""}`}
      aria-hidden="true"
    >
      <path
        d="M6 58V16C6 10.477 10.477 6 16 6H58"
        stroke={color}
        strokeWidth="1"
      />
      <path
        d="M12 42C12 24 24 12 42 12"
        stroke={color}
        strokeWidth="0.85"
        strokeDasharray="2 3"
      />
      <path
        d="M15 26C19 20 24 16 31 15C26 21 21 26 15 26Z"
        stroke={color}
        strokeWidth="0.85"
      />
      <circle cx="12" cy="12" r="1.8" fill={color} />
    </svg>
  );
}

export default function BotanicalLetter({
  flowerId,
  flowerIds,
  recipientName,
  recipientRelation,
  senderName,
  occasion,
  letterTitle,
  letterBody,
  signature,
  sealColor,
  paperTone,
  dateLabel,
  footerSlot,
}: BotanicalLetterProps) {
  const bouquetIds = flowerIds && flowerIds.length > 0 ? flowerIds : [flowerId];
  const spec = getSpecimenById(bouquetIds[0]);
  const bouquetLabel = bouquetIds.map((id) => getSpecimenById(id).name).join(" · ");
  const paper = getPaperTheme(paperTone);
  const seal = getSealTheme(sealColor);

  const paragraphs = letterBody
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const firstPara = paragraphs[0] || letterBody;
  const useDropCap = /^[\p{L}]/u.test(firstPara) && firstPara.length >= 40 && !firstPara.includes("\n");

  return (
    <article
      className={`print-letter-card animate-letter-unfold select-text relative overflow-hidden rounded-lg border px-7 py-8 sm:px-12 sm:py-11 ${paper.cardClass}`}
      style={{
        ...paper.cardStyle,
        boxShadow:
          "0 26px 70px rgba(0, 0, 0, 0.72), 0 4px 14px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.25)",
      }}
    >
      {/* Subtle cotton paper grain */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.045] mix-blend-multiply"
        style={{
          backgroundImage:
            "radial-gradient(rgba(0,0,0,0.45) 0.6px, transparent 0.6px)",
          backgroundSize: "6px 6px",
        }}
      />

      {/* Delicate unfolded-paper horizontal crease */}
      <div
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[1px] opacity-20"
        style={{
          background:
            "linear-gradient(90deg, transparent 0%, rgba(0,0,0,0.18) 20%, rgba(0,0,0,0.22) 50%, rgba(0,0,0,0.18) 80%, transparent 100%)",
          boxShadow: "0 1px 0 rgba(255,255,255,0.25)",
        }}
      />

      {/* Printed inner hairline rule directly on the sheet */}
      <div
        className={`pointer-events-none absolute inset-3 sm:inset-4 rounded-sm border ${paper.innerBorderClass}`}
      />

      {/* Corner botanical filigree printed on the sheet */}
      <CornerFiligree
        color={paper.ornamentColor}
        className="absolute top-3.5 left-3.5 sm:top-4.5 sm:left-4.5"
      />
      <CornerFiligree
        color={paper.ornamentColor}
        className="absolute top-3.5 right-3.5 sm:top-4.5 sm:right-4.5 scale-x-[-1]"
      />
      <CornerFiligree
        color={paper.ornamentColor}
        className="absolute bottom-3.5 left-3.5 sm:bottom-4.5 sm:left-4.5 scale-y-[-1]"
      />
      <CornerFiligree
        color={paper.ornamentColor}
        className="absolute bottom-3.5 right-3.5 sm:bottom-4.5 sm:right-4.5 scale-[-1]"
      />

      {/* Pressed botanical watermark */}
      <SpecimenWatermark flowerId={spec.id} />

      {/* Letter Content */}
      <div className="relative z-10">
        {/* Header: Classic Letterpress Stamp & Wax Seal */}
        <header
          className={`flex items-start justify-between gap-4 pb-4 mb-6 border-b ${paper.dividerClass}`}
        >
          <div className="space-y-1.5 pt-0.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <span
                className={`text-[10px] font-mono uppercase tracking-[0.24em] font-medium ${paper.mutedClass}`}
              >
                {occasion}
              </span>
              <span className={`text-[10px] ${paper.mutedClass}`}>·</span>
              <span
                className={`text-[10px] font-mono uppercase tracking-[0.18em] ${paper.mutedClass}`}
              >
                {dateLabel}
              </span>
            </div>

            <p
              className={`font-serif-botanical italic text-base sm:text-lg ${paper.mutedClass}`}
            >
              For {recipientName}
              {recipientRelation ? ` — ${recipientRelation}` : ""}
            </p>
          </div>

          <div className="shrink-0">
            <WaxSeal sealId={sealColor} size="sm" />
          </div>
        </header>

        {/* Letter Greeting & Ornamental Divider */}
        <div className="mb-5">
          <h2
            className={`font-serif-botanical text-3xl sm:text-[38px] font-medium leading-[1.12] tracking-tight ${paper.titleClass}`}
          >
            {letterTitle}
          </h2>
          <div className="mt-3 flex items-center gap-2.5">
            <span
              className="h-[1px] w-10"
              style={{ background: seal.accentHex, opacity: 0.7 }}
            />
            <span
              className="w-1.5 h-1.5 rotate-45"
              style={{ background: seal.accentHex, opacity: 0.85 }}
            />
            <span className={`h-[1px] flex-1 border-b ${paper.dividerClass}`} />
          </div>
        </div>

        {/* Letter Body with Drop-Cap First Paragraph */}
        <div className="space-y-4">
          {(paragraphs.length > 0 ? paragraphs : [letterBody]).map((para, idx) => (
            <p
              key={idx}
              className={`font-serif-botanical text-[19px] sm:text-[21px] leading-[1.75] whitespace-pre-wrap ${
                paper.bodyClass
              } ${
                idx === 0 && useDropCap
                  ? `first-letter:float-left first-letter:mr-2.5 first-letter:mt-1 first-letter:text-[46px] sm:first-letter:text-[52px] first-letter:leading-[0.82] first-letter:font-semibold ${paper.dropCapClass}`
                  : ""
              }`}
            >
              {para}
            </p>
          ))}
        </div>

        {/* Signature & Specimen Footnote */}
        <footer
          className={`mt-9 pt-5 border-t ${paper.dividerClass} flex flex-col sm:flex-row sm:items-end justify-between gap-4`}
        >
          <div>
            {signature && (
              <p
                className={`font-serif-botanical italic text-base sm:text-lg ${paper.mutedClass}`}
              >
                {signature}
              </p>
            )}
            <p
              className={`font-serif-botanical text-2xl sm:text-3xl font-medium tracking-tight mt-0.5 ${paper.titleClass}`}
            >
              {senderName}
            </p>
          </div>

          <div className="sm:text-right">
            <p
              className={`text-[10px] uppercase tracking-[0.2em] font-mono ${paper.mutedClass}`}
            >
              {bouquetIds.length > 1 ? `Bouquet · ${bouquetLabel}` : `Specimen · ${spec.name}`}
            </p>
            <p
              className={`font-serif-botanical italic text-sm ${paper.mutedClass}`}
            >
              {spec.symbolism}
            </p>
          </div>
        </footer>

        {footerSlot && (
          <div className={`no-print mt-6 pt-5 border-t ${paper.dividerClass}`}>
            {footerSlot}
          </div>
        )}
      </div>
    </article>
  );
}
