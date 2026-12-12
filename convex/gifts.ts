import { mutation, query } from "./_generated/server";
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

/**
 * Creates a new flower gift (1-3 flowers) + letter and returns its slug and private senderToken.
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

    const cleanedFlowerIds = (args.flowerIds || [args.flowerId])
      .filter((id) => VALID_FLOWERS.has(id))
      .slice(0, 3);
    const flowerIds = cleanedFlowerIds.length > 0 ? cleanedFlowerIds : [args.flowerId];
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
      senderToken,
      flowerId: primaryFlower,
      flowerIds,
      petalTint,
      recipientName: recipientName.slice(0, 80),
      recipientRelation: args.recipientRelation?.trim().slice(0, 80) || undefined,
      senderName: senderName.slice(0, 80),
      occasion: occasion.slice(0, 60),
      letterTitle: (letterTitle || `For ${recipientName}`).slice(0, 120),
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

    return { id, slug, senderToken };
  },
});

/**
 * Fetches a gift by slug. Distinguishes sender (via senderToken) from recipient.
 * Respects scheduled deliverAt and optional passcode lock.
 */
export const getBySlug = query({
  args: {
    slug: v.string(),
    passcodeAttempt: v.optional(v.string()),
    senderToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) return null;

    const isSender = Boolean(
      gift.senderToken && args.senderToken && args.senderToken === gift.senderToken
    );

    const isScheduledLocked = Boolean(
      gift.deliverAt && gift.deliverAt > Date.now() && !isSender
    );

    const hasPasscode = Boolean(gift.passcodeHash);
    let unlocked = (!hasPasscode && !isScheduledLocked) || isSender;

    if (
      !isScheduledLocked &&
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

    return {
      _id: gift._id,
      slug: gift.slug,
      isSender,
      flowerId: gift.flowerId,
      flowerIds: gift.flowerIds && gift.flowerIds.length > 0 ? gift.flowerIds : [gift.flowerId],
      petalTint: gift.petalTint || "natural",
      recipientName: gift.recipientName,
      recipientRelation: gift.recipientRelation,
      senderName: gift.senderName,
      occasion: gift.occasion,
      letterTitle: gift.letterTitle,
      letterBody: unlocked ? gift.letterBody : null,
      signature: unlocked ? gift.signature : null,
      sealColor: gift.sealColor,
      paperTone: gift.paperTone,
      showThreads: gift.showThreads,
      hasPasscode,
      unlocked,
      isScheduledLocked,
      deliverAt: gift.deliverAt,
      passcodeHint: gift.passcodeHint,
      openedAt: gift.openedAt,
      openCount: gift.openCount,
      replyNote: gift.replyNote,
      replyReaction: gift.replyReaction,
      repliedAt: gift.repliedAt,
      createdAt: gift.createdAt,
    };
  },
});

/**
 * Records when the recipient breaks the wax seal and opens the letter.
 */
export const markOpened = mutation({
  args: {
    slug: v.string(),
    senderToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) return null;

    if (gift.senderToken && args.senderToken && args.senderToken === gift.senderToken) {
      return { openedAt: gift.openedAt ?? null, ignoredSenderPreview: true };
    }

    const now = Date.now();
    await ctx.db.patch(gift._id, {
      openedAt: gift.openedAt ?? now,
      openCount: gift.openCount + 1,
    });
    return { openedAt: gift.openedAt ?? now, ignoredSenderPreview: false };
  },
});

/**
 * Legacy single-reply helper + two-way keepsake thread insertion.
 */
export const sendReply = mutation({
  args: {
    slug: v.string(),
    replyNote: v.string(),
    replyReaction: v.optional(v.string()),
    senderToken: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const gift = await ctx.db
      .query("gifts")
      .withIndex("by_slug", (q) => q.eq("slug", args.slug))
      .unique();

    if (!gift) throw new Error("Gift bouquet not found.");
    const note = args.replyNote.trim();
    if (!note) throw new Error("Please write a short note before sending.");

    const isSender = Boolean(
      gift.senderToken && args.senderToken && args.senderToken === gift.senderToken
    );

    const now = Date.now();
    const reaction = args.replyReaction?.trim().slice(0, 30) || "Heartfelt";

    await ctx.db.insert("replies", {
      giftSlug: gift.slug,
      authorRole: isSender ? "sender" : "receiver",
      authorName: isSender ? gift.senderName : gift.recipientName,
      reaction: isSender ? undefined : reaction,
      message: note.slice(0, 1000),
      createdAt: now,
    });

    if (!isSender) {
      await ctx.db.patch(gift._id, {
        replyNote: note.slice(0, 1000),
        replyReaction: reaction,
        repliedAt: now,
      });
    }

    return { ok: true };
  },
});

/**
 * Fetches all keepsake thread replies for a gift.
 */
export const getReplies = query({
  args: {
    slug: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("replies")
      .withIndex("by_giftSlug", (q) => q.eq("giftSlug", args.slug))
      .order("asc")
      .take(50);
  },
});

/**
 * Returns live status summaries for a sender's locally saved gift slugs.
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
        return {
          slug: gift.slug,
          flowerId: gift.flowerId,
          flowerIds: gift.flowerIds,
          recipientName: gift.recipientName,
          occasion: gift.occasion,
          sealColor: gift.sealColor,
          openedAt: gift.openedAt,
          openCount: gift.openCount,
          replyNote: gift.replyNote,
          replyReaction: gift.replyReaction,
          repliedAt: gift.repliedAt,
          createdAt: gift.createdAt,
        };
      })
    );
    return results.filter((item): item is NonNullable<typeof item> => item !== null);
  },
});
