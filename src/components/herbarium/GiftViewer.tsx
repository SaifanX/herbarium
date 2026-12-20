"use client";

import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import HerbariumCanvas from "@/components/herbarium/HerbariumCanvas";
import BotanicalLetter from "@/components/herbarium/BotanicalLetter";
import WaxSeal from "@/components/herbarium/WaxSeal";
import { getSpecimenById } from "@/lib/herbarium/specimens";
import { playWaxSealChime } from "@/lib/herbarium/chime";
import {
  OCCASIONS,
  PAPER_THEMES,
  PETAL_TINTS,
  REACTIONS,
  SEAL_THEMES,
  getPaperTheme,
  getSealTheme,
  getSenderTokenForSlug,
} from "@/components/herbarium/theme";
import {
  Check,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Feather,
  Flower2,
  Heart,
  KeyRound,
  Mail,
  MailOpen,
  Printer,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

interface GiftViewerProps {
  slug: string;
}

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const d = Math.floor(totalSec / 86400);
  const h = Math.floor((totalSec % 86400) / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (d > 0) return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  if (h > 0) return `${h}h ${pad(m)}m ${pad(s)}s`;
  return `${pad(m)}m ${pad(s)}s`;
}

export default function GiftViewer({ slug }: GiftViewerProps) {
  const [senderToken, setSenderToken] = useState<string | undefined>(undefined);
  const [tokenReady, setTokenReady] = useState(false);

  const [passcodeInput, setPasscodeInput] = useState("");
  const [submittedPasscode, setSubmittedPasscode] = useState<string | undefined>(
    undefined
  );
  const [wrongPasscode, setWrongPasscode] = useState(false);
  const [clockTick, setClockTick] = useState(0);
  const [countdownText, setCountdownText] = useState<string>("");

  const pendingUnlockRef = useRef(false);
  const passcodeFieldRef = useRef<HTMLInputElement | null>(null);

  // Load senderToken from localStorage (or ?key= query param) before querying
  useEffect(() => {
    let found = getSenderTokenForSlug(slug);
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const keyParam = params.get("key")?.trim();
      if (keyParam) found = keyParam;
    }
    setSenderToken(found);
    setTokenReady(true);
  }, [slug]);

  const gift = useQuery(
    api.gifts.getBySlug,
    tokenReady
      ? {
          slug,
          passcodeAttempt: submittedPasscode,
          senderToken,
          clockTick,
        }
      : "skip"
  );

  const replies = useQuery(
    api.gifts.getReplies,
    tokenReady && gift?.unlocked
      ? {
          slug,
          passcodeAttempt: submittedPasscode,
          senderToken,
          clockTick,
        }
      : "skip"
  );

  const markOpened = useMutation(api.gifts.markOpened);
  const sendReply = useMutation(api.gifts.sendReply);
  const updateGift = useMutation(api.gifts.updateGift);
  const revokeGift = useMutation(api.gifts.revokeGift);
  const claimGift = useMutation(api.gifts.claimGift);
  const currentUser = useQuery(api.users.currentUser);

  // -1 = full bouquet when multiple flowers are present; 0..n-1 = focused specimen
  const [activeFlowerIdx, setActiveFlowerIdx] = useState(-1);
  const [crackingSeal, setCrackingSeal] = useState(false);
  const [sealBroken, setSealBroken] = useState(false);
  const [letterMinimized, setLetterMinimized] = useState(false);
  const [showThreads, setShowThreads] = useState(true);
  const [paused, setPaused] = useState(false);
  const [resetSignal, setResetSignal] = useState(0);

  // Sender-only controls
  const [senderEnvelopePreview, setSenderEnvelopePreview] = useState(false);
  const [copiedKind, setCopiedKind] = useState<"recipient" | "sender" | null>(null);
  const [editingLetter, setEditingLetter] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [editSignature, setEditSignature] = useState("");
  const [editOccasion, setEditOccasion] = useState("");
  const [editSeal, setEditSeal] = useState("crimson");
  const [editPaper, setEditPaper] = useState("parchment");
  const [editTint, setEditTint] = useState("natural");
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);

  const [replyText, setReplyText] = useState("");
  const [replyReaction, setReplyReaction] = useState("Heartfelt");
  const [replySending, setReplySending] = useState(false);
  const [replyError, setReplyError] = useState<string | null>(null);
  const [replyJustSent, setReplyJustSent] = useState(false);

  useEffect(() => {
    if (gift && typeof gift.showThreads === "boolean") {
      setShowThreads(gift.showThreads);
    }
  }, [gift?.slug, gift?.showThreads]);

  // Live scheduled delivery countdown + automatic unlock tick
  useEffect(() => {
    if (!gift?.isScheduledLocked || !gift.deliverAt) {
      setCountdownText("");
      return;
    }
    const target = gift.deliverAt;
    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setCountdownText("Unlocking...");
        setClockTick((t) => t + 1);
        return false;
      }
      setCountdownText(formatCountdown(diff));
      return true;
    };
    if (!update()) return;
    const id = setInterval(() => {
      if (!update()) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [gift?.isScheduledLocked, gift?.deliverAt]);

  // Advance seal-break animation reliably even when Convex pushes live gift updates mid-animation
  useEffect(() => {
    if (!crackingSeal) return;
    const timer = setTimeout(() => {
      setCrackingSeal(false);
      setSealBroken(true);
    }, 420);
    return () => clearTimeout(timer);
  }, [crackingSeal]);

  // Verify passcode attempt via Convex result before breaking seal or recording open
  useEffect(() => {
    if (!gift) return;
    if (gift.unlocked) {
      setWrongPasscode(false);
      if (pendingUnlockRef.current) {
        pendingUnlockRef.current = false;
        playWaxSealChime();
        setCrackingSeal(true);
        markOpened({
          slug: gift.slug,
          senderToken,
          passcodeAttempt: submittedPasscode,
        }).catch(() => {});
      }
    } else if (pendingUnlockRef.current && submittedPasscode !== undefined && gift.hasPasscode) {
      pendingUnlockRef.current = false;
      setWrongPasscode(true);
    }
  }, [gift, submittedPasscode, senderToken, markOpened]);

  // Loading state
  if (gift === undefined) {
    return (
      <div className="relative w-full h-full flex items-center justify-center bg-[#020205]">
        <div className="herbarium-glass rounded-full px-6 py-3 text-xs tracking-[0.14em] text-white/65">
          loading your flowers...
        </div>
      </div>
    );
  }

  // Not found state
  if (gift === null) {
    return (
      <div className="relative w-full h-full">
        <HerbariumCanvas
          specimenId="white-lilies"
          showThreads={true}
          paused={false}
          resetSignal={0}
        />
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="herbarium-glass max-w-md rounded-3xl p-8 text-center space-y-4">
            <h1 className="font-serif-botanical text-3xl text-white">
              Bouquet Not Found
            </h1>
            <p className="text-xs text-white/60 leading-relaxed">
              This flower link may have been mistyped or no longer exists. You can explore the Herbarium or compose a new letter below.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-white text-zinc-950 font-medium px-5 py-2.5 text-xs hover:bg-zinc-200 transition"
            >
              <Flower2 className="w-3.5 h-3.5" />
              <span>Enter Herbarium</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const flowerList =
    gift.flowerIds && gift.flowerIds.length > 0 ? gift.flowerIds : [gift.flowerId];
  const isBouquetView = flowerList.length > 1 && activeFlowerIdx === -1;
  const activeFlowerId = isBouquetView
    ? flowerList[0]
    : flowerList[Math.max(0, activeFlowerIdx) % flowerList.length] || gift.flowerId;
  const spec = getSpecimenById(activeFlowerId);
  const bouquetLabel = flowerList.map((id) => getSpecimenById(id).name).join(" · ");
  const seal = getSealTheme(gift.sealColor);
  const paper = getPaperTheme(gift.paperTone);

  const isSender = gift.isSender;
  const isLetterVisible =
    !gift.isRevoked && (isSender ? !senderEnvelopePreview : sealBroken && gift.unlocked);

  // Recalled / revoked state for recipient
  if (gift.isRevoked && !isSender) {
    return (
      <div className="relative w-full h-full">
        <HerbariumCanvas
          specimenId={flowerList[0]}
          bouquetIds={flowerList.length > 1 ? flowerList : undefined}
          petalTint={gift.petalTint}
          showThreads={showThreads}
          paused={paused}
          resetSignal={resetSignal}
        />
        <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm">
          <div className="herbarium-glass max-w-md rounded-3xl p-8 text-center space-y-4">
            <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-white/45">
              Herbarium Post
            </p>
            <h1 className="font-serif-botanical text-3xl text-white">
              Bouquet Recalled
            </h1>
            <p className="text-xs text-white/65 leading-relaxed">
              {gift.senderName} recalled this sealed letter. You can still admire the flowers or visit the Herbarium to send one of your own.
            </p>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full bg-white text-zinc-950 font-medium px-5 py-2.5 text-xs hover:bg-zinc-200 transition"
            >
              <Flower2 className="w-3.5 h-3.5" />
              <span>Explore Herbarium</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const triggerSealBreak = () => {
    if (crackingSeal) return;
    playWaxSealChime();
    setCrackingSeal(true);
    markOpened({
      slug: gift.slug,
      senderToken,
      passcodeAttempt: submittedPasscode,
    }).catch(() => {});
  };

  const handleBreakSeal = () => {
    if (isSender) {
      setSenderEnvelopePreview(false);
      return;
    }
    if (gift.isScheduledLocked || gift.isRevoked) return;
    if (gift.hasPasscode && !gift.unlocked) {
      if (passcodeInput.trim()) {
        setWrongPasscode(false);
        pendingUnlockRef.current = true;
        setSubmittedPasscode(passcodeInput);
      } else {
        passcodeFieldRef.current?.focus();
      }
      return;
    }
    triggerSealBreak();
  };

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (gift.isScheduledLocked || gift.isRevoked) return;
    if (!passcodeInput.trim()) {
      setWrongPasscode(true);
      passcodeFieldRef.current?.focus();
      return;
    }
    setWrongPasscode(false);
    pendingUnlockRef.current = true;
    setSubmittedPasscode(passcodeInput);
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setReplyError(null);
    if (!replyText.trim()) {
      setReplyError("Write a quick note first.");
      return;
    }
    setReplySending(true);
    try {
      await sendReply({
        slug: gift.slug,
        replyNote: replyText.trim(),
        replyReaction: isSender ? undefined : replyReaction,
        senderToken,
        passcodeAttempt: submittedPasscode,
      });
      setReplyJustSent(true);
      setReplyText("");
    } catch (err) {
      setReplyError(err instanceof Error ? err.message : "Could not send note.");
    } finally {
      setReplySending(false);
    }
  };

  const startEditing = () => {
    setEditTitle(gift.letterTitle || "");
    setEditBody(gift.letterBody || "");
    setEditSignature(gift.signature || "");
    setEditOccasion(gift.occasion || "Just Because");
    setEditSeal(gift.sealColor);
    setEditPaper(gift.paperTone);
    setEditTint(gift.petalTint || "natural");
    setEditError(null);
    setEditingLetter(true);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderToken) return;
    setEditError(null);
    setEditSaving(true);
    try {
      await updateGift({
        slug: gift.slug,
        senderToken,
        letterTitle: editTitle,
        letterBody: editBody,
        signature: editSignature,
        occasion: editOccasion,
        sealColor: editSeal,
        paperTone: editPaper,
        petalTint: editTint,
      });
      setEditingLetter(false);
    } catch (err) {
      setEditError(err instanceof Error ? err.message : "Unable to update letter.");
    } finally {
      setEditSaving(false);
    }
  };

  const handleRevoke = async () => {
    if (!senderToken) return;
    if (!confirmRevoke) {
      setConfirmRevoke(true);
      setTimeout(() => setConfirmRevoke(false), 4000);
      return;
    }
    try {
      await revokeGift({ slug: gift.slug, senderToken });
      setConfirmRevoke(false);
    } catch {
      // Ignore
    }
  };

  const copyUrl = async (kind: "recipient" | "sender") => {
    const base = `${window.location.origin}/gift/${gift.slug}`;
    const url = kind === "sender" && senderToken ? `${base}?key=${senderToken}` : base;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedKind(kind);
      setTimeout(() => setCopiedKind(null), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  const formattedDate = new Date(gift.createdAt).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const letterFooter = isSender ? (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className={`flex items-center gap-2 text-xs ${paper.mutedClass}`}>
          {gift.isRevoked ? (
            <span className="text-rose-400">Recalled by you · Hidden from recipient</span>
          ) : gift.openedAt ? (
            <>
              <MailOpen className="w-3.5 h-3.5 text-emerald-400" />
              <span>
                Opened by {gift.recipientName} ({gift.openCount} view
                {gift.openCount === 1 ? "" : "s"})
              </span>
            </>
          ) : gift.deliverAt && gift.deliverAt > Date.now() ? (
            <>
              <Clock className="w-3.5 h-3.5 text-amber-400" />
              <span>
                Scheduled for{" "}
                {new Date(gift.deliverAt).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  hour: "numeric",
                  minute: "2-digit",
                })}
              </span>
            </>
          ) : (
            <>
              <Mail className="w-3.5 h-3.5" />
              <span>Sealed · Waiting for {gift.recipientName} to open</span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {!gift.openedAt && !gift.isRevoked && (
            <button
              type="button"
              onClick={startEditing}
              className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] transition cursor-pointer ${paper.pillInactiveClass}`}
            >
              <Edit3 className="w-3 h-3" />
              <span>Edit</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSenderEnvelopePreview(true)}
            className={`rounded-full border px-3 py-1 text-[11px] transition cursor-pointer ${paper.pillInactiveClass}`}
          >
            Preview Seal
          </button>
          <button
            type="button"
            onClick={() => copyUrl("recipient")}
            className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-[11px] transition cursor-pointer ${paper.badgeClass}`}
          >
            {copiedKind === "recipient" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
            <span>{copiedKind === "recipient" ? "Copied" : "Recipient Link"}</span>
          </button>
          {senderToken && !gift.isAccountSender && (
            <button
              type="button"
              onClick={() => copyUrl("sender")}
              title="Copy private sender link to open from any device"
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${paper.pillInactiveClass}`}
            >
              {copiedKind === "sender" ? <Check className="w-3 h-3" /> : <KeyRound className="w-3 h-3" />}
              <span>{copiedKind === "sender" ? "Copied Key" : "Key Link"}</span>
            </button>
          )}
          {currentUser && senderToken && !gift.hasCloudOwner && (
            <button
              type="button"
              onClick={() => claimGift({ slug: gift.slug, senderToken }).catch(() => {})}
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${paper.badgeClass}`}
            >
              <span>Save to Cloud</span>
            </button>
          )}
          {!gift.isRevoked && (
            <button
              type="button"
              onClick={handleRevoke}
              className="inline-flex items-center gap-1 rounded-full border border-rose-400/25 px-2.5 py-1 text-[11px] text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" />
              <span>{confirmRevoke ? "Confirm Recall?" : "Recall"}</span>
            </button>
          )}
        </div>
      </div>

      {editingLetter && (
        <form
          onSubmit={handleSaveEdit}
          className={`rounded-xl border p-4 space-y-3 ${paper.innerBorderClass}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-[10px] uppercase tracking-[0.2em] ${paper.mutedClass}`}>
              Edit Sealed Letter (unopened)
            </span>
            <button
              type="button"
              onClick={() => setEditingLetter(false)}
              className={`text-[11px] underline cursor-pointer ${paper.mutedClass}`}
            >
              Cancel
            </button>
          </div>
          <input
            type="text"
            maxLength={120}
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Greeting / Title"
            className={`w-full rounded-xl border px-3 py-2 text-sm outline-none ${paper.inputClass}`}
          />
          <textarea
            rows={4}
            maxLength={5000}
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            className={`w-full rounded-xl border px-3 py-2 text-sm outline-none resize-y ${paper.inputClass}`}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              maxLength={80}
              value={editSignature}
              onChange={(e) => setEditSignature(e.target.value)}
              placeholder="Closing sign-off"
              className={`rounded-xl border px-3 py-1.5 text-xs outline-none ${paper.inputClass}`}
            />
            <select
              value={editOccasion}
              onChange={(e) => setEditOccasion(e.target.value)}
              className={`rounded-xl border px-3 py-1.5 text-xs outline-none ${paper.inputClass}`}
            >
              {OCCASIONS.map((o) => (
                <option key={o} value={o} className="bg-zinc-900 text-white">
                  {o}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <select
              value={editSeal}
              onChange={(e) => setEditSeal(e.target.value)}
              className={`rounded-full border px-2.5 py-1 text-[11px] outline-none ${paper.inputClass}`}
            >
              {SEAL_THEMES.map((s) => (
                <option key={s.id} value={s.id} className="bg-zinc-900 text-white">
                  Seal: {s.label}
                </option>
              ))}
            </select>
            <select
              value={editPaper}
              onChange={(e) => setEditPaper(e.target.value)}
              className={`rounded-full border px-2.5 py-1 text-[11px] outline-none ${paper.inputClass}`}
            >
              {PAPER_THEMES.map((p) => (
                <option key={p.id} value={p.id} className="bg-zinc-900 text-white">
                  Paper: {p.label}
                </option>
              ))}
            </select>
            <select
              value={editTint}
              onChange={(e) => setEditTint(e.target.value)}
              className={`rounded-full border px-2.5 py-1 text-[11px] outline-none ${paper.inputClass}`}
            >
              {PETAL_TINTS.map((t) => (
                <option key={t.id} value={t.id} className="bg-zinc-900 text-white">
                  Tint: {t.label}
                </option>
              ))}
            </select>
          </div>
          {editError && <p className="text-[11px] text-rose-400">{editError}</p>}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={editSaving}
              className={`rounded-xl border px-4 py-1.5 text-xs font-medium cursor-pointer ${paper.actionBtnClass}`}
            >
              {editSaving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </form>
      )}

      {replies && replies.length > 0 ? (
        <div className={`rounded-xl border p-3.5 space-y-2.5 ${paper.innerBorderClass}`}>
          <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] ${paper.mutedClass}`}>
            <Heart className="w-3 h-3 text-rose-400" />
            <span>Keepsake Notes ({replies.length})</span>
          </div>
          {replies.map((r) => (
            <div key={r._id} className="text-xs space-y-0.5">
              <span className={`font-medium ${paper.titleClass}`}>{r.authorName}</span>
              {r.reaction && (
                <span className={`ml-1.5 text-[10px] uppercase tracking-wider ${paper.mutedClass}`}>
                  · {r.reaction}
                </span>
              )}
              <p className={`font-serif-botanical italic text-base leading-snug ${paper.bodyClass}`}>
                &ldquo;{r.message}&rdquo;
              </p>
            </div>
          ))}
        </div>
      ) : gift.replyNote ? (
        <div className={`rounded-xl border p-3.5 space-y-1 ${paper.innerBorderClass}`}>
          <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] ${paper.mutedClass}`}>
            <Heart className="w-3 h-3 text-rose-400" />
            <span>
              {gift.recipientName}&apos;s Reply · {gift.replyReaction || "Heartfelt"}
            </span>
          </div>
          <p className={`font-serif-botanical italic text-lg leading-snug ${paper.bodyClass}`}>
            &ldquo;{gift.replyNote}&rdquo;
          </p>
        </div>
      ) : (
        <p className={`text-[11px] italic ${paper.mutedClass}`}>
          When {gift.recipientName} writes back, their note will appear here automatically.
        </p>
      )}

      <form onSubmit={handleReplySubmit} className="flex flex-col sm:flex-row gap-2 pt-1">
        <input
          type="text"
          maxLength={1000}
          value={replyText}
          onChange={(e) => setReplyText(e.target.value)}
          placeholder={`Add a keepsake note for ${gift.recipientName}...`}
          className={`flex-1 rounded-xl border px-3.5 py-2 text-xs outline-none transition ${paper.inputClass}`}
        />
        <button
          type="submit"
          disabled={replySending}
          className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium transition cursor-pointer shrink-0 ${paper.actionBtnClass}`}
        >
          <Send className="w-3.5 h-3.5" />
          <span>{replySending ? "Sending..." : "Reply"}</span>
        </button>
      </form>
    </div>
  ) : (
    <div className="space-y-3">
      {replies && replies.length > 0 && (
        <div className={`rounded-xl border p-3.5 space-y-2.5 ${paper.innerBorderClass}`}>
          <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-[0.2em] ${paper.mutedClass}`}>
            <Heart className="w-3 h-3 text-rose-400" />
            <span>Keepsake Notes ({replies.length})</span>
          </div>
          {replies.map((r) => (
            <div key={r._id} className="text-xs space-y-0.5">
              <span className={`font-medium ${paper.titleClass}`}>{r.authorName}</span>
              {r.reaction && (
                <span className={`ml-1.5 text-[10px] uppercase tracking-wider ${paper.mutedClass}`}>
                  · {r.reaction}
                </span>
              )}
              <p className={`font-serif-botanical italic text-base leading-snug ${paper.bodyClass}`}>
                &ldquo;{r.message}&rdquo;
              </p>
            </div>
          ))}
        </div>
      )}
      {replyJustSent && (!replies || replies.length === 0) && (
        <p className={`text-xs italic ${paper.mutedClass}`}>
          Your note was sent to {gift.senderName}.
        </p>
      )}
      <form onSubmit={handleReplySubmit} className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className={`text-[11px] uppercase tracking-[0.16em] flex items-center gap-1.5 ${paper.mutedClass}`}>
            <Sparkles className="w-3.5 h-3.5" />
            <span>Send a keepsake note back to {gift.senderName}</span>
          </span>
          <button
            type="button"
            onClick={() => window.print()}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] transition cursor-pointer ${paper.pillInactiveClass}`}
            title="Print or save letter as PDF"
          >
            <Printer className="w-3 h-3" />
            <span>Save Keepsake</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {REACTIONS.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setReplyReaction(r.id)}
              className={`rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                replyReaction === r.id ? paper.badgeClass : paper.pillInactiveClass
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            maxLength={1000}
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder={`Write back to ${gift.senderName}...`}
            className={`flex-1 rounded-xl border px-3.5 py-2 text-xs outline-none transition ${paper.inputClass}`}
          />
          <button
            type="submit"
            disabled={replySending}
            className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-medium transition cursor-pointer shrink-0 ${paper.actionBtnClass}`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>{replySending ? "Sending..." : "Send Note"}</span>
          </button>
        </div>
        {replyError && <p className="text-[11px] text-rose-400">{replyError}</p>}
      </form>
    </div>
  );

  return (
    <div className="print-root relative w-full h-full">
      <HerbariumCanvas
        specimenId={spec.id}
        bouquetIds={isBouquetView ? flowerList : undefined}
        petalTint={gift.petalTint}
        showThreads={showThreads}
        paused={paused}
        resetSignal={resetSignal}
        interactive={letterMinimized || !isLetterVisible}
      />

      {/* Top Bar: Responsive Non-Overlapping Dedication & Controls */}
      <div className="no-print fixed top-0 inset-x-0 z-30 flex items-start justify-between gap-3 px-4 pt-4 sm:px-7 sm:pt-6 pointer-events-none">
        <header className="min-w-0 max-w-[48vw] sm:max-w-sm">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="w-2 h-2 rounded-full shrink-0"
              style={{ background: spec.dot, boxShadow: `0 0 8px ${spec.dot}` }}
            />
            <span className="text-[10px] sm:text-[11px] tracking-[0.2em] uppercase text-white/55 truncate">
              {isSender ? `Sender View · ${gift.occasion}` : gift.occasion}
            </span>
          </div>
          <h1 className="font-serif-botanical text-xl sm:text-4xl text-white leading-tight drop-shadow truncate">
            For {gift.recipientName}
          </h1>
          <p className="font-serif-botanical italic text-xs sm:text-base text-white/65 truncate">
            {isBouquetView ? bouquetLabel : spec.name} · from {gift.senderName}
          </p>
        </header>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 shrink-0">
          {isLetterVisible && (
            <button
              type="button"
              onClick={() => setLetterMinimized((m) => !m)}
              className="px-3 py-1.5 rounded-full bg-white text-zinc-950 hover:bg-zinc-200 transition flex items-center gap-1.5 text-[11px] font-medium cursor-pointer shadow-[0_0_20px_rgba(255,255,255,0.2)]"
            >
              {letterMinimized ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{letterMinimized ? "Read Letter" : "Admire Flowers"}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowThreads((t) => !t)}
            className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/80 hover:text-white transition flex items-center gap-1.5 cursor-pointer"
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
            className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/80 hover:text-white transition cursor-pointer"
          >
            {paused ? "Resume" : "Pause"}
          </button>

          <button
            type="button"
            onClick={() => setResetSignal((n) => n + 1)}
            className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/80 hover:text-white transition cursor-pointer hidden sm:inline-flex"
          >
            Reset
          </button>

          <Link
            href="/"
            className="herbarium-glass px-2.5 py-1.5 rounded-full text-[11px] text-white/75 hover:text-white transition flex items-center gap-1"
            title="Send your own flower letter"
          >
            <Feather className="w-3 h-3" />
            <span className="hidden sm:inline">Gift One</span>
          </Link>
        </div>
      </div>

      {/* Tactile Wax-Sealed Botanical Envelope (Before breaking the seal) */}
      {!isLetterVisible && (
        <div className="no-print fixed inset-x-0 bottom-6 sm:bottom-10 z-20 flex flex-col items-center gap-2.5 px-4 pointer-events-none">
          {flowerList.length > 1 && (
            <div className="pointer-events-auto herbarium-glass rounded-full p-1 flex flex-wrap items-center justify-center gap-1">
              <button
                type="button"
                onClick={() => setActiveFlowerIdx(-1)}
                className={`rounded-full px-3 py-1 text-[11px] transition cursor-pointer ${
                  activeFlowerIdx === -1 ? "bg-white/20 text-white" : "text-white/65 hover:text-white"
                }`}
              >
                Full Bouquet
              </button>
              {flowerList.map((fId, idx) => {
                const fSpec = getSpecimenById(fId);
                const active = activeFlowerIdx === idx;
                return (
                  <button
                    key={`${fId}-${idx}`}
                    type="button"
                    onClick={() => setActiveFlowerIdx(idx)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] transition cursor-pointer ${
                      active ? "bg-white/20 text-white" : "text-white/65 hover:text-white"
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full" style={{ background: fSpec.dot }} />
                    <span>{fSpec.name}</span>
                  </button>
                );
              })}
            </div>
          )}

          <div
            className="pointer-events-auto relative w-full max-w-md overflow-hidden rounded-[26px] border border-white/20 p-6 sm:p-7 text-center backdrop-blur-2xl shadow-[0_28px_90px_rgba(0,0,0,0.88)]"
            style={{
              background:
                "linear-gradient(180deg, rgba(15,17,26,0.90) 0%, rgba(10,11,18,0.92) 55%, rgba(7,8,13,0.95) 100%)",
            }}
          >
            {/* Subtle envelope V-flap lines */}
            <svg
              viewBox="0 0 400 120"
              preserveAspectRatio="none"
              className="pointer-events-none absolute top-0 left-0 w-full h-24 opacity-20"
              aria-hidden="true"
            >
              <path
                d="M0 0 L200 96 L400 0"
                fill="none"
                stroke={seal.accentHex}
                strokeWidth="1.2"
              />
              <path
                d="M12 0 L200 88 L388 0"
                fill="none"
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="0.7"
                strokeDasharray="3 4"
              />
            </svg>

            <div className="relative z-10 space-y-4 pt-2">
              <div className="flex justify-center">
                <WaxSeal
                  sealId={gift.sealColor}
                  size="lg"
                  locked={gift.hasPasscode && !gift.unlocked}
                  cracking={crackingSeal}
                  interactive
                  onClick={handleBreakSeal}
                  ariaLabel="Break wax seal and open letter"
                />
              </div>

              <div>
                <p className="text-[10px] font-mono uppercase tracking-[0.24em] text-white/45">
                  Herbarium Post · {gift.occasion} · {formattedDate}
                </p>
                <h2 className="font-serif-botanical text-3xl text-white mt-1.5">
                  For {gift.recipientName}
                </h2>
                {gift.recipientRelation && (
                  <p className="font-serif-botanical italic text-base text-white/65">
                    {gift.recipientRelation}
                  </p>
                )}
                <p className="text-xs text-white/60 mt-2 leading-relaxed">
                  {gift.senderName} gathered{" "}
                  <span className="text-white font-medium">
                    {flowerList.length > 1 ? bouquetLabel : spec.name}
                  </span>{" "}
                  for you —{" "}
                  <span className="italic font-serif-botanical text-sm text-white/75">
                    {spec.symbolism.toLowerCase()}
                  </span>
                  .
                </p>
              </div>

              {gift.isScheduledLocked && !isSender ? (
                <div className="rounded-2xl border border-amber-300/25 bg-amber-300/10 px-4 py-3 text-xs text-amber-100 space-y-1.5">
                  <p className="font-medium uppercase tracking-[0.18em] text-[10px] text-amber-200">
                    Scheduled Botanical Delivery
                  </p>
                  <p className="font-serif-botanical italic text-base">
                    This wax seal will unlock on{" "}
                    {gift.deliverAt
                      ? new Date(gift.deliverAt).toLocaleString("en-US", {
                          month: "long",
                          day: "numeric",
                          year: "numeric",
                          hour: "numeric",
                          minute: "2-digit",
                        })
                      : "the scheduled date"}
                    .
                  </p>
                  {countdownText && (
                    <p className="font-mono text-[11px] tracking-[0.16em] text-amber-200/90">
                      Opens in {countdownText}
                    </p>
                  )}
                </div>
              ) : gift.hasPasscode && !gift.unlocked && !isSender ? (
                <form onSubmit={handleUnlockSubmit} className="space-y-2.5 pt-1">
                  {gift.passcodeHint && (
                    <p className="text-xs text-amber-200/85 italic">
                      Hint: {gift.passcodeHint}
                    </p>
                  )}
                  <div className="flex gap-2">
                    <input
                      ref={passcodeFieldRef}
                      type="text"
                      value={passcodeInput}
                      onChange={(e) => setPasscodeInput(e.target.value)}
                      placeholder="Enter secret word to unseal..."
                      className="flex-1 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white placeholder:text-white/35 outline-none focus:border-white/40"
                    />
                    <button
                      type="submit"
                      className="rounded-full bg-white text-zinc-950 font-medium px-4 py-2 text-xs hover:bg-zinc-200 transition cursor-pointer shrink-0"
                    >
                      Unseal
                    </button>
                  </div>
                  {wrongPasscode && (
                    <p className="text-[11px] text-rose-300">
                      That secret word didn&apos;t match the seal. Try again.
                    </p>
                  )}
                </form>
              ) : (
                <button
                  type="button"
                  onClick={handleBreakSeal}
                  disabled={crackingSeal}
                  className="w-full rounded-full bg-white text-zinc-950 font-medium py-2.5 px-5 text-xs sm:text-sm hover:bg-zinc-200 transition cursor-pointer shadow-[0_0_24px_rgba(255,255,255,0.2)]"
                >
                  {isSender
                    ? "Return to Letter View"
                    : crackingSeal
                    ? "Breaking Wax Seal..."
                    : "Break Wax Seal & Read Letter"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Opened Heirloom Letter */}
      {isLetterVisible && !letterMinimized && (
        <div className="print-letter-shell fixed inset-x-0 top-20 sm:top-24 bottom-3 z-20 flex items-start sm:items-center justify-center px-3 sm:px-6 pointer-events-none">
          <div className="print-letter-scroll pointer-events-auto w-full max-w-xl max-h-full overflow-y-auto no-scrollbar rounded-lg">
            <BotanicalLetter
              flowerId={gift.flowerId}
              flowerIds={flowerList}
              recipientName={gift.recipientName}
              recipientRelation={gift.recipientRelation}
              senderName={gift.senderName}
              occasion={gift.occasion}
              letterTitle={gift.letterTitle}
              letterBody={gift.letterBody || ""}
              signature={gift.signature || undefined}
              sealColor={gift.sealColor}
              paperTone={gift.paperTone}
              dateLabel={formattedDate}
              footerSlot={letterFooter}
            />
          </div>
        </div>
      )}

      {/* Subtle hint + multi-flower bouquet switcher when admiring the flower */}
      {isLetterVisible && letterMinimized && (
        <div className="no-print fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2">
          {flowerList.length > 1 && (
            <div className="herbarium-glass rounded-full p-1 flex items-center gap-1">
              <button
                type="button"
                onClick={() => setActiveFlowerIdx(-1)}
                className={`rounded-full px-3 py-1 text-[11px] transition cursor-pointer ${
                  activeFlowerIdx === -1 ? "bg-white/20 text-white" : "text-white/65 hover:text-white"
                }`}
              >
                Full Bouquet
              </button>
              {flowerList.map((fId, idx) => {
                const fSpec = getSpecimenById(fId);
                const active = activeFlowerIdx === idx;
                return (
                  <button
                    key={`${fId}-${idx}`}
                    type="button"
                    onClick={() => setActiveFlowerIdx(idx)}
                    className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] transition cursor-pointer ${
                      active ? "bg-white/20 text-white" : "text-white/65 hover:text-white"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ background: fSpec.dot }}
                    />
                    <span>{fSpec.name}</span>
                  </button>
                );
              })}
            </div>
          )}
          <div className="px-3.5 py-1.5 rounded-full bg-black/45 border border-white/10 backdrop-blur-md text-[11px] text-white/60 whitespace-nowrap pointer-events-none">
            Move cursor across petals · Drag to orbit · Click &ldquo;Read Letter&rdquo; anytime
          </div>
        </div>
      )}
    </div>
  );
}
