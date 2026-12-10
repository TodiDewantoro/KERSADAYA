import { ComingSoon, Footer, GlobalView, Header, LENSES, MikroView, Ticker, type Lens } from "@/components/dashboard";
import { getLiveDashboard } from "@/lib/dashboard";

export async function LensPage({ searchParams, base }: { searchParams: Promise<{ lens?: string }>; base: string }) {
  const { lens: raw } = await searchParams;
  const lens: Lens = LENSES.some((l) => l.id === raw) ? (raw as Lens) : "mikro";
  const data = await getLiveDashboard();
  const en = lens === "global";
  return (
    <div lang={en ? "en" : "id"} className="flex min-h-full flex-col">
      <Header data={data} lens={lens} base={base} />
      {lens === "mikro" && <Ticker items={data.ticker} />}
      <main className="flex-1">
        {lens === "mikro" && <MikroView data={data} embed={base === "/embed"} />}
        {lens === "global" && <GlobalView data={data} />}
        {(lens === "meso" || lens === "makro") && <ComingSoon lens={lens} />}
      </main>
      <Footer data={data} lang={en ? "en" : "id"} />
    </div>
  );
}
