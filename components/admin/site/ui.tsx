"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from "lucide-react";
import { cleanColor, cleanIframe, cleanImage, cleanLink } from "@/lib/sanitize";
import type { FieldDef } from "@/lib/site-config";

export const inputCls = "h-10 w-full rounded-lg border border-white/10 bg-[#0b1324] px-3 text-sm text-white outline-none focus:border-emerald-500 disabled:opacity-50";
export const btnCls = "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-white/10 px-3 text-xs font-bold text-slate-200 hover:bg-white/5 disabled:opacity-40";
export const primaryBtn = "inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 text-sm font-black text-black hover:bg-emerald-400 disabled:opacity-40";
export const dangerBtn = "inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-red-500/30 px-3 text-xs font-bold text-red-300 hover:bg-red-500/10 disabled:opacity-40";

export function Label({ label, help, children, error }: { label: string; help?: string; children: React.ReactNode; error?: string }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-xs font-semibold text-slate-400">
      <span>{label}</span>
      {children}
      {error ? <span className="text-[11px] font-normal text-red-300">{error}</span> : help ? <span className="text-[11px] font-normal text-slate-500">{help}</span> : null}
    </label>
  );
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" disabled={disabled} onClick={() => onChange(!checked)} className="flex items-center gap-2 text-left text-sm text-slate-200 disabled:opacity-50" aria-pressed={checked}>
      <span className={`relative h-6 w-11 shrink-0 rounded-full transition ${checked ? "bg-emerald-500" : "bg-slate-600"}`}>
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
      </span>
      {label}
    </button>
  );
}

export function ColorInput({ value, onChange, disabled, allowEmpty }: { value: string; onChange: (v: string) => void; disabled?: boolean; allowEmpty?: boolean }) {
  const ok = !value || cleanColor(value);
  return (
    <div className="flex items-center gap-2">
      <input type="color" disabled={disabled} value={cleanColor(value, "#000000").slice(0, 7)} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-white/10 bg-transparent p-1" />
      <input disabled={disabled} value={value} onChange={(e) => onChange(e.target.value.trim())} placeholder={allowEmpty ? "(trống = mặc định)" : "#10b981"} className={`${inputCls} ${ok ? "" : "border-red-500"}`} />
      {allowEmpty && value && <button type="button" disabled={disabled} onClick={() => onChange("")} className={btnCls}>Xóa</button>}
    </div>
  );
}

const validate = (f: FieldDef, v: unknown): string | undefined => {
  if (typeof v !== "string" || !v.trim()) return undefined;
  if (f.kind === "link" && !cleanLink(v)) return "Liên kết không hợp lệ (dùng /duong-dan, https://…, mailto:, tel:)";
  if (f.kind === "image" && !cleanImage(v)) return "Ảnh phải là https://… hoặc /tep-trong-public";
  if (f.kind === "iframe" && !cleanIframe(v)) return "Chỉ chấp nhận địa chỉ https://";
  return undefined;
};

