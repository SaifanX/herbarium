"use client";

import { useCallback, useEffect, useState } from "react";
import HerbariumCanvas from "@/components/herbarium/HerbariumCanvas";
import GiftComposerModal from "@/components/herbarium/GiftComposerModal";
import SentBouquetsDrawer from "@/components/herbarium/SentBouquetsDrawer";
import { SPECIMENS, getSpecimenById } from "@/lib/herbarium/specimens";
import { loadSavedSentGifts, SavedSentGift } from "@/components/herbarium/theme";
import { Feather, Send, Star } from "lucide-react";

export default function HerbariumStudio() {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showThreads, setShowThreads] = useState(true);
  const [paused, setPaused] = useState(false);
  const [hudHidden, setHudHidden] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);
  const [grains, setGrains] = useState(0);
  const [hintDismissed, setHintDismissed] = useState(false);

  const [composerOpen, setComposerOpen] = useState(false);
  const [sentDrawerOpen, setSentDrawerOpen] = useState(false);
  const [savedGifts, setSavedGifts] = useState<SavedSentGift[]>([]);

  useEffect(() => {
    setSavedGifts(loadSavedSentGifts());
    const timer = setTimeout(() => setHintDismissed(true), 7500);
    return () => clearTimeout(timer);
  }, []);

  const spec = SPECIMENS[currentIdx];

  const selectSpecimenById = useCallback((id: string) => {
    const idx = SPECIMENS.findIndex((s) => s.id === id);
    if (idx !== -1) setCurrentIdx(idx);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (composerOpen || sentDrawerOpen) {
        if (e.key === "Escape") {
          setComposerOpen(false);
          setSentDrawerOpen(false);
        }
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;

      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      } else if (e.key.toLowerCase() === "h") {
        setHudHidden((h) => !h);
      } else if (e.key >= "1" && e.key <= String(SPECIMENS.length)) {
        setCurrentIdx(Number(e.key) - 1);
      } else if (e.key === "ArrowRight") {
        setCurrentIdx((i) => (i + 1) % SPECIMENS.length);
      } else if (e.key === "ArrowLeft") {
        setCurrentIdx((i) => (i + SPECIMENS.length - 1) % SPECIMENS.length);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [composerOpen, sentDrawerOpen]);

  const modalActive = composerOpen || sentDrawerOpen;

  return (
    <div className="relative w-full h-full">
      <HerbariumCanvas
        specimenId={spec.id}
        showThreads={showThreads}
        paused={paused}
        resetSignal={resetSignal}
        interactive={!modalActive}
        onPointCountChange={setGrains}
        onFirstInteract={() => setHintDismissed(true)}
      />

      {/* Top-Left Specimen Title Overlay */}
      <header
        className={`fixed top-4 left-4 sm:top-6 sm:left-7 z-20 pointer-events-none max-w-[66vw] sm:max-w-sm transition-all duration-500 ${
          hudHidden ? "opacity-0 translate-y-2" : "opacity-100 translate-y-0"
        }`}
      >
        <div className="flex items-center gap-2.5 mb-1">
          <span className="text-[10px] sm:text-[11px] tracking-[0.26em] uppercase text-white/50 font-medium">
            Specimen 0{currentIdx + 1} / 0{SPECIMENS.length}
          </span>
          <span className="h-[1px] w-6 bg-white/20" />
          <span className="text-[10px] tracking-[0.12em] text-white/40 font-mono">
            {Math.round(grains / 1000)}k grains
          </span>
        </div>
        <h1 className="font-serif-botanical text-3xl sm:text-5xl font-normal tracking-tight text-white leading-[1.02] drop-shadow-md">
          {spec.name}
        </h1>
        <p className="font-serif-botanical italic text-base sm:text-lg text-white/65 mt-0.5">
          {spec.latin}
        </p>
        <p className="hidden sm:block text-xs text-white/45 mt-1.5 leading-relaxed max-w-xs">
          {spec.desc}
        </p>
      </header>

      {/* Top-Right Controls & Gift Letter CTA */}
      <div
        className={`fixed top-4 right-4 sm:top-6 sm:right-7 z-20 flex flex-wrap items-center justify-end gap-1.5 transition-all duration-500 ${
          hudHidden ? "opacity-0 pointer-events-none translate-y-2" : "opacity-100 translate-y-0"
        }`}
      >
        <button
          type="button"
          onClick={() => setComposerOpen(true)}
          className="px-3.5 py-1.5 rounded-full bg-white text-zinc-950 hover:bg-zinc-200 transition flex items-center gap-1.5 text-[11px] sm:text-xs font-medium shadow-[0_0_22px_rgba(255,255,255,0.22)] cursor-pointer"
        >
          <Feather className="w-3.5 h-3.5" />
          <span>Write Letter &amp; Gift</span>
        </button>

        {savedGifts.length > 0 && (
          <button
            type="button"
            onClick={() => setSentDrawerOpen(true)}
            className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/85 hover:text-white hover:bg-white/10 transition flex items-center gap-1.5 cursor-pointer"
            title="View your sent bouquets & live replies"
          >
            <Send className="w-3 h-3 text-white/70" />
            <span className="hidden sm:inline">Sent</span>
            <span className="rounded-full bg-white/15 px-1.5 py-0.2 text-[10px] font-mono">
              {savedGifts.length}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowThreads((t) => !t)}
          className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/80 hover:text-white hover:bg-white/10 transition flex items-center gap-1.5 cursor-pointer"
          title="Toggle gossamer threads"
        >
          <span
            className={`w-1.5 h-1.5 rounded-full ${
              showThreads ? "bg-emerald-300" : "bg-white/25"
            }`}
          />
          <span className="hidden sm:inline">Threads</span>
        </button>

        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title="Pause / Resume motion (Space)"
        >
          {paused ? "Resume" : "Pause"}
        </button>

        <button
          type="button"
          onClick={() => setResetSignal((n) => n + 1)}
          className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/80 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title="Reset camera orientation"
        >
          Reset
        </button>

        <button
          type="button"
          onClick={() => setHudHidden(true)}
          className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/70 hover:text-white hover:bg-white/10 transition cursor-pointer"
          title="Hide interface (H)"
        >
          Hide
        </button>

        <a
          href="https://github.com/SaifanX/herbarium"
          target="_blank"
          rel="noopener noreferrer"
          className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/80 hover:text-amber-200 hover:bg-white/10 transition inline-flex items-center gap-1.5"
          title="Star Herbarium on GitHub"
          aria-label="Star Herbarium on GitHub"
        >
          <Star className="w-3 h-3 text-amber-300/90" />
          <span className="hidden sm:inline">Star</span>
        </a>
      </div>

      {/* Restore UI Button */}
      <button
        type="button"
        onClick={() => setHudHidden(false)}
        className={`fixed top-4 right-4 sm:top-6 sm:right-7 z-30 herbarium-glass px-3.5 py-1.5 rounded-full text-xs text-white/75 hover:text-white transition cursor-pointer ${
          hudHidden ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
      >
        Show Herbarium
      </button>

      {/* Subtle Interaction Hint */}
      <div
        className={`fixed bottom-20 sm:bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-none transition-opacity duration-700 ${
          hintDismissed || hudHidden ? "opacity-0" : "opacity-100"
        }`}
      >
        <div className="px-3.5 py-1.5 rounded-full bg-black/45 border border-white/10 backdrop-blur-md text-[11px] sm:text-xs text-white/60 whitespace-nowrap tracking-wide">
          Move cursor gently across petals · Drag to orbit · Scroll to zoom
        </div>
      </div>

      {/* Bottom Flower Library Selector Dock */}
      <nav
        aria-label="Flower Specimen Library"
        className={`fixed bottom-4 sm:bottom-6 left-1/2 -translate-x-1/2 z-20 w-[94vw] sm:w-auto max-w-full transition-all duration-500 ${
          hudHidden ? "opacity-0 pointer-events-none translate-y-2" : "opacity-100 translate-y-0"
        }`}
      >
        <div className="herbarium-glass rounded-full p-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar">
          {SPECIMENS.map((item, idx) => {
            const selected = idx === currentIdx;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentIdx(idx)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs sm:text-[13px] font-normal whitespace-nowrap cursor-pointer transition-all duration-300 ${
                  selected
                    ? "bg-white/16 border-white/40 text-white shadow-[0_0_22px_rgba(255,255,255,0.12)]"
                    : "border-transparent text-white/75 hover:bg-white/10 hover:border-white/25 hover:text-white"
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{
                    background: item.dot,
                    boxShadow: `0 0 8px ${item.dot}99`,
                  }}
                />
                <span>{item.name}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Gift Composer Modal */}
      <GiftComposerModal
        open={composerOpen}
        initialFlowerId={getSpecimenById(spec.id).id}
        onSelectFlower={selectSpecimenById}
        onClose={() => setComposerOpen(false)}
        onCreated={(updated) => setSavedGifts(updated)}
      />

      {/* Sent Bouquets Tracker Drawer */}
      <SentBouquetsDrawer
        open={sentDrawerOpen}
        savedGifts={savedGifts}
        onClose={() => setSentDrawerOpen(false)}
      />
    </div>
  );
}
