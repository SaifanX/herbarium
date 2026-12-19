import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";
import { v } from "convex/values";

const VALID_FLOWERS = new Set([
  "white-lilies",
  "red-spider-lily",
  "blue-spider-lily",
  "wisteria",
  "velvet-roses",
  "sakura",
  "moon-lotus",
]);

const VALID_SEALS = new Set([
  "crimson",
  "gold",
  "ivory",
  "sapphire",
  "amethyst",
  "sakura",
]);

const VALID_PAPERS = new Set(["obsidian", "parchment", "moonlight"]);
const VALID_TINTS = new Set([
  "natural",
  "moonlight-gold",
  "twilight-rose",
  "celadon-mist",
  "starlight-blue",
]);

async function hashPasscode(raw: string): Promise<string> {
  const normalized = raw.trim().toLowerCase();
  const data = new TextEncoder().encode(`herbarium-seal:${normalized}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function makeSlug(recipientName: string): string {
  const base = recipientName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 22);
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let token = "";
  for (let i = 0; i < 6; i++) {
    token += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return base ? `for-${base}-${token}` : `bouquet-${token}`;
}

function makeSenderToken(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function sanitizeBouquet(flowerId: string, flowerIds?: string[]): string[] {
  const cleaned = (flowerIds || [flowerId])
    .filter((id) => VALID_FLOWERS.has(id))
    .slice(0, 3);
  return cleaned.length > 0
    ? cleaned
    : [VALID_FLOWERS.has(flowerId) ? flowerId : "white-lilies"];
}

async function resolveGiftAccess(
  gift: {
    senderId?: Id<"users">;
    senderToken?: string;
    deliverAt?: number;
    passcodeHash?: string;
    revokedAt?: number;
  },
  args: { senderToken?: string; passcodeAttempt?: string },
  userId: Id<"users"> | null,
  now: number
) {
  const isAccountSender = Boolean(userId && gift.senderId && userId === gift.senderId);
  const isTokenSender = Boolean(
    gift.senderToken && args.senderToken && args.senderToken === gift.senderToken
  );
  const isSender = isAccountSender || isTokenSender;
  const isRevoked = Boolean(gift.revokedAt);
  const isScheduledLocked = Boolean(gift.deliverAt && gift.deliverAt > now && !isSender);
  const hasPasscode = Boolean(gift.passcodeHash);
  let unlocked = (!hasPasscode && !isScheduledLocked && !isRevoked) || isSender;

  if (
    !isScheduledLocked &&
    !isRevoked &&
    hasPasscode &&
    !unlocked &&
    args.passcodeAttempt &&
    args.passcodeAttempt.trim()
  ) {
    const attemptHash = await hashPasscode(args.passcodeAttempt);
    if (attemptHash === gift.passcodeHash) {
      unlocked = true;
    }
  }

  return { isSender, isAccountSender, isRevoked, isScheduledLocked, hasPasscode, unlocked };
}

function toSummary(gift: {
  slug: string;
  flowerId: string;
  flowerIds?: string[];
  petalTint?: string;
  recipientName: string;
  senderName: string;
  occasion: string;
  sealColor: string;
  deliverAt?: number;
  openedAt?: number;
  openCount: number;
  replyNote?: string;
  replyReaction?: string;
  repliedAt?: number;
  revokedAt?: number;
  createdAt: number;
}) {
  return {
    slug: gift.slug,
    flowerId: gift.flowerId,
    flowerIds: gift.flowerIds,
    petalTint: gift.petalTint,
    recipientName: gift.recipientName,
    senderName: gift.senderName,
    occasion: gift.occasion,
    sealColor: gift.sealColor,
    deliverAt: gift.deliverAt,
    openedAt: gift.openedAt,
    openCount: gift.openCount,
    replyNote: gift.replyNote,
    replyReaction: gift.replyReaction,
    repliedAt: gift.repliedAt,
    revokedAt: gift.revokedAt,
    createdAt: gift.createdAt,
  };
}

/**
 * Creates a new flower gift (1-3 flowers) + letter.
 * Links it to the signed-in user's account when authenticated, and also returns a guest senderToken.
 */
export const createGift = mutation({
  args: {
    flowerId: v.string(),
    flowerIds: v.optional(v.array(v.string())),
    petalTint: v.optional(v.string()),
    recipientName: v.string(),
    recipientRelation: v.optional(v.string()),
    senderName: v.string(),
    occasion: v.string(),
    letterTitle: v.string(),
    letterBody: v.string(),
    signature: v.optional(v.string()),
    sealColor: v.string(),
    paperTone: v.string(),
    showThreads: v.boolean(),
    passcode: v.optional(v.string()),
    passcodeHint: v.optional(v.string()),
    deliverAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    const recipientName = args.recipientName.trim();
    const senderName = args.senderName.trim();
    const letterTitle = args.letterTitle.trim();
    const letterBody = args.letterBody.trim();
    const occasion = args.occasion.trim() || "Just Because";

    if (!recipientName) throw new Error("Recipient name is required.");
    if (!senderName) throw new Error("Sender name is required.");
    if (!letterBody) throw new Error("Letter message cannot be empty.");
    if (!VALID_FLOWERS.has(args.flowerId)) {
      throw new Error("Selected botanical specimen is invalid.");
    }

    const flowerIds = sanitizeBouquet(args.flowerId, args.flowerIds);
    const primaryFlower = flowerIds[0];

    const sealColor = VALID_SEALS.has(args.sealColor) ? args.sealColor : "crimson";
    const paperTone = VALID_PAPERS.has(args.paperTone) ? args.paperTone : "obsidian";
    const petalTint =
      args.petalTint && VALID_TINTS.has(args.petalTint) ? args.petalTint : "natural";

    let slug = makeSlug(recipientName);
    for (let attempt = 0; attempt < 5; attempt++) {
      const existing = await ctx.db
        .query("gifts")
        .withIndex("by_slug", (q) => q.eq("slug", slug))
        .unique();
      if (!existing) break;
      slug = makeSlug(recipientName);
    }

    const trimmedPasscode = args.passcode?.trim();
    const passcodeHash = trimmedPasscode
      ? await hashPasscode(trimmedPasscode)
      : undefined;

    const senderToken = makeSenderToken();

    const id = await ctx.db.insert("gifts", {
      slug,
      senderId: userId ?? undefined,
      senderToken,
      flowerId: primaryFlower,
      flowerIds,
      petalTint,
      recipientName: recipientName.slice(0, 80),
      recipientRelation: args.recipientRelation?.trim().slice(0, 80) || undefined,
      senderName: senderName.slice(0, 80),
      occasion: occasion.slice(0, 60),
      letterTitle: (letterTitle || `Dear ${recipientName},`).slice(0, 120),
      letterBody: letterBody.slice(0, 5000),
      signature: args.signature?.trim().slice(0, 80) || undefined,
      sealColor,
      paperTone,
      showThreads: args.showThreads,
      passcodeHash,
      passcodeHint: trimmedPasscode
        ? args.passcodeHint?.trim().slice(0, 120) || undefined
        : undefined,
      deliverAt: args.deliverAt && args.deliverAt > Date.now() ? args.deliverAt : undefined,
      openCount: 0,
      createdAt: Date.now(),
    });

    return { id, slug, senderToken, linkedToAccount: Boolean(userId) };
  },
});

/**
 * Fetches a gift by slug. Recognizes sender via Convex Auth userId OR fallback senderToken.
 * Respects scheduled deliverAt, revocation, and optional passcode lock.
 */
export const getBySlug = query({
  args: {
    slug: v.string(),
    passcodeAttempt: v.optional(v.string()),
    senderToken: v.optional(v.string()),
    clockTick: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) return null;

    const userId = await getAuthUserId(ctx);
    const access = await resolveGiftAccess(gift, args, userId, Date.now());
    const hideDetails = (access.isScheduledLocked || access.isRevoked) && !access.isSender;

    return {
      _id: gift._id,
      slug: gift.slug,
      isSender: access.isSender,
      isAccountSender: access.isAccountSender,
      hasCloudOwner: Boolean(gift.senderId),
      isRevoked: access.isRevoked,
      revokedAt: gift.revokedAt,
      flowerId: gift.flowerId,
      flowerIds: gift.flowerIds && gift.flowerIds.length > 0 ? gift.flowerIds : [gift.flowerId],
      petalTint: gift.petalTint || "natural",
      recipientName: gift.recipientName,
      recipientRelation: hideDetails ? undefined : gift.recipientRelation,
      senderName: gift.senderName,
      occasion: hideDetails ? "Sealed Post" : gift.occasion,
      letterTitle: access.unlocked ? gift.letterTitle : "",
      letterBody: access.unlocked ? gift.letterBody : null,
      signature: access.unlocked ? gift.signature : null,
      sealColor: gift.sealColor,
      paperTone: gift.paperTone,
      showThreads: gift.showThreads,
      hasPasscode: access.hasPasscode,
      unlocked: access.unlocked,
      isScheduledLocked: access.isScheduledLocked,
      deliverAt: gift.deliverAt,
      passcodeHint: gift.passcodeHint,
      openedAt: gift.openedAt,
      openCount: gift.openCount,
      replyNote: access.unlocked ? gift.replyNote : undefined,
      replyReaction: access.unlocked ? gift.replyReaction : undefined,
      repliedAt: gift.repliedAt,
      updatedAt: gift.updatedAt,
      createdAt: gift.createdAt,
    };
  },
});

/**
 * Records when the recipient breaks the wax seal and opens the letter.
 * Verifies schedule, revocation, and passcode before recording an open,
 * and saves recipientId so signed-in recipients get a cloud "Received" inbox.
 */
export const markOpened = mutation({
  args: {
    slug: v.string(),
    senderToken: v.optional(v.string()),
    passcodeAttempt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) return null;

    const userId = await getAuthUserId(ctx);
    const now = Date.now();
    const access = await resolveGiftAccess(gift, args, userId, now);

    if (access.isSender) {
      return { openedAt: gift.openedAt ?? null, ignoredSenderPreview: true, unlocked: true };
    }

    if (!access.unlocked || access.isScheduledLocked || access.isRevoked) {
      return { openedAt: null, ignoredSenderPreview: false, unlocked: false };
    }

    await ctx.db.patch(gift._id, {
      openedAt: gift.openedAt ?? now,
      openCount: gift.openCount + 1,
      recipientId: gift.recipientId ?? userId ?? undefined,
    });
    return { openedAt: gift.openedAt ?? now, ignoredSenderPreview: false, unlocked: true };
  },
});

/**
 * Migrates a guest-sent bouquet into the signed-in user's cloud account using its senderToken.
 */
export const claimGift = mutation({
  args: {
    slug: v.string(),
    senderToken: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) throw new Error("Sign in first to save this bouquet to your account.");

    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) return { ok: false, reason: "not_found" as const };
    if (gift.senderId && gift.senderId !== userId) {
      return { ok: false, reason: "already_claimed" as const };
    }
    if (gift.senderId === userId) {
      return { ok: true, alreadyLinked: true };
    }
    if (!gift.senderToken || args.senderToken !== gift.senderToken) {
      throw new Error("Invalid sender key for this bouquet.");
    }

    await ctx.db.patch(gift._id, { senderId: userId });
    return { ok: true, alreadyLinked: false };
  },
});

/**
 * Updates a sealed gift's letter details (sender-only, before the recipient opens it).
 */
export const updateGift = mutation({
  args: {
    slug: v.string(),
    senderToken: v.optional(v.string()),
    flowerIds: v.optional(v.array(v.string())),
    petalTint: v.optional(v.string()),
    occasion: v.optional(v.string()),
    letterTitle: v.optional(v.string()),
    letterBody: v.optional(v.string()),
    signature: v.optional(v.string()),
    sealColor: v.optional(v.string()),
    paperTone: v.optional(v.string()),
    showThreads: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) throw new Error("Gift bouquet not found.");
    const userId = await getAuthUserId(ctx);
    const access = await resolveGiftAccess(gift, args, userId, Date.now());
    if (!access.isSender) {
      throw new Error("Only the sender can edit this sealed letter.");
    }
    if (gift.revokedAt) {
      throw new Error("This bouquet has been recalled and cannot be edited.");
    }
    if (gift.openedAt) {
      throw new Error("This wax seal has already been broken by the recipient.");
    }

    const patch: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.flowerIds && args.flowerIds.length > 0) {
      const cleaned = sanitizeBouquet(gift.flowerId, args.flowerIds);
      patch.flowerIds = cleaned;
      patch.flowerId = cleaned[0];
    }
    if (args.petalTint && VALID_TINTS.has(args.petalTint)) {
      patch.petalTint = args.petalTint;
    }
    if (args.occasion !== undefined) {
      patch.occasion = (args.occasion.trim() || "Just Because").slice(0, 60);
    }
    if (args.letterTitle !== undefined) {
      patch.letterTitle = (args.letterTitle.trim() || `Dear ${gift.recipientName},`).slice(0, 120);
    }
    if (args.letterBody !== undefined) {
      const body = args.letterBody.trim();
      if (!body) throw new Error("Letter message cannot be empty.");
      patch.letterBody = body.slice(0, 5000);
    }
    if (args.signature !== undefined) {
      patch.signature = args.signature.trim().slice(0, 80) || undefined;
    }
    if (args.sealColor && VALID_SEALS.has(args.sealColor)) {
      patch.sealColor = args.sealColor;
    }
    if (args.paperTone && VALID_PAPERS.has(args.paperTone)) {
      patch.paperTone = args.paperTone;
    }
    if (typeof args.showThreads === "boolean") {
      patch.showThreads = args.showThreads;
    }

    await ctx.db.patch(gift._id, patch);
    return { ok: true };
  },
});

/**
 * Recalls / revokes a bouquet (sender-only).
 */
export const revokeGift = mutation({
  args: {
    slug: v.string(),
    senderToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) throw new Error("Gift bouquet not found.");
    const userId = await getAuthUserId(ctx);
    const access = await resolveGiftAccess(gift, args, userId, Date.now());
    if (!access.isSender) {
      throw new Error("Only the sender can recall this bouquet.");
    }

    await ctx.db.patch(gift._id, { revokedAt: Date.now() });
    return { ok: true };
  },
});

/**
 * Two-way keepsake thread insertion.
 */
export const sendReply = mutation({
  args: {
    slug: v.string(),
    replyNote: v.string(),
    replyReaction: v.optional(v.string()),
    senderToken: v.optional(v.string()),
    passcodeAttempt: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) throw new Error("Gift bouquet not found.");
    const note = args.replyNote.trim();
    if (!note) throw new Error("Please write a short note before sending.");

    const userId = await getAuthUserId(ctx);
    const now = Date.now();
    const access = await resolveGiftAccess(gift, args, userId, now);
    if (access.isRevoked) throw new Error("This bouquet is no longer active.");
    if (!access.unlocked) {
      throw new Error("Unseal the letter before sending a keepsake note.");
    }

    const reaction = args.replyReaction?.trim().slice(0, 30) || "Heartfelt";

    await ctx.db.insert("replies", {
      giftSlug: gift.slug,
      authorRole: access.isSender ? "sender" : "receiver",
      authorName: access.isSender ? gift.senderName : gift.recipientName,
      reaction: access.isSender ? undefined : reaction,
      message: note.slice(0, 1000),
      createdAt: now,
    });

    if (!access.isSender) {
      await ctx.db.patch(gift._id, {
        replyNote: note.slice(0, 1000),
        replyReaction: reaction,
        repliedAt: now,
        recipientId: gift.recipientId ?? userId ?? undefined,
      });
    }

    return { ok: true };
  },
});

/**
 * Fetches all keepsake thread replies for a gift (only when unlocked/authorized).
 */
export const getReplies = query({
  args: {
    slug: v.string(),
    senderToken: v.optional(v.string()),
    passcodeAttempt: v.optional(v.string()),
    clockTick: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) return [];
    const userId = await getAuthUserId(ctx);
    const access = await resolveGiftAccess(gift, args, userId, Date.now());
    if (!access.unlocked) return [];

    return await ctx.db
      .query("replies")
      .withIndex("by_giftSlug", (q) => q.eq("giftSlug", args.slug))
      .order("asc")
      .take(50);
  },
});

/**
 * Cloud-synced Sent Bouquets for the signed-in user (no localStorage needed).
 */
export const listMySentGifts = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const rows = await ctx.db
      .query("gifts")
      .withIndex("by_senderId", (q) => q.eq("senderId", userId))
      .order("desc")
      .take(50);
    return rows.map(toSummary);
  },
});

/**
 * Cloud-synced Received Bouquets opened by the signed-in user.
 */
export const listMyReceivedGifts = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return [];
    const rows = await ctx.db
      .query("gifts")
      .withIndex("by_recipientId", (q) => q.eq("recipientId", userId))
      .order("desc")
      .take(50);
    return rows.map(toSummary);
  },
});

/**
 * Guest fallback: returns live status summaries for locally saved gift slugs.
 */
export const getSentSummaries = query({
  args: {
    slugs: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const uniqueSlugs = Array.from(new Set(args.slugs)).slice(0, 30);
    const results = await Promise.all(
      uniqueSlugs.map(async (slug) => {
        const gift = await ctx.db
          .query("gifts")
          .withIndex("by_slug", (q) => q.eq("slug", slug))
          .unique();
        if (!gift) return null;
        return toSummary(gift);
      })
    );
    return results.filter((item): item is NonNullable<typeof item> => item !== null);
  },
});
