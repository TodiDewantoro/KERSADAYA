import Link from "next/link";
import { LockIcon } from "lucide-react";

import { DEV_LOGIN, auth, signIn, signOut } from "@/auth";
import { MergeForm } from "@/components/merge-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import fallback from "@/data/merge-fallback.json";
import { OWNER, getDashboard, mergeableModules } from "@/lib/data";

export const metadata = { title: "Gabungkan knowledge · KERSADAYA" };

export default async function GabungkanPage() {
  const session = await auth();
  const google = Boolean(process.env.AUTH_GOOGLE_ID);

  return (
    <div className="flex min-h-full flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-border-default bg-surface px-4 py-3 md:px-6">
        <Link href="/" className="text-lg font-semibold tracking-tight text-teal">KERSADAYA</Link>
        {session?.user && (
          <form action={async () => { "use server"; await signOut({ redirectTo: "/gabungkan" }); }} className="flex items-center gap-2 text-sm">
            <span className="text-text-muted">{session.user.name}</span>
            <Button variant="outline" size="sm" type="submit">Keluar</Button>
          </form>
        )}
      </header>
      <main className="flex flex-1 flex-col gap-4 p-4 md:p-6">
        <div>
          <h1 className="text-xl font-semibold text-text-ink">Gabungkan knowledge</h1>
          <p className="text-sm text-text-muted">
            Bandingkan pengalaman beberapa organisasi dan lihat apa yang bisa diadaptasi untuk wilayah Anda.
          </p>
        </div>
        {session?.user ? (
          <MergeForm
            fallback={fallback}
            modules={mergeableModules(await getDashboard()).map((m) => ({
              id: m.id, title: m.title, region: m.region, url: m.url, owner: OWNER[m.source] ?? m.source,
            }))}
          />
        ) : (
          <Card className="max-w-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><LockIcon className="size-4" aria-hidden /> Masuk untuk menggabungkan</CardTitle>
              <CardDescription>
                Semua isi KERSADAYA terbuka untuk umum. Masuk hanya diperlukan untuk menggabungkan modul. Hasilnya hanya
                terlihat oleh Anda dan tidak disimpan di server.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              {google ? (
                <form action={async () => { "use server"; await signIn("google", { redirectTo: "/gabungkan" }); }}>
                  <Button type="submit">Masuk dengan Google</Button>
                </form>
              ) : (
                <p className="text-sm text-text-muted">Login Google belum dikonfigurasi di server ini.</p>
              )}
              {DEV_LOGIN && (
                <form action={async () => { "use server"; await signIn("demo", { redirectTo: "/gabungkan" }); }}>
                  <Button type="submit" variant="outline">Masuk sebagai demo (mode pengembangan)</Button>
                </form>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
