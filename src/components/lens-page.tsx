import { DonorView, Footer, Header, MainView, viewOf } from "@/components/dashboard";
import { getLiveDashboard } from "@/lib/dashboard";

export type PageQuery = Promise<{ lens?: string; lang?: string }>;
export async function LensPage({ searchParams, base }: { searchParams: PageQuery; base: string }) {
  const { lens, lang } = viewOf(await searchParams);
  const data = await getLiveDashboard();
  return (
    <div lang={lang} className="flex min-h-full flex-col">
      <Header data={data} lang={lang} base={base} />
      <main className="flex-1">
        {lens === "donor" ? <DonorView data={data} /> : <MainView data={data} lang={lang} embed={base === "/embed"} />}
      </main>
      <Footer data={data} lang={lang} wide={lens === "donor"} />
    </div>
  );
}
