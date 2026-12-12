import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  gifts: defineTable({
    slug: v.string(),
    senderToken: v.optional(v.string()),
    flowerId: v.string(),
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
    openedAt: v.optional(v.number()),
    openCount: v.number(),
    replyNote: v.optional(v.string()),
    replyReaction: v.optional(v.string()),
    repliedAt: v.optional(v.number()),
    createdAt: v.number(),
  })
    .index("by_slug", ["slug"])
    .index("by_createdAt", ["createdAt"]),
});
