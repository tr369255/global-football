// Tự phát hiện trang công khai trong app/ và ghi lib/site-routes.generated.ts.
// Chạy tự động trước `next build` (npm "prebuild"). Không bao giờ làm hỏng build.
import { readdirSync, statSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const appDir = join(root, "app");
const outFile = join(root, "lib", "site-routes.generated.ts");

function walk(dir, segs, found) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) {
      if (name.startsWith("_") || name.startsWith("@") || name === "api" || name === "admin") continue;
      walk(full, [...segs, name], found);
    } else if (/^page\.(tsx|ts|jsx|js|mdx)$/.test(name)) {
      const clean = [];
      for (const s of segs) {
        if (s.startsWith("(") && s.endsWith(")")) continue; // nhóm route
        if (s.startsWith("[")) break; // dừng ở đoạn động
        clean.push(s);
      }
      found.add("/" + clean.join("/"));
    }
  }
}

try {
  const found = new Set();
  walk(appDir, [], found);
  const list = [...found].sort();
  const body = `// TỰ ĐỘNG TẠO bởi scripts/discover-routes.mjs – đừng sửa tay.\nexport const DISCOVERED_ROUTES: string[] = ${JSON.stringify(list, null, 2)};\n`;
  const old = existsSync(outFile) ? readFileSync(outFile, "utf8") : "";
  if (old !== body) writeFileSync(outFile, body);
  console.log(`[discover-routes] ${list.length} trang`);
} catch (e) {
  console.warn("[discover-routes] bỏ qua:", e?.message || e);
}
