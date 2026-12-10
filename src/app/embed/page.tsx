import { EmbedHeight } from "@/components/embed-height";
import { LensPage } from "@/components/lens-page";

// Same dashboard for iframe use; reports its height to the host page.
export default function EmbedPage({ searchParams }: { searchParams: Promise<{ lens?: string }> }) {
  return (
    <>
      <EmbedHeight />
      <LensPage searchParams={searchParams} base="/embed" />
    </>
  );
}
