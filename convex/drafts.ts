import { getAuthUserId } from "@convex-dev/auth/server";
import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Fetches the signed-in user's cloud-synced letter draft, or null.
 */
export const getMyDraft = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return null;
    return await ctx.db
      .query("drafts")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", userId))
      .unique();
  },
});

/**
 * Upserts the signed-in user's active letter draft in Convex (excluding passcode).
 */
export const saveDraft = mutation({
  args: {
    flowerIds: v.array(v.string()),
    petalTint: v.string(),
    recipientName: v.string(),
    recipientRelation: v.string(),
    senderName: v.string(),
    occasion: v.string(),
    letterTitle: v.string(),
    letterBody: v.string(),
    signature: v.string(),
    sealColor: v.string(),
    paperTone: v.string(),
    showThreads: v.boolean(),
    deliverAtInput: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { ok: false, unauthenticated: true };

    const updatedAt = Date.now();
    const payload = {
      ownerId: userId,
      flowerIds: args.flowerIds.slice(0, 3),
      petalTint: args.petalTint.slice(0, 40),
      recipientName: args.recipientName.slice(0, 80),
      recipientRelation: args.recipientRelation.slice(0, 80),
      senderName: args.senderName.slice(0, 80),
      occasion: args.occasion.slice(0, 60),
      letterTitle: args.letterTitle.slice(0, 120),
      letterBody: args.letterBody.slice(0, 5000),
      signature: args.signature.slice(0, 80),
      sealColor: args.sealColor.slice(0, 30),
      paperTone: args.paperTone.slice(0, 30),
      showThreads: args.showThreads,
      deliverAtInput: args.deliverAtInput?.slice(0, 40) || undefined,
      updatedAt,
    };

    const existing = await ctx.db
      .query("drafts")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", userId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, payload);
    } else {
      await ctx.db.insert("drafts", payload);
    }

    return { ok: true, updatedAt };
  },
});

/**
 * Deletes the signed-in user's cloud draft (on seal or reset).
 */
export const clearDraft = mutation({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) return { ok: false };

    const existing = await ctx.db
      .query("drafts")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", userId))
      .unique();

    if (existing) {
      await ctx.db.delete(existing._id);
    }
    return { ok: true };
  },
});
