import { DonorView, Footer, GlobalView, Header, LocalView, NationalView, RegionalView, lensOf } from "@/components/dashboard";
import { getLiveDashboard } from "@/lib/dashboard";

export async function LensPage({ searchParams, base }: { searchParams: Promise<{ lens?: string }>; base: string }) {
  const lens = lensOf((await searchParams).lens);
  const data = await getLiveDashboard();
  const en = lens === "donor";
  return (
    <div lang={en ? "en" : "id"} className="flex min-h-full flex-col">
      <Header data={data} lens={lens} base={base} />
      <main className="flex-1">
        {lens === "lokal" && <LocalView data={data} embed={base === "/embed"} />}
        {lens === "regional" && <RegionalView data={data} />}
        {lens === "nasional" && <NationalView data={data} />}
        {lens === "global" && <GlobalView data={data} />}
        {lens === "donor" && <DonorView data={data} />}
      </main>
      <Footer data={data} lang={en ? "en" : "id"} />
    </div>
  );
}
