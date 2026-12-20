// Features whose screen is ready but whose data is not: why, what is needed, from whom.
// Shown next to the feature itself and together in "Catatan kritis".

export type Pending = { feature: string; why: string; need: string; from: string; meanwhile: string };
export const PENDING = {
  traffic: {
    feature: "Kunjungan website",
    why: "Jumlah pengunjung hanya bisa dilihat pemilik website.",
    need: "Akses baca Google Analytics",
    from: "Tiap jaringan",
    meanwhile: "Yang tampil baru kebaruan isi website.",
  },
  members: {
    feature: "Kontribusi anggota, selain JMK",
    why: "Daftar anggota resmi belum kami terima, kecuali JMK yang menampilkannya di website.",
    need: "Daftar nama organisasi anggota",
    from: "LOKADAYA, WLHL, ILL, KSO",
    meanwhile: "JMK memakai data asli. Jaringan lain menunggu.",
  },
  ill: {
    feature: "Kabar ILL",
    why: "Website ILL (near.ngo) menolak pembacaan otomatis dengan captcha.",
    need: "Izin untuk server KERSADAYA",
    from: "NEAR / ILL",
    meanwhile: "Kartu ILL memakai ilustrasi.",
  },
  wlhl: {
    feature: "Kabar WLHL",
    why: "Cerita Perempuan di situs WLHL adalah konten sensitif. Judulnya ditulis ulang AI tanpa nama orang; bila gagal diperiksa, tampil judul netral.",
    need: "Pembacaan AI atas Cerita Perempuan",
    from: "Tim KERSADAYA",
    meanwhile: "Judul tanpa nama dan tautan. Klasifikasi, kabupaten, dan ringkasan anonim menyusul setelah halamannya dibaca AI.",
  },
  logo: {
    feature: "Logo jaringan",
    why: "Logo di website belum tentu logo resmi, dan izin pakainya belum ada.",
    need: "File logo resmi dan izin pakai",
    from: "Tiap jaringan",
    meanwhile: "Semua jaringan tampil dengan nama, ukuran sama.",
  },
  phase: {
    feature: "Respons, rehabilitasi, rekonstruksi di peta",
    why: "Lokasinya baru tampil setelah AI membaca halaman jaringan, dan hanya bila halaman itu menyebut satu kabupaten.",
    need: "Satu kali analisis AI atas halaman jaringan",
    from: "Tim KERSADAYA",
    meanwhile: "Belum ada aksi respons di peta.",
  },
  bnpb: {
    feature: "Status bencana nasional",
    why: "Penetapan bencana nasional dikeluarkan BNPB, dan akses datanya belum ada.",
    need: "Akses data BNPB",
    from: "BNPB, lewat tim program",
    meanwhile: "Penetapan diisi manual bila ada.",
  },
  pdf: {
    feature: "Isi modul dan PDF",
    why: "Sistem baru membaca judul, belum isi dokumen.",
    need: "Pembacaan isi dokumen",
    from: "Tim KERSADAYA",
    meanwhile: "Keterkaitan antarmodul dihitung dari judul.",
  },
} satisfies Record<string, Pending>;
export type PendingId = keyof typeof PENDING;

// Who each item waits for, as grouped in "Catatan kritis".
export const WAITING_FOR: { id: string; label: string; en: string; items: PendingId[] }[] = [
  { id: "jaringan", label: "Menunggu dari jaringan", en: "Waiting for the networks", items: ["traffic", "members", "ill", "logo"] },
  { id: "bnpb", label: "Menunggu dari BNPB", en: "Waiting for BNPB", items: ["bnpb"] },
  { id: "kami", label: "Dikerjakan tim KERSADAYA", en: "In progress at KERSADAYA", items: ["phase", "pdf", "wlhl"] },
];

export const PENDING_EN: Record<PendingId, Pending> = {
  traffic: { feature: "Website visits", why: "Only the owner of a website can see its visitor numbers.", need: "Read access to Google Analytics", from: "Each network", meanwhile: "Only how recent the content is can be shown." },
  members: { feature: "Member contributions, other than JMK", why: "We have not received the official member lists, except JMK's, which is on its website.", need: "List of member organisations", from: "LOKADAYA, WLHL, ILL, KSO", meanwhile: "JMK uses real data. The other networks are waiting." },
  ill: { feature: "ILL news", why: "The ILL website (near.ngo) refuses automated reading with a captcha.", need: "Permission for the KERSADAYA server", from: "NEAR / ILL", meanwhile: "The ILL card is illustrative." },
  wlhl: { feature: "WLHL news", why: "Stories on the WLHL site are sensitive content. AI rewrites each title without the person's name; if the rewrite fails the check, a neutral title shows.", need: "AI reading of the stories", from: "KERSADAYA team", meanwhile: "Title without a name, and link. Class, district and anonymous overview follow once AI has read the page." },
  logo: { feature: "Network logos", why: "Logos found on websites may not be the official ones, and we have no permission to use them.", need: "Official logo files and permission to use them", from: "Each network", meanwhile: "Every network is shown by name, at the same size." },
  phase: { feature: "Response, recovery and reconstruction on the map", why: "Locations appear once AI has read the networks' pages, and only when a page names one district.", need: "One AI analysis of the networks' pages", from: "KERSADAYA team", meanwhile: "No response action is on the map yet." },
  bnpb: { feature: "National disaster status", why: "National disasters are declared by BNPB, and we have no access to its data yet.", need: "Access to BNPB data", from: "BNPB, through the programme team", meanwhile: "Declarations are entered by hand, if any." },
  pdf: { feature: "Contents of modules and PDFs", why: "The system reads titles, not yet the documents themselves.", need: "Reading the document contents", from: "KERSADAYA team", meanwhile: "Links between modules are worked out from their titles." },
};
