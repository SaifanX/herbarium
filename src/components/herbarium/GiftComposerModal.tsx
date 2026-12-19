"use client";

import { useState, useEffect, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { SPECIMENS, getSpecimenById } from "@/lib/herbarium/specimens";
import {
  OCCASIONS,
  PAPER_THEMES,
  PETAL_TINTS,
  SEAL_THEMES,
  clearLetterDraft,
  loadLetterDraft,
  saveLetterDraft,
  saveSentGift,
  SavedSentGift,
} from "@/components/herbarium/theme";
import BotanicalLetter from "@/components/herbarium/BotanicalLetter";
import WaxSeal from "@/components/herbarium/WaxSeal";
import {
  Check,
  Copy,
  Eye,
  KeyRound,
  Lock,
  RotateCcw,
  Send,
  Sparkles,
  X,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";

interface GiftComposerModalProps {
  open: boolean;
  initialFlowerId: string;
  onSelectFlower: (flowerId: string) => void;
  onBouquetPreviewChange?: (flowerIds: string[], petalTint: string) => void;
  onClose: () => void;
  onCreated?: (saved: SavedSentGift[]) => void;
}

function getLocalDatetimeMin(): string {
  const d = new Date(Date.now() + 60_000);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function GiftComposerModal({
  open,
  initialFlowerId,
  onSelectFlower,
  onBouquetPreviewChange,
  onClose,
  onCreated,
}: GiftComposerModalProps) {
  const createGift = useMutation(api.gifts.createGift);
  const currentUser = useQuery(api.users.currentUser);
  const cloudDraft = useQuery(
    api.drafts.getMyDraft,
    currentUser ? {} : "skip"
  );
  const saveCloudDraft = useMutation(api.drafts.saveDraft);
  const clearCloudDraft = useMutation(api.drafts.clearDraft);
  const cloudHydratedRef = useRef(false);
  const wasOpenRef = useRef(false);
  const [cloudSaveState, setCloudSaveState] = useState<"idle" | "saving" | "saved">("idle");

  const [flowerId, setFlowerId] = useState(initialFlowerId);
  const [flowerIds, setFlowerIds] = useState<string[]>([initialFlowerId]);
  const [petalTint, setPetalTint] = useState("natural");
  const [recipientName, setRecipientName] = useState("");
  const [recipientRelation, setRecipientRelation] = useState("");
  const [senderName, setSenderName] = useState("");
  const [occasion, setOccasion] = useState("Just Because");
  const [letterTitle, setLetterTitle] = useState("");
  const [letterBody, setLetterBody] = useState("");
  const [signature, setSignature] = useState("Take care,");
  const [sealColor, setSealColor] = useState("crimson");
  const [paperTone, setPaperTone] = useState("parchment");
  const [showThreads, setShowThreads] = useState(true);
  const [usePasscode, setUsePasscode] = useState(false);
  const [passcode, setPasscode] = useState("");
  const [passcodeHint, setPasscodeHint] = useState("");
  const [deliverAtInput, setDeliverAtInput] = useState("");

  const [previewMode, setPreviewMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdSlug, setCreatedSlug] = useState<string | null>(null);
  const [createdSenderToken, setCreatedSenderToken] = useState<string | null>(null);
  const [createdLinkedToAccount, setCreatedLinkedToAccount] = useState(false);
  const [copied, setCopied] = useState<"recipient" | "sender" | null>(null);
  const [draftHydrated, setDraftHydrated] = useState(false);

  // Hydrate draft: prefer Convex cloud draft when signed in; otherwise fall back to guest localStorage
  useEffect(() => {
    if (currentUser === undefined) return; // still loading auth state
    if (currentUser) {
      if (cloudDraft === undefined) return; // waiting for cloud draft query
      if (!cloudHydratedRef.current) {
        cloudHydratedRef.current = true;
        if (cloudDraft) {
          if (cloudDraft.flowerIds.length > 0) {
            setFlowerIds(cloudDraft.flowerIds);
            setFlowerId(cloudDraft.flowerIds[0]);
          }
          setPetalTint(cloudDraft.petalTint || "natural");
          setRecipientName(cloudDraft.recipientName);
          setRecipientRelation(cloudDraft.recipientRelation);
          setSenderName(cloudDraft.senderName);
          setOccasion(cloudDraft.occasion || "Just Because");
          setLetterTitle(cloudDraft.letterTitle);
          setLetterBody(cloudDraft.letterBody);
          setSignature(cloudDraft.signature || "Always with warmth,");
          setSealColor(cloudDraft.sealColor || "crimson");
          setPaperTone(cloudDraft.paperTone || "parchment");
          setShowThreads(cloudDraft.showThreads);
          if (cloudDraft.deliverAtInput) setDeliverAtInput(cloudDraft.deliverAtInput);
        }
        setDraftHydrated(true);
      }
      return;
    }

    // Guest fallback: localStorage draft
    cloudHydratedRef.current = false;
    if (!draftHydrated) {
      const draft = loadLetterDraft();
      if (draft) {
        if (Array.isArray(draft.flowerIds) && draft.flowerIds.length > 0) {
          setFlowerIds(draft.flowerIds);
          setFlowerId(draft.flowerIds[0]);
        }
        if (draft.petalTint) setPetalTint(draft.petalTint);
        if (draft.recipientName) setRecipientName(draft.recipientName);
        if (draft.recipientRelation) setRecipientRelation(draft.recipientRelation);
        if (draft.senderName) setSenderName(draft.senderName);
        if (draft.occasion) setOccasion(draft.occasion);
        if (draft.letterTitle) setLetterTitle(draft.letterTitle);
        if (draft.letterBody) setLetterBody(draft.letterBody);
        if (draft.signature) setSignature(draft.signature);
        if (draft.sealColor) setSealColor(draft.sealColor);
        if (draft.paperTone) setPaperTone(draft.paperTone);
        if (typeof draft.showThreads === "boolean") setShowThreads(draft.showThreads);
      }
      setDraftHydrated(true);
    }
  }, [currentUser, cloudDraft, draftHydrated]);

  // Only seed the initial flower when the modal transitions from closed -> open
  useEffect(() => {
    const justOpened = open && !wasOpenRef.current;
    wasOpenRef.current = open;
    if (justOpened && !createdSlug && !letterBody.trim() && !recipientName.trim() && flowerIds.length <= 1) {
      setFlowerId(initialFlowerId);
      setFlowerIds([initialFlowerId]);
    }
  }, [open, initialFlowerId, createdSlug, letterBody, recipientName, flowerIds.length]);

  // Auto-save letter draft: Convex cloud when signed in (debounced), localStorage only for guests
  useEffect(() => {
    if (!draftHydrated || createdSlug || currentUser === undefined) return;
    if (currentUser) {
      setCloudSaveState("saving");
      const timer = setTimeout(() => {
        saveCloudDraft({
          flowerIds,
          petalTint,
          recipientName,
          recipientRelation,
          senderName,
          occasion,
          letterTitle,
          letterBody,
          signature,
          sealColor,
          paperTone,
          showThreads,
          deliverAtInput: deliverAtInput || undefined,
        })
          .then(() => setCloudSaveState("saved"))
          .catch(() => setCloudSaveState("idle"));
      }, 700);
      return () => clearTimeout(timer);
    }

    saveLetterDraft({
      flowerIds,
      petalTint,
      recipientName,
      recipientRelation,
      senderName,
      occasion,
      letterTitle,
      letterBody,
      signature,
      sealColor,
      paperTone,
      showThreads,
    });
  }, [
    draftHydrated,
    createdSlug,
    currentUser,
    saveCloudDraft,
    flowerIds,
    petalTint,
    recipientName,
    recipientRelation,
    senderName,
    occasion,
    letterTitle,
    letterBody,
    signature,
    sealColor,
    paperTone,
    showThreads,
    deliverAtInput,
  ]);

  // Sync live bouquet & tint to the background 3D studio canvas while composing
  useEffect(() => {
    if (open) {
      onBouquetPreviewChange?.(flowerIds, petalTint);
    }
  }, [open, flowerIds, petalTint, onBouquetPreviewChange]);

  if (!open) return null;

  const spec = getSpecimenById(flowerId);

  const handleFlowerToggle = (id: string) => {
    let next: string[];
    let focusId: string;
    if (flowerIds.includes(id)) {
      if (flowerIds.length === 1) return;
      next = flowerIds.filter((item) => item !== id);
      focusId = next[0];
    } else if (flowerIds.length >= 3) {
      next = [...flowerIds.slice(1), id];
      focusId = id;
    } else {
      next = [...flowerIds, id];
      focusId = id;
    }
    setFlowerIds(next);
    setFlowerId(focusId);
    onSelectFlower(focusId);
  };

  const resetForm = () => {
    clearLetterDraft();
    if (currentUser) {
      clearCloudDraft().catch(() => {});
    }
    setCreatedSlug(null);
    setCreatedSenderToken(null);
    setCreatedLinkedToAccount(false);
    setCloudSaveState("idle");
    setFlowerId(initialFlowerId);
    setFlowerIds([initialFlowerId]);
    setPetalTint("natural");
    setRecipientName("");
    setRecipientRelation("");
    setOccasion("Just Because");
    setLetterTitle("");
    setLetterBody("");
    setPasscode("");
    setPasscodeHint("");
    setUsePasscode(false);
    setDeliverAtInput("");
    setPreviewMode(false);
    setError(null);
    setCopied(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!recipientName.trim()) {
      setError("Please enter the name of the person receiving these flowers.");
      return;
    }
    if (!senderName.trim()) {
      setError("Please enter your name so they know who sent the bouquet.");
      return;
    }
    if (!letterBody.trim()) {
      setError("Please write a letter to accompany the flowers.");
      return;
    }
    if (usePasscode && !passcode.trim()) {
      setError("Enter a secret word or turn off the passcode lock.");
      return;
    }

    const deliverAtMs = deliverAtInput
      ? new Date(deliverAtInput).getTime()
      : undefined;
    if (deliverAtMs && (Number.isNaN(deliverAtMs) || deliverAtMs <= Date.now())) {
      setError("Scheduled delivery time must be in the future, or clear it to deliver now.");
      return;
    }

    setSubmitting(true);
    try {
      const result = await createGift({
        flowerId,
        flowerIds,
        petalTint,
        recipientName: recipientName.trim(),
        recipientRelation: recipientRelation.trim() || undefined,
        senderName: senderName.trim(),
        occasion: occasion.trim() || "Just Because",
        letterTitle: letterTitle.trim() || `Dear ${recipientName.trim()},`,
        letterBody: letterBody.trim(),
        signature: signature.trim() || undefined,
        sealColor,
        paperTone,
        showThreads,
        passcode: usePasscode ? passcode.trim() : undefined,
        passcodeHint: usePasscode && passcodeHint.trim() ? passcodeHint.trim() : undefined,
        deliverAt: deliverAtMs,
      });

      clearLetterDraft();
      if (result.linkedToAccount) {
        clearCloudDraft().catch(() => {});
      } else {
        const updated = saveSentGift({
          slug: result.slug,
          senderToken: result.senderToken,
          recipientName: recipientName.trim(),
          flowerId,
          flowerIds,
          petalTint,
          occasion: occasion.trim() || "Just Because",
          createdAt: Date.now(),
        });
        onCreated?.(updated);
      }
      setCreatedLinkedToAccount(Boolean(result.linkedToAccount));
      setCreatedSenderToken(result.senderToken);
      setCreatedSlug(result.slug);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not seal your bouquet.");
    } finally {
      setSubmitting(false);
    }
  };

  const shareUrl =
    typeof window !== "undefined" && createdSlug
      ? `${window.location.origin}/gift/${createdSlug}`
      : createdSlug
      ? `/gift/${createdSlug}`
      : "";

  const senderRecoveryUrl =
    shareUrl && createdSenderToken ? `${shareUrl}?key=${createdSenderToken}` : "";

  const handleCopy = async (kind: "recipient" | "sender") => {
    const url = kind === "sender" ? senderRecoveryUrl : shareUrl;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(kind);
      setTimeout(() => setCopied(null), 2400);
    } catch {
      // Fallback ignored
    }
  };

  const todayLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-6 bg-black/65 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto no-scrollbar rounded-3xl border border-white/15 bg-[#0a0b11]/95 text-zinc-100 shadow-[0_28px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
        {/* Header */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/10 bg-[#0a0b11] px-5 sm:px-7 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{
                background: spec.dot,
                boxShadow: `0 0 12px ${spec.dot}`,
              }}
            />
            <div>
              <h2 className="font-serif-botanical text-xl sm:text-2xl text-white leading-none">
                {createdSlug ? "Sealed & ready to send" : "Write a flower letter"}
              </h2>
              <p className="text-[11px] text-white/45 mt-1">
                {createdSlug
                  ? `Dedicated to ${recipientName} · ${spec.name}`
                  : `Gifting ${spec.name} (${spec.latin})`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!createdSlug && (
              <>
                <button
                  type="button"
                  onClick={resetForm}
                  title="Reset letter draft"
                  className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] text-white/55 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span className="hidden sm:inline">Reset</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewMode((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-[11px] text-white/80 hover:bg-white/10 hover:text-white transition cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{previewMode ? "Edit" : "Preview Letter"}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-full border border-white/12 bg-white/5 text-white/65 hover:bg-white/12 hover:text-white transition cursor-pointer"
              aria-label="Close composer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Success / Share State */}
        {createdSlug ? (
          <div className="p-6 sm:p-8 space-y-6 text-center">
            <div className="mx-auto flex flex-col items-center">
              <div className="mb-4">
                <WaxSeal sealId={sealColor} size="lg" />
              </div>
              <p className="text-xs uppercase tracking-[0.22em] text-white/45">
                {occasion}
              </p>
              <h3 className="font-serif-botanical text-3xl text-white mt-1">
                {spec.name} for {recipientName}
              </h3>
              <p className="text-xs text-white/60 max-w-md mt-2 leading-relaxed">
                {createdLinkedToAccount
                  ? `Share this link with ${recipientName}. This bouquet is linked directly to your Herbarium cloud account — no browser storage or key link needed across devices.`
                  : `Share this link with ${recipientName}. Your browser keeps a private sender key so you can check read receipts and replies without triggering an open yourself.`}
              </p>
            </div>

            <div className="rounded-2xl border border-white/12 bg-black/50 p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 bg-transparent px-2 py-1.5 text-xs font-mono text-white/85 outline-none truncate"
              />
              <button
                type="button"
                onClick={() => handleCopy("recipient")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white text-zinc-950 font-medium px-4 py-2 text-xs hover:bg-zinc-200 transition cursor-pointer shrink-0"
              >
                {copied === "recipient" ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied === "recipient" ? "Copied Link" : "Copy Recipient Link"}</span>
              </button>
            </div>

            {!createdLinkedToAccount && senderRecoveryUrl && (
              <div className="rounded-2xl border border-amber-300/15 bg-amber-300/[0.04] p-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 text-left">
                <div className="px-1">
                  <p className="text-[10px] uppercase tracking-[0.18em] text-amber-200/80 font-medium flex items-center gap-1.5">
                    <KeyRound className="w-3 h-3" />
                    <span>Private Sender Key Link (Keep for yourself)</span>
                  </p>
                  <p className="text-[11px] text-white/45 mt-0.5">
                    Open on any device to edit before opening, track views, or reply.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy("sender")}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200/25 bg-amber-200/10 text-amber-100 font-medium px-3.5 py-2 text-xs hover:bg-amber-200/20 transition cursor-pointer shrink-0"
                >
                  {copied === "sender" ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied === "sender" ? "Copied Key Link" : "Copy Sender Link"}</span>
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <Link
                href={`/gift/${createdSlug}`}
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-medium text-white hover:bg-white/20 transition"
              >
                <span>Open Bouquet Status</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-transparent px-5 py-2.5 text-xs text-white/70 hover:text-white hover:border-white/25 transition cursor-pointer"
              >
                <span>Write Another Letter</span>
              </button>
            </div>
          </div>
        ) : previewMode ? (
          /* Heirloom Stationery Preview */
          <div className="p-4 sm:p-7 space-y-5">
            <BotanicalLetter
              flowerId={flowerId}
              flowerIds={flowerIds}
              recipientName={recipientName.trim() || "Someone Special"}
              recipientRelation={recipientRelation.trim() || undefined}
              senderName={senderName.trim() || "Your Name"}
              occasion={occasion.trim() || "Just Because"}
              letterTitle={
                letterTitle.trim() ||
                (recipientName.trim() ? `Dear ${recipientName.trim()},` : "For Someone Unforgettable")
              }
              letterBody={
                letterBody.trim() ||
                "Your heartfelt words will bloom here beside the flowers, framed in cotton vellum and sealed in wax."
              }
              signature={signature.trim() || "Always with warmth,"}
              sealColor={sealColor}
              paperTone={paperTone}
              dateLabel={todayLabel}
            />

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPreviewMode(false)}
                className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs text-white/80 hover:bg-white/10 transition cursor-pointer"
              >
                Back to Editing
              </button>
            </div>
          </div>
        ) : (
          /* Composer Form */
          <form onSubmit={handleSubmit} className="p-5 sm:p-7 space-y-5">
            {/* 1. Flower Specimen Picker (up to 3 for a bouquet) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="block text-[11px] uppercase tracking-[0.18em] text-white/50">
                  1 · Choose Flowers (up to 3 for a bouquet)
                </label>
                <span className="text-[10px] font-mono text-white/40">
                  {flowerIds.length} / 3 selected
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SPECIMENS.map((s) => {
                  const selected = flowerIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => handleFlowerToggle(s.id)}
                      className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs transition cursor-pointer ${
                        selected
                          ? "border-white/45 bg-white/15 text-white shadow-[0_0_16px_rgba(255,255,255,0.12)]"
                          : "border-white/10 bg-white/[0.03] text-white/65 hover:bg-white/10 hover:text-white"
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ background: s.dot, boxShadow: `0 0 8px ${s.dot}` }}
                      />
                      <span>{s.name}</span>
                    </button>
                  );
                })}
              </div>
              <p className="text-[11px] text-white/45 italic font-serif-botanical">
                Symbolism: {spec.symbolism}
              </p>

              {/* Petal Aura Tint */}
              <div className="pt-1 flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-[0.16em] text-white/45 mr-1">
                  Aura Tint:
                </span>
                {PETAL_TINTS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setPetalTint(t.id)}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                      petalTint === t.id
                        ? "border-white/45 bg-white/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-white/55 hover:text-white"
                    }`}
                  >
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ background: t.dot }}
                    />
                    <span>{t.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Recipient & Sender Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-white/50 mb-1.5">
                  Recipient&apos;s Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                  placeholder="e.g. Ayesha"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/40 transition"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-white/50 mb-1.5">
                  Who Are They To You? (Optional)
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={recipientRelation}
                  onChange={(e) => setRecipientRelation(e.target.value)}
                  placeholder="e.g. My Favorite Person, Best Friend"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/40 transition"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-white/50 mb-1.5">
                  Your Name *
                </label>
                <input
                  type="text"
                  required
                  maxLength={80}
                  value={senderName}
                  onChange={(e) => setSenderName(e.target.value)}
                  placeholder="e.g. Saifan"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/40 transition"
                />
              </div>

              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-white/50 mb-1.5">
                  Closing Sign-Off
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  placeholder="e.g. Always yours,"
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/40 transition"
                />
              </div>
            </div>

            {/* 3. Occasion */}
            <div className="space-y-2">
              <label className="block text-[11px] uppercase tracking-[0.16em] text-white/50">
                Occasion / Mood
              </label>
              <div className="flex flex-wrap gap-1.5">
                {OCCASIONS.map((occ) => (
                  <button
                    key={occ}
                    type="button"
                    onClick={() => setOccasion(occ)}
                    className={`rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                      occasion === occ
                        ? "border-white/40 bg-white/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                    }`}
                  >
                    {occ}
                  </button>
                ))}
              </div>
              <input
                type="text"
                maxLength={60}
                value={occasion}
                onChange={(e) => setOccasion(e.target.value)}
                placeholder="Or type a custom occasion..."
                className="w-full rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2 text-xs text-white placeholder:text-white/30 outline-none focus:border-white/35 transition"
              />
            </div>

            {/* 4. Letter Headline & Body */}
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] uppercase tracking-[0.16em] text-white/50 mb-1.5">
                  Letter Greeting / Title
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={letterTitle}
                  onChange={(e) => setLetterTitle(e.target.value)}
                  placeholder={
                    recipientName.trim()
                      ? `Dear ${recipientName.trim()},`
                      : "e.g. For the quiet light you bring"
                  }
                  className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2.5 font-serif-botanical text-lg text-white placeholder:text-white/30 outline-none focus:border-white/40 transition"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-[11px] uppercase tracking-[0.16em] text-white/50">
                    Your Letter *
                  </label>
                  <span className="text-[10px] font-mono text-white/35">
                    {letterBody.length} / 5000
                  </span>
                </div>
                <textarea
                  required
                  rows={5}
                  maxLength={5000}
                  value={letterBody}
                  onChange={(e) => setLetterBody(e.target.value)}
                  placeholder="Write what you want them to feel when these petals bloom on their screen..."
                  className="w-full rounded-2xl border border-white/12 bg-white/[0.04] px-4 py-3 font-serif-botanical text-lg leading-relaxed text-white placeholder:text-white/30 outline-none focus:border-white/40 transition resize-y"
                />
              </div>
            </div>

            {/* 5. Wax Seal, Stationery Tone & Secret Lock */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <div>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-white/50 mb-2">
                  Wax Seal
                </span>
                <div className="flex flex-wrap gap-2">
                  {SEAL_THEMES.map((seal) => (
                    <button
                      key={seal.id}
                      type="button"
                      onClick={() => setSealColor(seal.id)}
                      title={seal.label}
                      className={`w-7 h-7 rounded-full border transition cursor-pointer ${
                        sealColor === seal.id
                          ? "scale-110 ring-2 ring-white/70 ring-offset-2 ring-offset-[#0a0b11]"
                          : "opacity-75 hover:opacity-100"
                      }`}
                      style={{
                        background: seal.bg,
                        borderColor: seal.ring,
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-[11px] uppercase tracking-[0.16em] text-white/50 mb-2">
                  Stationery Paper
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {PAPER_THEMES.map((paper) => (
                    <button
                      key={paper.id}
                      type="button"
                      onClick={() => setPaperTone(paper.id)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] transition cursor-pointer ${
                        paperTone === paper.id
                          ? "border-white/45 bg-white/15 text-white"
                          : "border-white/10 bg-white/[0.03] text-white/60 hover:text-white"
                      }`}
                    >
                      {paper.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
                <label className="inline-flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showThreads}
                    onChange={(e) => setShowThreads(e.target.checked)}
                    className="rounded border-white/20 bg-white/10 accent-white"
                  />
                  <span>Include gossamer threads in their bloom</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs text-white/75 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={usePasscode}
                    onChange={(e) => setUsePasscode(e.target.checked)}
                    className="rounded border-white/20 bg-white/10 accent-white"
                  />
                  <Lock className="w-3.5 h-3.5 text-white/55" />
                  <span>Protect with a secret word</span>
                </label>
              </div>

              {usePasscode && (
                <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <input
                    type="text"
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Secret word or date (case-insensitive)"
                    className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-white/30 outline-none focus:border-white/40"
                  />
                  <input
                    type="text"
                    maxLength={120}
                    value={passcodeHint}
                    onChange={(e) => setPasscodeHint(e.target.value)}
                    placeholder="Hint for them (e.g. Where we first met)"
                    className="w-full rounded-xl border border-white/12 bg-white/[0.04] px-3 py-2 text-xs text-white placeholder:text-white/30 outline-none focus:border-white/40"
                  />
                </div>
              )}

              <div className="sm:col-span-2 pt-2 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[11px] uppercase tracking-[0.16em] text-white/50">
                  Schedule Delivery (Optional)
                </span>
                <div className="flex items-center gap-2">
                  <input
                    type="datetime-local"
                    min={getLocalDatetimeMin()}
                    value={deliverAtInput}
                    onChange={(e) => setDeliverAtInput(e.target.value)}
                    className="rounded-xl border border-white/15 bg-white/[0.04] px-3 py-1.5 text-xs text-white/85 outline-none focus:border-white/40"
                  />
                  {deliverAtInput && (
                    <button
                      type="button"
                      onClick={() => setDeliverAtInput("")}
                      className="rounded-full border border-white/15 px-2.5 py-1 text-[10px] text-white/60 hover:text-white transition cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {error && (
              <div className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
                {error}
              </div>
            )}

            <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-white/40 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-white/50" />
                <span>
                  {currentUser
                    ? cloudSaveState === "saving"
                      ? "Saving draft to Convex..."
                      : cloudSaveState === "saved"
                      ? "Draft synced to Convex cloud"
                      : `Signed in as ${currentUser.username} · Cloud sync active`
                    : "Guest mode · Saved in this browser until you sign in"}
                </span>
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-white text-zinc-950 font-medium px-6 py-2.5 text-xs sm:text-sm hover:bg-zinc-200 disabled:opacity-50 transition cursor-pointer shadow-[0_0_24px_rgba(255,255,255,0.2)]"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "Sealing Bouquet..." : "Seal & Gift Flowers"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
