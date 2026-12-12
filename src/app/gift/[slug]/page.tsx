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
    const spec = getSpecimenById(gift.flowerId);
    const title = `${spec.name} for ${gift.recipientName} — Herbarium`;
    const description = `${gift.senderName} sent ${gift.recipientName} a wax-sealed ${gift.occasion.toLowerCase()} letter with ${spec.name} (${spec.latin}).`;
    return {
      title,
      description,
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
