"use client";

import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { getSpecimenById } from "@/lib/herbarium/specimens";
import { SavedSentGift, getSealTheme } from "@/components/herbarium/theme";
import { Check, Copy, ExternalLink, Heart, Mail, MailOpen, X } from "lucide-react";
import Link from "next/link";

interface SentBouquetsDrawerProps {
  open: boolean;
  savedGifts: SavedSentGift[];
  onClose: () => void;
}

export default function SentBouquetsDrawer({
  open,
  savedGifts,
  onClose,
}: SentBouquetsDrawerProps) {
  const [copiedSlug, setCopiedSlug] = useState<string | null>(null);

  const slugs = savedGifts.map((g) => g.slug);
  const summaries = useQuery(
    api.gifts.getSentSummaries,
    open && slugs.length > 0 ? { slugs } : "skip"
  );

  if (!open) return null;

  const summaryMap = new Map((summaries || []).map((s) => [s.slug, s]));

  const copyLink = async (slug: string) => {
    const url = `${window.location.origin}/gift/${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(slug);
      setTimeout(() => setCopiedSlug(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside className="relative h-full w-full max-w-md border-l border-white/12 bg-[#090a10]/95 p-5 sm:p-6 text-zinc-100 backdrop-blur-2xl overflow-y-auto shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div>
            <h2 className="font-serif-botanical text-2xl text-white">Sent Bouquets</h2>
            <p className="text-xs text-white/45">
              Live delivery receipts &amp; replies synced via Convex
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/65 hover:bg-white/12 hover:text-white transition cursor-pointer"
            aria-label="Close sent bouquets"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-5 space-y-3">
          {savedGifts.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
              <p className="font-serif-botanical text-xl text-white/80">
                No bouquets sent yet
              </p>
              <p className="text-xs text-white/45 mt-1.5 leading-relaxed">
                Pick a flower specimen and click &ldquo;Write Letter &amp; Gift&rdquo; to seal a personal bouquet for someone.
              </p>
            </div>
          ) : (
            savedGifts.map((localItem) => {
              const live = summaryMap.get(localItem.slug);
              const spec = getSpecimenById(live?.flowerId || localItem.flowerId);
              const seal = getSealTheme(live?.sealColor || "crimson");
              const isOpened = Boolean(live?.openedAt);

              return (
                <div
                  key={localItem.slug}
                  className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border"
                        style={{
                          background: seal.bg,
                          borderColor: seal.ring,
                        }}
                      />
                      <div>
                        <p className="font-serif-botanical text-xl text-white leading-tight">
                          For {live?.recipientName || localItem.recipientName}
                        </p>
                        <p className="text-[11px] text-white/50">
                          {spec.name} · {live?.occasion || localItem.occasion}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium border ${
                        isOpened
                          ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
                          : "border-white/15 bg-white/5 text-white/60"
                      }`}
                    >
                      {isOpened ? (
                        <>
                          <MailOpen className="w-3 h-3" />
                          <span>Opened ({live?.openCount || 1})</span>
                        </>
                      ) : (
                        <>
                          <Mail className="w-3 h-3" />
                          <span>Sealed</span>
                        </>
                      )}
                    </span>
                  </div>

                  {live?.replyNote && (
                    <div className="rounded-xl border border-rose-300/20 bg-rose-400/10 p-3 text-xs text-rose-100 space-y-1">
                      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-rose-200/80">
                        <Heart className="w-3 h-3" />
                        <span>Reply ({live.replyReaction || "Heartfelt"})</span>
                      </div>
                      <p className="font-serif-botanical text-base italic leading-snug">
                        &ldquo;{live.replyNote}&rdquo;
                      </p>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => copyLink(localItem.slug)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 py-1.5 text-[11px] text-white/80 hover:bg-white/10 transition cursor-pointer"
                    >
                      {copiedSlug === localItem.slug ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-300" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy Link</span>
                        </>
                      )}
                    </button>

                    <Link
                      href={`/gift/${localItem.slug}`}
                      className="inline-flex items-center gap-1 text-[11px] text-white/70 hover:text-white transition"
                    >
                      <span>Open Sender View</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
}