/** Ô nhập tự sinh theo định nghĩa trường (dùng cho mọi loại khối). */
export function FieldInput({ f, value, onChange, disabled }: { f: FieldDef; value: unknown; onChange: (v: unknown) => void; disabled?: boolean }) {
  const str = typeof value === "string" ? value : "";
  const err = validate(f, value);
  switch (f.kind) {
    case "bool":
      return <div className="pt-1"><Toggle checked={value === true} onChange={onChange} label={f.label} disabled={disabled} /></div>;
    case "select":
      return <Label label={f.label} help={f.help}><select disabled={disabled} value={str} onChange={(e) => onChange(e.target.value)} className={inputCls}>{(f.options ?? []).map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}</select></Label>;
    case "number":
      return <Label label={f.label} help={f.help}><input type="number" disabled={disabled} min={f.min} max={f.max} value={typeof value === "number" ? value : 0} onChange={(e) => onChange(Number(e.target.value))} className={inputCls} /></Label>;
    case "color":
      return <Label label={f.label} help={f.help}><ColorInput value={str} onChange={onChange} disabled={disabled} allowEmpty /></Label>;
    case "textarea":
      return <Label label={f.label} help={f.help}><textarea disabled={disabled} rows={5} maxLength={f.max} value={str} onChange={(e) => onChange(e.target.value)} className={`${inputCls} h-auto py-2`} /></Label>;
    case "html":
      return <Label label={f.label} help={f.help}><textarea disabled={disabled} rows={10} maxLength={f.max} value={str} onChange={(e) => onChange(e.target.value)} className={`${inputCls} h-auto py-2 font-mono text-xs`} spellCheck={false} /></Label>;
    case "list":
      return <ListInput f={f} value={Array.isArray(value) ? (value as Record<string, unknown>[]) : []} onChange={onChange} disabled={disabled} />;
    case "image":
      return (
        <Label label={f.label} help={f.help} error={err}>
          <div className="flex gap-2">
            <input disabled={disabled} value={str} onChange={(e) => onChange(e.target.value)} placeholder="https://…/anh.jpg" className={`${inputCls} ${err ? "border-red-500" : ""}`} />
            {str && cleanImage(str) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cleanImage(str)} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-white/10 object-cover" />
            )}
          </div>
        </Label>
      );
    default:
      return <Label label={f.label} help={f.help} error={err}><input disabled={disabled} maxLength={f.max} value={str} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder ?? (f.kind === "link" ? "/duong-dan hoặc https://…" : f.kind === "iframe" ? "https://www.youtube.com/embed/…" : "")} className={`${inputCls} ${err ? "border-red-500" : ""}`} /></Label>;
  }
}

function ListInput({ f, value, onChange, disabled }: { f: FieldDef; value: Record<string, unknown>[]; onChange: (v: unknown) => void; disabled?: boolean }) {
  const [open, setOpen] = useState<number | null>(null);
  const set = (i: number, k: string, v: unknown) => onChange(value.map((it, j) => (j === i ? { ...it, [k]: v } : it)));
  const move = (i: number, d: number) => { const j = i + d; if (j < 0 || j >= value.length) return; const a = [...value]; a.splice(j, 0, a.splice(i, 1)[0]); onChange(a); };
  const blank = () => Object.fromEntries((f.fields ?? []).map((sf) => [sf.key, sf.kind === "bool" ? false : sf.kind === "number" ? sf.min ?? 0 : ""]));
  return (
    <div className="flex flex-col gap-2 text-xs font-semibold text-slate-400">
      <span>{f.label} ({value.length}/{f.maxItems ?? 20})</span>
      {value.map((it, i) => (
        <div key={i} className="rounded-lg border border-white/10 bg-[#0b1324]/60">
          <div className="flex items-center gap-1 px-2 py-1.5">
            <button type="button" onClick={() => setOpen(open === i ? null : i)} className="min-w-0 flex-1 truncate text-left text-sm text-slate-200">{i + 1}. {String(it.title || it.label || it.caption || it.alt || it.src || "(mục)")}</button>
            <button type="button" disabled={disabled} onClick={() => move(i, -1)} className={btnCls} aria-label="Lên"><ArrowUp size={14} /></button>
            <button type="button" disabled={disabled} onClick={() => move(i, 1)} className={btnCls} aria-label="Xuống"><ArrowDown size={14} /></button>
            <button type="button" disabled={disabled} onClick={() => onChange([...value.slice(0, i + 1), { ...it }, ...value.slice(i + 1)])} className={btnCls} aria-label="Nhân bản"><Copy size={14} /></button>
            <button type="button" disabled={disabled} onClick={() => onChange(value.filter((_, j) => j !== i))} className={dangerBtn} aria-label="Xóa"><Trash2 size={14} /></button>
          </div>
          {open === i && (
            <div className="grid gap-3 border-t border-white/10 p-3 sm:grid-cols-2">
              {(f.fields ?? []).map((sf) => <FieldInput key={sf.key} f={sf} value={it[sf.key]} onChange={(v) => set(i, sf.key, v)} disabled={disabled} />)}
            </div>
          )}
        </div>
      ))}
      <button type="button" disabled={disabled || value.length >= (f.maxItems ?? 20)} onClick={() => { onChange([...value, blank()]); setOpen(value.length); }} className={`${btnCls} self-start`}><Plus size={14} />Thêm mục</button>
    </div>
  );
}
