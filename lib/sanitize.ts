/**
 * Làm sạch dữ liệu do Admin nhập (dùng được cả ở server lẫn trình duyệt, không phụ thuộc thư viện ngoài).
 * - sanitizeHtml: chỉ giữ thẻ/thuộc tính an toàn, bỏ script/style/iframe/on*…, link nguy hiểm (javascript:, data:…).
 * - cleanLink / cleanImage / cleanIframe / cleanColor: kiểm tra URL & màu.
 */

const ENTITY: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", colon: ":", tab: "\t", newline: "\n" };

function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);?/gi, (m, e: string) => {
    if (e[0] === "#") {
      const n = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return Number.isFinite(n) && n > 0 && n < 0x110000 ? String.fromCodePoint(n) : "";
    }
    return ENTITY[e.toLowerCase()] ?? m;
  });
}

const escText = (s: string) => s.replace(/&(?!(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});)/gi, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Liên kết an toàn: đường dẫn nội bộ "/...", neo "#...", https://, http://, mailto:, tel:. */
export function cleanLink(v: unknown, max = 500): string {
  if (typeof v !== "string") return "";
  const raw = v.trim();
  if (!raw || raw.length > max) return "";
  const probe = decodeEntities(raw).replace(/[\u0000-\u0020\u007f-\u009f]/g, "").toLowerCase();
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\")) return /^[^\s<>"'`\\]+$/.test(raw) ? raw : "";
  if (raw.startsWith("#")) return /^#[A-Za-z0-9\-_]{0,80}$/.test(raw) ? raw : "";
  if (/^(https?:\/\/|mailto:|tel:)/.test(probe) && /^(https?:\/\/[^\s<>"'`]+|mailto:[^\s<>"'`]+|tel:[0-9+\-() ]+)$/i.test(raw)) return raw;
  return "";
}

/** Ảnh: https://… hoặc tệp trong /public ("/..."). */
export function cleanImage(v: unknown): string {
  const s = cleanLink(v, 1000);
  if (!s) return "";
  if (s.startsWith("/") || /^https:\/\//i.test(s)) return s;
  return "";
}

/** Khung nhúng (iframe): chỉ https://. */
export function cleanIframe(v: unknown): string {
  const s = cleanLink(v, 1000);
  return /^https:\/\//i.test(s) ? s : "";
}

/** Màu #rgb / #rrggbb / #rrggbbaa. */
export function cleanColor(v: unknown, fallback = ""): string {
  if (typeof v !== "string") return fallback;
  const s = v.trim();
  return /^#([0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(s) ? s.toLowerCase() : fallback;
}

/** Chuỗi thuần, cắt độ dài, bỏ ký tự điều khiển. */
export function cleanText(v: unknown, max = 200): string {
  if (typeof v !== "string") return "";
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").slice(0, max);
}

const ALLOWED = new Set([
  "p", "br", "b", "strong", "i", "em", "u", "s", "small", "mark", "span", "div", "h1", "h2", "h3", "h4", "h5", "h6",
  "ul", "ol", "li", "a", "img", "blockquote", "hr", "table", "thead", "tbody", "tfoot", "tr", "th", "td", "code", "pre",
  "sub", "sup", "figure", "figcaption", "section", "article", "center",
]);
const VOID = new Set(["br", "hr", "img"]);
const DROP_CONTENT = new Set(["script", "style", "iframe", "object", "embed", "noscript", "template", "svg", "math", "textarea", "select", "title", "head", "xmp", "plaintext", "noembed", "noframes", "frameset", "frame", "applet", "base", "link", "meta", "form", "button", "input"]);
const STYLE_PROPS = new Set(["color", "background-color", "text-align", "font-size", "font-weight", "font-style", "text-decoration", "line-height", "letter-spacing", "margin", "margin-top", "margin-bottom", "padding", "border-radius", "max-width", "width", "display", "gap"]);

function cleanStyle(s: string): string {
  const out: string[] = [];
  for (const decl of decodeEntities(s).split(";")) {
    const idx = decl.indexOf(":");
    if (idx < 0) continue;
    const prop = decl.slice(0, idx).trim().toLowerCase();
    const val = decl.slice(idx + 1).trim();
    if (!STYLE_PROPS.has(prop)) continue;
    if (!/^[#a-zA-Z0-9 .,%()\-+]{1,60}$/.test(val)) continue;
    if (/url|expression|javascript|import|var\s*\(/i.test(val)) continue;
    out.push(`${prop}: ${val}`);
  }
  return out.join("; ");
}

function cleanAttrs(tag: string, raw: string): string {
  const attrs: string[] = [];
  const re = /([^\s"'>\/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  let m: RegExpExecArray | null;
  let hasTargetBlank = false;
  while ((m = re.exec(raw))) {
    const name = m[1].toLowerCase();
    const val = decodeEntities(m[2] ?? m[3] ?? m[4] ?? "");
    if (name.startsWith("on")) continue;
    if (name === "class") { const c = val.replace(/[^A-Za-z0-9 _:\-\[\]#/.%]/g, "").slice(0, 300); if (c) attrs.push(`class="${escAttr(c)}"`); continue; }
    if (name === "title" || name === "alt") { attrs.push(`${name}="${escAttr(val.slice(0, 200))}"`); continue; }
    if (name === "style") { const st = cleanStyle(val); if (st) attrs.push(`style="${escAttr(st)}"`); continue; }
    if (tag === "a" && name === "href") { const h = cleanLink(val); if (h) attrs.push(`href="${escAttr(h)}"`); continue; }
    if (tag === "a" && name === "target") { if (val === "_blank") { hasTargetBlank = true; attrs.push('target="_blank"'); } continue; }
    if (tag === "img" && name === "src") { const s = cleanImage(val); if (s) attrs.push(`src="${escAttr(s)}"`); continue; }
    if (tag === "img" && (name === "width" || name === "height")) { if (/^\d{1,4}$/.test(val)) attrs.push(`${name}="${val}"`); continue; }
    if ((tag === "td" || tag === "th") && (name === "colspan" || name === "rowspan")) { if (/^\d{1,2}$/.test(val)) attrs.push(`${name}="${val}"`); continue; }
  }
  if (tag === "a" && hasTargetBlank) attrs.push('rel="noopener noreferrer nofollow"');
  if (tag === "img") attrs.push('loading="lazy"');
  return attrs.length ? " " + attrs.join(" ") : "";
}

/** Làm sạch HTML theo danh sách cho phép (allowlist). */
export function sanitizeHtml(input: unknown, max = 20000): string {
  if (typeof input !== "string") return "";
  const src = input.slice(0, max);
  const out: string[] = [];
  const stack: string[] = [];
  const tagRe = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:\s+[^\s"'>\/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'=<>`]+))?)*)\s*(\/?)\s*>/y;
  let i = 0;
  while (i < src.length) {
    const lt = src.indexOf("<", i);
    if (lt < 0) { out.push(escText(src.slice(i))); break; }
    if (lt > i) out.push(escText(src.slice(i, lt)));
    i = lt;
    if (src.startsWith("<!--", i)) { const end = src.indexOf("-->", i + 4); i = end < 0 ? src.length : end + 3; continue; }
    if (src[i + 1] === "!" || src[i + 1] === "?") { const end = src.indexOf(">", i); i = end < 0 ? src.length : end + 1; continue; }
    tagRe.lastIndex = i;
    const m = tagRe.exec(src);
    if (!m) { out.push("&lt;"); i++; continue; }
    i = tagRe.lastIndex;
    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();
    if (DROP_CONTENT.has(tag)) {
      if (!closing && !m[4] && !VOID.has(tag)) {
        const closeRe = new RegExp(`<\\s*/\\s*${tag}\\b[^>]*>`, "ig");
        closeRe.lastIndex = i;
        const c = closeRe.exec(src);
        i = c ? closeRe.lastIndex : src.length;
      }
      continue;
    }
    if (!ALLOWED.has(tag)) continue;
    if (closing) {
      const idx = stack.lastIndexOf(tag);
      if (idx >= 0) { while (stack.length > idx) out.push(`</${stack.pop()}>`); }
      continue;
    }
    out.push(`<${tag}${cleanAttrs(tag, m[3] || "")}>`);
    if (!VOID.has(tag)) stack.push(tag);
  }
  while (stack.length) out.push(`</${stack.pop()}>`);
  return out.join("");
}
