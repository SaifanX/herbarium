import GiftViewer from "@/components/herbarium/GiftViewer";

export default async function GiftPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <GiftViewer slug={slug} />;
}
