import type { CSSProperties } from "react";

export interface SealTheme {
  id: string;
  label: string;
  bg: string;
  ring: string;
  glow: string;
  text: string;
  accentHex: string;
}

export const SEAL_THEMES: SealTheme[] = [
  {
    id: "crimson",
    label: "Velvet Crimson",
    bg: "radial-gradient(circle at 32% 28%, #fb7185 0%, #e11d48 28%, #881337 74%, #4c0519 100%)",
    ring: "rgba(244, 63, 94, 0.55)",
    glow: "0 10px 30px rgba(225, 29, 72, 0.45)",
    text: "#fff1f2",
    accentHex: "#e11d48",
  },
  {
    id: "gold",
    label: "Antique Gold",
    bg: "radial-gradient(circle at 32% 28%, #fde68a 0%, #f59e0b 30%, #b45309 74%, #78350f 100%)",
    ring: "rgba(251, 191, 36, 0.55)",
    glow: "0 10px 30px rgba(245, 158, 11, 0.4)",
    text: "#fffbeb",
    accentHex: "#d97706",
  },
  {
    id: "ivory",
    label: "Pearl Ivory",
    bg: "radial-gradient(circle at 32% 28%, #ffffff 0%, #f5f5f4 35%, #d6d3d1 78%, #a8a29e 100%)",
    ring: "rgba(245, 245, 244, 0.55)",
    glow: "0 10px 28px rgba(245, 245, 244, 0.3)",
    text: "#292524",
    accentHex: "#d6d3d1",
  },
  {
    id: "sapphire",
    label: "Moon Sapphire",
    bg: "radial-gradient(circle at 32% 28%, #7dd3fc 0%, #0284c7 35%, #0369a1 74%, #0c4a6e 100%)",
    ring: "rgba(56, 189, 248, 0.55)",
    glow: "0 10px 30px rgba(56, 189, 248, 0.42)",
    text: "#f0f9ff",
    accentHex: "#0284c7",
  },
  {
    id: "amethyst",
    label: "Wisteria Violet",
    bg: "radial-gradient(circle at 32% 28%, #e9d5ff 0%, #a855f7 32%, #7e22ce 74%, #3b0764 100%)",
    ring: "rgba(192, 132, 252, 0.55)",
    glow: "0 10px 30px rgba(168, 85, 247, 0.42)",
    text: "#faf5ff",
    accentHex: "#9333ea",
  },
  {
    id: "sakura",
    label: "Blush Sakura",
    bg: "radial-gradient(circle at 32% 28%, #ffe4e6 0%, #f472b6 34%, #db2777 74%, #831843 100%)",
    ring: "rgba(244, 114, 182, 0.55)",
    glow: "0 10px 30px rgba(244, 114, 182, 0.42)",
    text: "#fff1f2",
    accentHex: "#db2777",
  },
];

export function getSealTheme(id: string): SealTheme {
  return SEAL_THEMES.find((s) => s.id === id) || SEAL_THEMES[0];
}

export interface PaperTheme {
  id: string;
  label: string;
  cardClass: string;
  cardStyle: CSSProperties;
  innerBorderClass: string;
  dividerClass: string;
  titleClass: string;
  bodyClass: string;
  mutedClass: string;
  badgeClass: string;
  pillInactiveClass: string;
  inputClass: string;
  actionBtnClass: string;
  ornamentColor: string;
  dropCapClass: string;
}

