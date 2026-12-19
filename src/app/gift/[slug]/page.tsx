import type { Metadata } from "next";
import { fetchQuery } from "convex/nextjs";
import { api } from "../../../../convex/_generated/api";
import GiftViewer from "@/components/herbarium/GiftViewer";
import { getSpecimenById } from "@/lib/herbarium/specimens";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const gift = await fetchQuery(api.gifts.getBySlug, { slug });
    if (!gift) {
      return {
        title: "Bouquet Not Found — Herbarium",
      };
    }
    if (gift.isScheduledLocked || gift.isRevoked) {
      const title = `A Sealed Bouquet for ${gift.recipientName} — Herbarium`;
      const description = `${gift.senderName} sent a botanical letter to ${gift.recipientName}.`;
      return {
        title,
        description,
        robots: { index: false, follow: false },
        openGraph: { title, description, type: "website" },
        twitter: { card: "summary", title, description },
      };
    }
    const flowerNames = (gift.flowerIds || [gift.flowerId])
      .map((id) => getSpecimenById(id).name)
      .join(" & ");
    const spec = getSpecimenById(gift.flowerId);
    const title = `${flowerNames} for ${gift.recipientName} — Herbarium`;
    const description = `${gift.senderName} sent ${gift.recipientName} a wax-sealed ${gift.occasion.toLowerCase()} letter with ${flowerNames} (${spec.latin}).`;
    return {
      title,
      description,
      robots: { index: false, follow: false },
      openGraph: {
        title,
        description,
        type: "website",
      },
      twitter: {
        card: "summary",
        title,
        description,
      },
    };
  } catch {
    return {
      title: "A Botanical Letter — Herbarium",
      robots: { index: false, follow: false },
    };
  }
}

export default async function GiftPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <GiftViewer slug={slug} />;
}
