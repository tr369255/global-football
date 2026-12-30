import { DEFAULT_SETTINGS, FONT_PRESETS, type SiteSettings } from "@/lib/site-config";

/** Áp dụng màu, phông chữ, cỡ chữ, hiệu ứng nút từ cấu hình Admin (chỉ sinh CSS cho giá trị đã thay đổi). */
export function siteCss(s: SiteSettings): string {
  const D = DEFAULT_SETTINGS;
  const c = s.colors;
  const NA = ":not(.gf-admin *)";
  const out: string[] = [];
  out.push(`:root{--gf-primary:${c.primary};--gf-accent:${c.accent};--gf-dark-bg:${c.darkBg};--gf-dark-surface:${c.darkSurface};--gf-light-bg:${c.lightBg};--gf-light-surface:${c.lightSurface}}`);
  if (s.typography.scale !== 100) out.push(`html{font-size:${s.typography.scale}%}`);
  const font = FONT_PRESETS.find((f) => f.v === s.typography.font);
  if (font && font.v !== D.typography.font) out.push(`body{font-family:${font.stack}}`);
  if (c.primary !== D.colors.primary) {
    out.push(`:is(.bg-\\[\\#10B981\\],.bg-\\[\\#00C853\\])${NA}{background-color:${c.primary}!important}`);
    out.push(`:is(.text-\\[\\#10B981\\],.text-\\[\\#00C853\\])${NA}{color:${c.primary}!important}`);
    out.push(`:is(.border-\\[\\#10B981\\],.border-\\[\\#00C853\\])${NA}{border-color:${c.primary}!important}`);
    out.push(`.focus-within\\:border-\\[\\#10B981\\]:focus-within${NA}{border-color:${c.primary}!important}`);
  }
  if (c.accent !== D.colors.accent) {
    out.push(`.bg-\\[\\#EF4444\\]${NA}{background-color:${c.accent}!important}`);
    out.push(`.text-\\[\\#EF4444\\]${NA}{color:${c.accent}!important}`);
  }
  if (c.darkBg !== D.colors.darkBg) out.push(`html[data-theme="dark"] body,html[data-theme="dark"] :is(.bg-\\[\\#0B0F19\\],.bg-\\[\\#0B111E\\])${NA}{background-color:${c.darkBg}!important}`);
  if (c.darkSurface !== D.colors.darkSurface) out.push(`html[data-theme="dark"] :is(.bg-\\[\\#131A2A\\],.bg-\\[\\#131C2E\\])${NA}{background-color:${c.darkSurface}!important}`);
  if (c.darkText !== D.colors.darkText) out.push(`html[data-theme="dark"] body{color:${c.darkText}}`);
  if (c.lightBg !== D.colors.lightBg) out.push(`html[data-theme="light"] body,html[data-theme="light"] :is(.bg-\\[\\#0B0F19\\],.bg-\\[\\#0B111E\\])${NA}{background-color:${c.lightBg}!important}`);
  if (c.lightSurface !== D.colors.lightSurface) out.push(`html[data-theme="light"] :is(.bg-\\[\\#131A2A\\],.bg-\\[\\#131C2E\\])${NA}{background-color:${c.lightSurface}!important}`);
  if (c.lightText !== D.colors.lightText) out.push(`html[data-theme="light"] body{color:${c.lightText}}`);
  if (s.effects.buttonGlow) out.push(`:is(a,button):is(.bg-\\[\\#10B981\\],.bg-\\[\\#00C853\\])${NA}{animation:gf-glow 2.4s ease-in-out infinite}`);
  return out.join("\n");
}

export default function SiteStyle({ settings }: { settings: SiteSettings }) {
  const font = FONT_PRESETS.find((f) => f.v === settings.typography.font);
  return (
    <>
      {font?.google && <link rel="stylesheet" href={`https://fonts.googleapis.com/css2?family=${font.google}&display=swap`} />}
      <style id="gf-site-style" dangerouslySetInnerHTML={{ __html: siteCss(settings) }} />
    </>
  );
}
