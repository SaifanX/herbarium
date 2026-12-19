import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({}),

  gifts: defineTable({
    slug: v.string(),
    senderId: v.optional(v.id("users")),
    recipientId: v.optional(v.id("users")),
    senderToken: v.optional(v.string()),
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
    passcodeHash: v.optional(v.string()),
    passcodeHint: v.optional(v.string()),
    deliverAt: v.optional(v.number()),
    openedAt: v.optional(v.number()),
    openCount: v.number(),
    replyNote: v.optional(v.string()),
    replyReaction: v.optional(v.string()),
    repliedAt: v.optional(v.number()),
    updatedAt: v.optional(v.number()),
    revokedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_createdAt", ["createdAt"])
    .index("by_senderId", ["senderId", "createdAt"])
    .index("by_recipientId", ["recipientId", "createdAt"]),

  drafts: defineTable({
    ownerId: v.id("users"),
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
    updatedAt: v.number(),
  }).index("by_ownerId", ["ownerId"]),

  replies: defineTable({
    giftSlug: v.string(),
    authorRole: v.union(v.literal("sender"), v.literal("receiver")),
    authorName: v.string(),
    reaction: v.optional(v.string()),
    message: v.string(),
    createdAt: v.number(),
  }).index("by_giftSlug", ["giftSlug", "createdAt"]),
});
