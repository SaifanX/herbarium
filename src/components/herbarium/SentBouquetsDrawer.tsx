"use client";

import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { getSpecimenById } from "@/lib/herbarium/specimens";
import { SavedSentGift, getSealTheme, removeSavedSentGift } from "@/components/herbarium/theme";
import {
  Check,
  Clock,
  Cloud,
  CloudUpload,
  Copy,
  ExternalLink,
  Heart,
  KeyRound,
  Mail,
  MailOpen,
  Trash2,
  X,
} from "lucide-react";
import Link from "next/link";

interface SentBouquetsDrawerProps {
  open: boolean;
  savedGifts: SavedSentGift[];
  onRemove?: (updated: SavedSentGift[]) => void;
  onOpenAuth?: () => void;
  onClose: () => void;
}

export default function SentBouquetsDrawer({
  open,
  savedGifts,
  onRemove,
  onOpenAuth,
  onClose,
}: SentBouquetsDrawerProps) {
  const [tab, setTab] = useState<"sent" | "received">("sent");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [claimingSlug, setClaimingSlug] = useState<string | null>(null);

  const currentUser = useQuery(api.users.currentUser);
  const cloudSent = useQuery(
    api.gifts.listMySentGifts,
    open && currentUser ? {} : "skip"
  );
  const cloudReceived = useQuery(
    api.gifts.listMyReceivedGifts,
    open && currentUser ? {} : "skip"
  );
  const claimGift = useMutation(api.gifts.claimGift);

  const guestSlugs = savedGifts.map((g) => g.slug);
  const guestSummaries = useQuery(
    api.gifts.getSentSummaries,
    open && guestSlugs.length > 0 ? { slugs: guestSlugs } : "skip"
  );

  if (!open) return null;

  const cloudSlugSet = new Set((cloudSent || []).map((g) => g.slug));
  const unclaimedLocal = savedGifts.filter((g) => !cloudSlugSet.has(g.slug));
  const guestMap = new Map((guestSummaries || []).map((s) => [s.slug, s]));

  const copyUrl = async (slug: string, senderToken?: string) => {
    const url = senderToken
      ? `${window.location.origin}/gift/${slug}?key=${senderToken}`
      : `${window.location.origin}/gift/${slug}`;
    const tag = senderToken ? `key:${slug}` : `pub:${slug}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKey(tag);
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const handleClaim = async (item: SavedSentGift) => {
    if (!item.senderToken) return;
    setClaimingSlug(item.slug);
    try {
      const res = await claimGift({ slug: item.slug, senderToken: item.senderToken });
      if (res.ok) {
        onRemove?.(removeSavedSentGift(item.slug));
      }
    } catch {
      // Ignore invalid token / already claimed
    } finally {
      setClaimingSlug(null);
    }
  };

  const renderStatusBadge = (item: {
    revokedAt?: number;
    openedAt?: number;
    openCount: number;
    deliverAt?: number;
  }) => {
    const isRevoked = Boolean(item.revokedAt);
    const isOpened = Boolean(item.openedAt);
    const isScheduled = Boolean(item.deliverAt && item.deliverAt > Date.now() && !isOpened);

    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-medium border shrink-0 ${
          isRevoked
            ? "border-rose-400/30 bg-rose-400/10 text-rose-200"
            : isOpened
            ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-200"
            : isScheduled
            ? "border-amber-300/30 bg-amber-300/10 text-amber-200"
            : "border-white/15 bg-white/5 text-white/60"
        }`}
      >
        {isRevoked ? (
          <span>Recalled</span>
        ) : isOpened ? (
          <>
            <MailOpen className="w-3 h-3" />
            <span>Opened ({item.openCount || 1})</span>
          </>
        ) : isScheduled ? (
          <>
            <Clock className="w-3 h-3" />
            <span>Scheduled</span>
          </>
        ) : (
          <>
            <Mail className="w-3 h-3" />
            <span>Sealed</span>
          </>
        )}
      </span>
    );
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
            <h2 className="font-serif-botanical text-2xl text-white">Your Bouquets</h2>
            <p className="text-xs text-white/45 flex items-center gap-1.5 mt-0.5">
              <Cloud className={`w-3 h-3 ${currentUser ? "text-emerald-300" : "text-white/35"}`} />
              <span>
                {currentUser
                  ? `Synced in Convex as ${currentUser.username}`
                  : "Guest browser storage · Sign in to sync"}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/65 hover:bg-white/12 hover:text-white transition cursor-pointer"
            aria-label="Close bouquets drawer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cloud sync sign-in banner for guests */}
        {!currentUser && onOpenAuth && (
          <div className="mt-4 rounded-2xl border border-emerald-400/20 bg-emerald-400/[0.06] p-3.5 flex items-center justify-between gap-3">
            <p className="text-[11px] text-white/75 leading-snug">
              Keep your sent letters, drafts &amp; received bouquets safely in Convex across devices.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="rounded-full bg-white text-zinc-950 font-medium px-3 py-1.5 text-[11px] hover:bg-zinc-200 transition cursor-pointer shrink-0"
            >
              Sign In
            </button>
          </div>
        )}

        {/* Sent / Received Tabs */}
        <div className="mt-4 grid grid-cols-2 gap-1 rounded-full border border-white/10 bg-white/[0.03] p-1">
          <button
            type="button"
            onClick={() => setTab("sent")}
            className={`rounded-full py-1.5 text-xs transition cursor-pointer ${
              tab === "sent" ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
            }`}
          >
            Sent ({(cloudSent?.length || 0) + unclaimedLocal.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("received")}
            className={`rounded-full py-1.5 text-xs transition cursor-pointer ${
              tab === "received" ? "bg-white/15 text-white" : "text-white/55 hover:text-white"
            }`}
          >
            Received ({cloudReceived?.length || 0})
          </button>
        </div>

        {tab === "sent" ? (
          <div className="mt-5 space-y-3">
            {/* Cloud-synced sent bouquets */}
            {cloudSent &&
              cloudSent.map((item) => {
                const flowerIds =
                  item.flowerIds && item.flowerIds.length > 0
                    ? item.flowerIds
                    : [item.flowerId];
                const bouquetText = flowerIds
                  .map((id) => getSpecimenById(id).name)
                  .join(" · ");
                const seal = getSealTheme(item.sealColor);

                return (
                  <div
                    key={item.slug}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border"
                          style={{ background: seal.bg, borderColor: seal.ring }}
                        />
                        <div>
                          <p className="font-serif-botanical text-xl text-white leading-tight">
                            For {item.recipientName}
                          </p>
                          <p className="text-[11px] text-white/50">
                            {bouquetText} · {item.occasion}
                          </p>
                        </div>
                      </div>
                      {renderStatusBadge(item)}
                    </div>

                    {item.replyNote && (
                      <div className="rounded-xl border border-rose-300/20 bg-rose-400/10 p-3 text-xs text-rose-100 space-y-1">
                        <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-rose-200/80">
                          <Heart className="w-3 h-3" />
                          <span>Reply ({item.replyReaction || "Heartfelt"})</span>
                        </div>
                        <p className="font-serif-botanical text-base italic leading-snug">
                          &ldquo;{item.replyNote}&rdquo;
                        </p>
                      </div>
                    )}

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => copyUrl(item.slug)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-3 py-1.5 text-[11px] text-white/80 hover:bg-white/10 transition cursor-pointer"
                      >
                        {copiedKey === `pub:${item.slug}` ? (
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
                        href={`/gift/${item.slug}`}
                        className="inline-flex items-center gap-1 text-[11px] text-white/70 hover:text-white transition"
                      >
                        <span>Open Sender View</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}

            {/* Guest / legacy local bouquets (with one-click Claim to Cloud when signed in) */}
            {unclaimedLocal.map((localItem) => {
              const live = guestMap.get(localItem.slug);
              const flowerIds =
                live?.flowerIds && live.flowerIds.length > 0
                  ? live.flowerIds
                  : localItem.flowerIds && localItem.flowerIds.length > 0
                  ? localItem.flowerIds
                  : [live?.flowerId || localItem.flowerId];
              const bouquetText = flowerIds.map((id) => getSpecimenById(id).name).join(" · ");
              const seal = getSealTheme(live?.sealColor || "crimson");

              return (
                <div
                  key={localItem.slug}
                  className="rounded-2xl border border-amber-300/15 bg-white/[0.03] p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full shrink-0 border"
                        style={{ background: seal.bg, borderColor: seal.ring }}
                      />
                      <div>
                        <p className="font-serif-botanical text-xl text-white leading-tight">
                          For {live?.recipientName || localItem.recipientName}
                        </p>
                        <p className="text-[11px] text-white/50">
                          {bouquetText} · {live?.occasion || localItem.occasion}
                        </p>
                      </div>
                    </div>
                    {renderStatusBadge({
                      revokedAt: live?.revokedAt,
                      openedAt: live?.openedAt,
                      openCount: live?.openCount || 0,
                      deliverAt: live?.deliverAt,
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      {currentUser && localItem.senderToken && (
                        <button
                          type="button"
                          disabled={claimingSlug === localItem.slug}
                          onClick={() => handleClaim(localItem)}
                          className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1.5 text-[11px] text-emerald-200 hover:bg-emerald-400/20 transition cursor-pointer"
                        >
                          <CloudUpload className="w-3 h-3" />
                          <span>
                            {claimingSlug === localItem.slug ? "Syncing..." : "Move to Cloud"}
                          </span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => copyUrl(localItem.slug)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/5 px-2.5 py-1.5 text-[11px] text-white/80 hover:bg-white/10 transition cursor-pointer"
                      >
                        {copiedKey === `pub:${localItem.slug}` ? (
                          <Check className="w-3 h-3 text-emerald-300" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>Link</span>
                      </button>
                      {!currentUser && localItem.senderToken && (
                        <button
                          type="button"
                          onClick={() => copyUrl(localItem.slug, localItem.senderToken)}
                          title="Copy private sender key link"
                          className="inline-flex items-center gap-1 rounded-full border border-amber-200/20 bg-amber-200/5 px-2.5 py-1.5 text-[11px] text-amber-200/85 hover:bg-amber-200/15 transition cursor-pointer"
                        >
                          {copiedKey === `key:${localItem.slug}` ? (
                            <Check className="w-3 h-3 text-emerald-300" />
                          ) : (
                            <KeyRound className="w-3 h-3" />
                          )}
                          <span>Key</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onRemove?.(removeSavedSentGift(localItem.slug))}
                        title="Remove from local list"
                        className="inline-flex items-center justify-center w-7 h-7 rounded-full border border-white/10 text-white/40 hover:text-rose-300 hover:border-rose-300/30 transition cursor-pointer"
                        aria-label="Remove saved bouquet"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>

                    <Link
                      href={`/gift/${localItem.slug}`}
                      className="inline-flex items-center gap-1 text-[11px] text-white/70 hover:text-white transition"
                    >
                      <span>Open</span>
                      <ExternalLink className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              );
            })}

            {(!cloudSent || cloudSent.length === 0) && unclaimedLocal.length === 0 && (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
                <p className="font-serif-botanical text-xl text-white/80">
                  No bouquets sent yet
                </p>
                <p className="text-xs text-white/45 mt-1.5 leading-relaxed">
                  Pick a flower specimen and click &ldquo;Write Letter &amp; Gift&rdquo; to seal a personal bouquet for someone.
                </p>
              </div>
            )}
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            {!currentUser ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center space-y-3">
                <p className="font-serif-botanical text-xl text-white/85">
                  Sign in to keep received letters
                </p>
                <p className="text-xs text-white/45 leading-relaxed">
                  Any wax-sealed bouquet you open while signed in is automatically saved here in Convex.
                </p>
                {onOpenAuth && (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="rounded-full bg-white text-zinc-950 font-medium px-4 py-2 text-xs hover:bg-zinc-200 transition cursor-pointer"
                  >
                    Sign In / Create Account
                  </button>
                )}
              </div>
            ) : !cloudReceived || cloudReceived.length === 0 ? (
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-center">
                <p className="font-serif-botanical text-xl text-white/80">
                  No received bouquets yet
                </p>
                <p className="text-xs text-white/45 mt-1.5 leading-relaxed">
                  When you open a flower letter link while signed in, it will appear in your cloud keepsake box here.
                </p>
              </div>
            ) : (
              cloudReceived.map((item) => {
                const flowerIds =
                  item.flowerIds && item.flowerIds.length > 0
                    ? item.flowerIds
                    : [item.flowerId];
                const bouquetText = flowerIds
                  .map((id) => getSpecimenById(id).name)
                  .join(" · ");
                const seal = getSealTheme(item.sealColor);

                return (
                  <div
                    key={item.slug}
                    className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border"
                          style={{ background: seal.bg, borderColor: seal.ring }}
                        />
                        <div>
                          <p className="font-serif-botanical text-xl text-white leading-tight">
                            From {item.senderName}
                          </p>
                          <p className="text-[11px] text-white/50">
                            {bouquetText} · {item.occasion}
                          </p>
                        </div>
                      </div>
                      <Link
                        href={`/gift/${item.slug}`}
                        className="inline-flex items-center gap-1 rounded-full border border-white/12 bg-white/5 px-3 py-1 text-[11px] text-white/80 hover:bg-white/10 transition shrink-0"
                      >
                        <span>Read</span>
                        <ExternalLink className="w-3 h-3" />
                      </Link>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
