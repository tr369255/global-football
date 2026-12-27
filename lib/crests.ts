// Logo (crest) câu lạc bộ – ảnh từ crests.football-data.org.
const BY_SLUG: Record<string, number> = {
  "man-city": 65, arsenal: 57, liverpool: 64, chelsea: 61, "man-united": 66, tottenham: 73,
  "real-madrid": 86, barcelona: 81, "atletico-madrid": 78, "athletic-club": 77, "real-sociedad": 92, sevilla: 559,
  inter: 108, "ac-milan": 98, juventus: 109, napoli: 113, roma: 100, atalanta: 102,
  bayern: 5, dortmund: 4, leverkusen: 3, leipzig: 721, stuttgart: 10, frankfurt: 19,
  psg: 524, marseille: 516, monaco: 548, lyon: 523, lille: 521, nice: 522,
  newcastle: 67, lazio: 110, "aston-villa": 58,
};
const BY_SHORT: Record<string, string> = {
  MCI: "man-city", ARS: "arsenal", LIV: "liverpool", CHE: "chelsea", MUN: "man-united", TOT: "tottenham",
  RMA: "real-madrid", BAR: "barcelona", ATM: "atletico-madrid", ATH: "athletic-club", RSO: "real-sociedad", SEV: "sevilla",
  INT: "inter", ACM: "ac-milan", MIL: "ac-milan", JUV: "juventus", NAP: "napoli", ROM: "roma", ATA: "atalanta",
  BAY: "bayern", FCB: "bayern", BVB: "dortmund", B04: "leverkusen", RBL: "leipzig", VFB: "stuttgart", SGE: "frankfurt",
  PSG: "psg", OM: "marseille", ASM: "monaco", OL: "lyon", LOSC: "lille", OGCN: "nice", NEW: "newcastle", LAZ: "lazio", AVL: "aston-villa",
};
export function crestUrl(slugOrShort: string): string | null {
  const id = BY_SLUG[slugOrShort] ?? BY_SLUG[BY_SHORT[slugOrShort] ?? ""];
  return id ? `https://crests.football-data.org/${id}.png` : null;
}
