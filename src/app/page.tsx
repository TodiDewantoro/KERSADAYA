import { LensPage, type PageQuery } from "@/components/lens-page";

export default function Page({ searchParams }: { searchParams: PageQuery }) {
  return <LensPage searchParams={searchParams} base="/" />;
}
