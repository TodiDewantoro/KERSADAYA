import { EmbedHeight } from "@/components/embed-height";
import { LensPage, type PageQuery } from "@/components/lens-page";

// Same dashboard for iframe use; reports its height to the host page.
export default function EmbedPage({ searchParams }: { searchParams: PageQuery }) {
  return (
    <>
      <EmbedHeight />
      <LensPage searchParams={searchParams} base="/embed" />
    </>
  );
}
