import { LensPage } from "@/components/lens-page";

export default function Page({ searchParams }: { searchParams: Promise<{ lens?: string }> }) {
  return <LensPage searchParams={searchParams} base="/" />;
}
