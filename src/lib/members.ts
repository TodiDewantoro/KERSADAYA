// Which member organisations a partner page names. Pure module, tested.

import { PROVINCES } from "@/lib/data";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LEGAL = /^(yayasan|perkumpulan|lembaga|perhimpunan|komunitas)\s+/i;
const REGION = new RegExp(`\\s+(${[...Object.values(PROVINCES), "NTB", "NTT", "DIY", "Aceh"].map(esc).join("|")})$`, "i");
const clean = (s: string) => s.replace(/\s*\([^)]*\)/g, "").replace(LEGAL, "").replace(/\s+/g, " ").trim();

// Full names always count. A name without its region ("KONSEPSI") counts only when no other member
// shares it: "PKBI" alone could be any of seven members, so it is not guessed.
export function membersInText(members: string[], body: string) {
  const short = members.map((m) => clean(m).replace(REGION, ""));
  return members.filter((m, i) => {
    const names = [clean(m)];
    if (short[i].length >= 4 && short.filter((s) => s.toLowerCase() === short[i].toLowerCase()).length === 1) names.push(short[i]);
    // Case matters: "Aksara" the organisation, not "aksara" the word.
    return names.some((n) => new RegExp(`(^|[^\\p{L}\\p{N}])${esc(n)}(?![\\p{L}\\p{N}])`, "u").test(body));
  });
}