export const PAPER_THEMES: PaperTheme[] = [
  {
    id: "obsidian",
    label: "Midnight Glass",
    cardClass: "text-zinc-100 backdrop-blur-2xl",
    cardStyle: {
      background:
        "radial-gradient(circle at 18% 12%, rgba(255,255,255,0.05) 0%, transparent 45%), linear-gradient(180deg, rgba(14,15,24,0.92) 0%, rgba(9,10,16,0.94) 100%)",
      borderColor: "rgba(255, 255, 255, 0.16)",
      boxShadow: "0 32px 100px rgba(0, 0, 0, 0.9)",
    },
    innerBorderClass: "border-white/10",
    dividerClass: "border-white/15",
    titleClass: "text-white",
    bodyClass: "text-zinc-200",
    mutedClass: "text-white/55",
    badgeClass: "bg-white/15 border-white/25 text-white",
    pillInactiveClass: "border-white/15 text-white/60 hover:text-white hover:border-white/30",
    inputClass:
      "border-white/15 bg-white/5 text-white placeholder:text-white/40 focus:border-white/40",
    actionBtnClass: "border-white/20 bg-white text-zinc-950 hover:bg-zinc-200",
    ornamentColor: "rgba(255, 255, 255, 0.24)",
    dropCapClass: "first-letter:text-white",
  },
  {
    id: "parchment",
    label: "Warm Vellum",
    cardClass: "text-[#2c241b] backdrop-blur-xl",
    cardStyle: {
      background:
        "radial-gradient(circle at 16% 12%, rgba(255,255,255,0.65) 0%, transparent 48%), radial-gradient(circle at 86% 85%, rgba(175,136,82,0.12) 0%, transparent 52%), linear-gradient(180deg, #fcf8f0 0%, #f6eedf 52%, #efe4cf 100%)",
      borderColor: "#d5c2a4",
      boxShadow: "0 32px 100px rgba(0, 0, 0, 0.85)",
    },
    innerBorderClass: "border-[#c7b190]",
    dividerClass: "border-[#d8c8af]",
    titleClass: "text-[#1d160e]",
    bodyClass: "text-[#352a1e]",
    mutedClass: "text-[#78654e]",
    badgeClass: "bg-[#e7dac4] border-[#c4af8f] text-[#2c241b]",
    pillInactiveClass:
      "border-[#d2c0a5] text-[#78654e] hover:text-[#2c241b] hover:border-[#ab9575]",
    inputClass:
      "border-[#d2c1a7] bg-[#faf4e8] text-[#2c241b] placeholder:text-[#8c7b65] focus:border-[#9f8b70]",
    actionBtnClass: "border-[#2c241b] bg-[#2c241b] text-[#fbf6ec] hover:bg-[#3f3428]",
    ornamentColor: "rgba(120, 101, 78, 0.36)",
    dropCapClass: "first-letter:text-[#1d160e]",
  },
  {
    id: "moonlight",
    label: "Moonlit Silk",
    cardClass: "text-slate-100 backdrop-blur-2xl",
    cardStyle: {
      background:
        "radial-gradient(circle at 20% 12%, rgba(125,211,252,0.12) 0%, transparent 48%), radial-gradient(circle at 84% 86%, rgba(192,132,252,0.08) 0%, transparent 52%), linear-gradient(180deg, rgba(19,25,44,0.93) 0%, rgba(11,15,29,0.95) 100%)",
      borderColor: "rgba(186, 230, 253, 0.24)",
      boxShadow: "0 32px 100px rgba(2, 10, 30, 0.9)",
    },
    innerBorderClass: "border-sky-200/15",
    dividerClass: "border-sky-200/15",
    titleClass: "text-sky-50",
    bodyClass: "text-slate-200",
    mutedClass: "text-sky-200/60",
    badgeClass: "bg-sky-300/15 border-sky-200/30 text-sky-100",
    pillInactiveClass:
      "border-sky-200/20 text-sky-200/60 hover:text-sky-100 hover:border-sky-200/40",
    inputClass:
      "border-sky-200/20 bg-sky-200/10 text-sky-50 placeholder:text-sky-200/40 focus:border-sky-200/50",
    actionBtnClass: "border-sky-100 bg-sky-100 text-slate-950 hover:bg-white",
    ornamentColor: "rgba(186, 230, 253, 0.28)",
    dropCapClass: "first-letter:text-sky-50",
  },
];

export function getPaperTheme(id: string): PaperTheme {
  return PAPER_THEMES.find((p) => p.id === id) || PAPER_THEMES[0];
}

export const OCCASIONS = [
  "Just because",
  "Love note",
  "Birthday",
  "Thank you",
  "Missing you",
  "Anniversary",
  "Congrats",
  "Sorry",
];

export const REACTIONS = [
  { id: "Touched", label: "Made my day" },
  { id: "Smiling", label: "Smiling" },
  { id: "Grateful", label: "Thank you" },
  { id: "Heartfelt", label: "Keeping this" },
];

export const PETAL_TINTS = [
  { id: "natural", label: "Natural", dot: "#e4e4e7" },
  { id: "moonlight-gold", label: "Moonlight Gold", dot: "#fde68a" },
  { id: "twilight-rose", label: "Twilight Rose", dot: "#fda4af" },
  { id: "celadon-mist", label: "Celadon Mist", dot: "#6ee7b7" },
  { id: "starlight-blue", label: "Starlight Blue", dot: "#7dd3fc" },
];

export interface SavedSentGift {
  slug: string;
  senderToken?: string;
  recipientName: string;
  flowerId: string;
  flowerIds?: string[];
  petalTint?: string;
  occasion: string;
  createdAt: number;
}

const STORAGE_KEY = "herbarium_sent_bouquets_v1";
const DRAFT_STORAGE_KEY = "herbarium_letter_draft_v1";

export interface LetterDraft {
  flowerIds: string[];
  petalTint: string;
  recipientName: string;
  recipientRelation: string;
  senderName: string;
  occasion: string;
  letterTitle: string;
  letterBody: string;
  signature: string;
  sealColor: string;
  paperTone: string;
  showThreads: boolean;
}

export function loadSavedSentGifts(): SavedSentGift[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function getSenderTokenForSlug(slug: string): string | undefined {
  const list = loadSavedSentGifts();
  return list.find((g) => g.slug === slug)?.senderToken;
}

export function saveSentGift(entry: SavedSentGift): SavedSentGift[] {
  const existing = loadSavedSentGifts().filter((g) => g.slug !== entry.slug);
  const next = [entry, ...existing].slice(0, 30);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeSavedSentGift(slug: string): SavedSentGift[] {
  const next = loadSavedSentGifts().filter((g) => g.slug !== slug);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function loadLetterDraft(): Partial<LetterDraft> | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch {
    return null;
  }
}

export function saveLetterDraft(draft: LetterDraft): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearLetterDraft(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // Ignore
  }
}
