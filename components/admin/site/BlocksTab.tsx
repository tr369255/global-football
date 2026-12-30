"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, Monitor, Plus, Save, Smartphone, Trash2, Undo2, X } from "lucide-react";
import { Panel } from "@/components/AdminShell";
import BlockRenderer from "@/components/site/BlockRenderer";
import { ANIMATIONS, BLOCK_TYPES, blockTypeDef, EMPTY_STYLE, newId, normalizeBlocks, WIDGETS, type Block, type BlockStyle } from "@/lib/site-config";
import type { Api, CmsState } from "./SiteCms";
import { btnCls, ColorInput, dangerBtn, FieldInput, inputCls, Label, primaryBtn, Toggle } from "./ui";

export default function BlocksTab({ st, api, path, setPath }: { st: CmsState; api: Api; path: string; setPath: (p: string) => void }) {
  const original = useMemo(() => st.config.blocks[path] ?? [], [st.config.blocks, path]);
  const [blocks, setBlocks] = useState<Block[]>(original);
  const [sel, setSel] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [drag, setDrag] = useState<number | null>(null);
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const can = st.perms.blocks;
  const dirty = JSON.stringify(blocks) !== JSON.stringify(original);
  const zonePage = path !== "/" && !path.startsWith("/p/");

  const pageOptions = [
    { v: "/", label: "🏠 Trang chủ" },
    ...st.config.customPages.map((c) => ({ v: `/p/${c.slug}`, label: `📄 ${c.title} (/p/${c.slug})` })),
    ...st.registry.filter((p) => p.blocks && p.path !== "/").map((p) => ({ v: p.path, label: `${p.icon} ${p.label} (${p.path}) – vùng đầu/cuối trang` })),
  ];

  const selIdx = blocks.findIndex((b) => b.id === sel);
  const cur = selIdx >= 0 ? blocks[selIdx] : null;
  const update = (id: string, patch: Partial<Block>) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  const setData = (id: string, k: string, v: unknown) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, data: { ...b.data, [k]: v } } : b)));
  const setStyle = (id: string, patch: Partial<BlockStyle>) => setBlocks((bs) => bs.map((b) => (b.id === id ? { ...b, style: { ...b.style, ...patch } } : b)));
  const move = (i: number, j: number) => { if (j < 0 || j >= blocks.length || i === j) return; const a = [...blocks]; a.splice(j, 0, a.splice(i, 1)[0]); setBlocks(a); };

  const add = (type: string) => {
    const def = blockTypeDef(type)!;
    const b: Block = {
      id: newId("b"), type, name: def.label, hidden: false, zone: zonePage ? "top" : "main",
      style: path === "/" ? { ...EMPTY_STYLE, container: true, padX: 12, padTop: 16 } : { ...EMPTY_STYLE },
      data: JSON.parse(JSON.stringify(def.defaults)),
    };
    const at = selIdx >= 0 ? selIdx + 1 : blocks.length;
    setBlocks([...blocks.slice(0, at), b, ...blocks.slice(at)]);
    setSel(b.id);
    setAdding(false);
  };
  const duplicate = (i: number) => { const c = JSON.parse(JSON.stringify(blocks[i])) as Block; c.id = newId("b"); c.name = `${c.name} (bản sao)`; setBlocks([...blocks.slice(0, i + 1), c, ...blocks.slice(i + 1)]); setSel(c.id); };
  const remove = (i: number) => { if (!confirm(`Xóa khối “${blocks[i].name}”?`)) return; if (blocks[i].id === sel) setSel(null); setBlocks(blocks.filter((_, j) => j !== i)); };
  const save = async () => { await api.save("blocks", normalizeBlocks(blocks), path); };
  const changePage = (p: string) => { if (dirty && !confirm("Bạn có thay đổi chưa lưu. Bỏ thay đổi và chuyển trang?")) return; setPath(p); };

  const preview = useMemo(() => normalizeBlocks(blocks), [blocks]);

  return (
    <div className="space-y-5">
      <div className="sticky top-[76px] z-20 flex flex-wrap items-center gap-3 rounded-xl border border-white/10 bg-[#0b1324]/95 px-4 py-3 backdrop-blur">
        <Label label="Trang đang sửa">
          <select value={path} onChange={(e) => changePage(e.target.value)} className={`${inputCls} w-[360px]`}>
            {pageOptions.map((o) => <option key={o.v} value={o.v}>{o.label}</option>)}
          </select>
        </Label>
        <span className={`self-end pb-2 text-sm ${dirty ? "font-bold text-amber-300" : "text-slate-400"}`}>{dirty ? "● Có thay đổi chưa lưu" : "Đã lưu"}</span>
        <div className="ml-auto flex gap-2 self-end">
          <a href={path} target="_blank" rel="noopener noreferrer" className={`${btnCls} h-10`}>Mở trang ↗</a>
          <button type="button" disabled={!dirty} onClick={() => { setBlocks(original); setSel(null); }} className={`${btnCls} h-10`}><Undo2 size={14} />Bỏ thay đổi</button>
          <button type="button" disabled={!can || !dirty || api.busy} onClick={save} className={primaryBtn}><Save size={16} />Lưu khối</button>
        </div>
      </div>
      {zonePage && <p className="rounded-lg border border-sky-500/20 bg-sky-500/10 px-4 py-2 text-sm text-sky-200">Trang có sẵn: khối được chèn vào <b>đầu trang</b> hoặc <b>cuối trang</b> (chọn ở từng khối), áp dụng cho cả trang con. Nội dung gốc của trang giữ nguyên.</p>}

      <div className="grid gap-5 xl:grid-cols-[420px_minmax(0,1fr)]">
        <div className="space-y-5">
          <Panel title={`Danh sách khối (${blocks.length})`} subtitle="Kéo ⠿ để sắp xếp, bấm vào khối để sửa" right={<button type="button" disabled={!can} onClick={() => setAdding(true)} className={primaryBtn}><Plus size={16} />Thêm khối</button>}>
            <div className="space-y-1.5">
              {blocks.map((b, i) => {
                const def = blockTypeDef(b.type);
                const widget = b.type === "widget" ? WIDGETS.find((w) => w.v === b.data.widget)?.label : "";
                return (
                  <div key={b.id} draggable={can} onDragStart={() => setDrag(i)} onDragOver={(e) => e.preventDefault()} onDrop={() => { if (drag !== null) move(drag, i); setDrag(null); }}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 ${sel === b.id ? "border-emerald-500 bg-emerald-500/10" : "border-white/10 bg-[#0b1324]/60"} ${b.hidden ? "opacity-50" : ""}`}>
                    {can && <GripVertical size={14} className="shrink-0 cursor-grab text-slate-500" />}
                    <button type="button" onClick={() => setSel(sel === b.id ? null : b.id)} className="min-w-0 flex-1 text-left">
                      <span className="block truncate text-sm font-bold">{def?.icon} {b.name}</span>
                      <span className="block truncate text-[11px] text-slate-500">{def?.label}{widget ? ` • ${widget}` : ""}{zonePage ? ` • ${b.zone === "bottom" ? "Cuối trang" : "Đầu trang"}` : ""}{b.hidden ? " • Đang ẩn" : ""}</span>
                    </button>
                    <button type="button" disabled={!can || i === 0} onClick={() => move(i, i - 1)} className={`${btnCls} h-7 px-1.5`} title="Lên"><ArrowUp size={13} /></button>
                    <button type="button" disabled={!can || i === blocks.length - 1} onClick={() => move(i, i + 1)} className={`${btnCls} h-7 px-1.5`} title="Xuống"><ArrowDown size={13} /></button>
                    <button type="button" disabled={!can} onClick={() => update(b.id, { hidden: !b.hidden })} className={`${btnCls} h-7 px-1.5`} title={b.hidden ? "Hiện" : "Ẩn"}>{b.hidden ? <Eye size={13} /> : <EyeOff size={13} />}</button>
                    <button type="button" disabled={!can} onClick={() => duplicate(i)} className={`${btnCls} h-7 px-1.5`} title="Nhân bản"><Copy size={13} /></button>
                    <button type="button" disabled={!can} onClick={() => remove(i)} className={`${dangerBtn} h-7 px-1.5`} title="Xóa"><Trash2 size={13} /></button>
                  </div>
                );
              })}
              {!blocks.length && <p className="rounded-lg border border-dashed border-white/10 p-6 text-center text-sm text-slate-400">Chưa có khối nào. Bấm “Thêm khối”.</p>}
            </div>
          </Panel>

          {cur && (
            <Panel title={`Sửa: ${cur.name}`} subtitle={blockTypeDef(cur.type)?.description} right={<button type="button" onClick={() => setSel(null)} className={btnCls}><X size={14} /></button>}>
              <div className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Label label="Tên gợi nhớ (chỉ hiện trong Admin)"><input disabled={!can} value={cur.name} maxLength={80} onChange={(e) => update(cur.id, { name: e.target.value })} className={inputCls} /></Label>
                  {zonePage && (
                    <Label label="Vị trí"><select disabled={!can} value={cur.zone === "bottom" ? "bottom" : "top"} onChange={(e) => update(cur.id, { zone: e.target.value as Block["zone"] })} className={inputCls}><option value="top">Đầu trang</option><option value="bottom">Cuối trang</option></select></Label>
                  )}
                  <div className="self-end pb-2"><Toggle disabled={!can} checked={cur.hidden} onChange={(v) => update(cur.id, { hidden: v })} label="Ẩn khối này" /></div>
                </div>
                {cur.type === "widget" && <p className="text-xs text-slate-500">{WIDGETS.find((w) => w.v === cur.data.widget)?.help}</p>}
                <div className="grid gap-3 sm:grid-cols-2">
                  {blockTypeDef(cur.type)?.fields.map((f) => (
                    <div key={f.key} className={f.kind === "list" || f.kind === "html" || f.kind === "textarea" ? "sm:col-span-2" : ""}>
                      <FieldInput f={f} value={cur.data[f.key]} onChange={(v) => setData(cur.id, f.key, v)} disabled={!can} />
                    </div>
                  ))}
                  {!blockTypeDef(cur.type)?.fields.length && <p className="text-sm text-slate-400 sm:col-span-2">Khối này lấy nội dung từ Cài đặt chung.</p>}
                </div>
                <details className="rounded-lg border border-white/10 p-3" open>
                  <summary className="cursor-pointer text-sm font-bold">🎨 Kiểu dáng & hiệu ứng</summary>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Label label="Màu nền"><ColorInput disabled={!can} allowEmpty value={cur.style.bg} onChange={(v) => setStyle(cur.id, { bg: v })} /></Label>
                    <Label label="Màu chữ"><ColorInput disabled={!can} allowEmpty value={cur.style.text} onChange={(v) => setStyle(cur.id, { text: v })} /></Label>
                    <div className="sm:col-span-2"><FieldInput f={{ key: "bgImage", label: "Ảnh nền (URL)", kind: "image" }} value={cur.style.bgImage} onChange={(v) => setStyle(cur.id, { bgImage: String(v) })} disabled={!can} /></div>
                    {([["padTop", "Đệm trên (px)", 200], ["padBottom", "Đệm dưới (px)", 200], ["padX", "Đệm hai bên (px)", 120], ["marginTop", "Cách khối trên (px)", 200], ["radius", "Bo góc (px)", 48]] as [keyof BlockStyle, string, number][]).map(([k, label, max]) => (
                      <Label key={k} label={label}><input type="number" disabled={!can} min={0} max={max} value={Number(cur.style[k]) || 0} onChange={(e) => setStyle(cur.id, { [k]: Math.max(0, Math.min(max, Number(e.target.value) || 0)) } as Partial<BlockStyle>)} className={inputCls} /></Label>
                    ))}
                    <Label label="Căn chữ"><select disabled={!can} value={cur.style.align} onChange={(e) => setStyle(cur.id, { align: e.target.value as BlockStyle["align"] })} className={inputCls}><option value="">Mặc định</option><option value="left">Trái</option><option value="center">Giữa</option><option value="right">Phải</option></select></Label>
                    <Label label="Hiệu ứng xuất hiện"><select disabled={!can} value={cur.style.animation} onChange={(e) => setStyle(cur.id, { animation: e.target.value as BlockStyle["animation"] })} className={inputCls}>{ANIMATIONS.map((a) => <option key={a.v} value={a.v}>{a.label}</option>)}</select></Label>
                    <Label label="Hiển thị trên"><select disabled={!can} value={cur.style.hideOn} onChange={(e) => setStyle(cur.id, { hideOn: e.target.value as BlockStyle["hideOn"] })} className={inputCls}><option value="none">Mọi thiết bị</option><option value="mobile">Chỉ máy tính (ẩn trên điện thoại)</option><option value="desktop">Chỉ điện thoại (ẩn trên máy tính)</option></select></Label>
                    <div className="self-end pb-2"><Toggle disabled={!can} checked={cur.style.container} onChange={(v) => setStyle(cur.id, { container: v })} label="Giới hạn bề rộng (căn giữa)" /></div>
                  </div>
                  {cur.type === "widget" && (cur.data.widget === "home_header" || cur.data.widget === "site_header") && <p className="mt-2 text-xs text-amber-300">Lưu ý: thêm màu nền/đệm cho thanh đầu trang sẽ làm nó không còn dính trên cùng khi cuộn.</p>}
                  <button type="button" disabled={!can} onClick={() => setStyle(cur.id, { ...EMPTY_STYLE })} className={`${btnCls} mt-3`}>Xóa toàn bộ kiểu dáng</button>
                </details>
              </div>
            </Panel>
          )}
        </div>

        <Panel title="Xem trước trực tiếp" subtitle="Khối đang ẩn hiện mờ. Đây là bản nháp – bấm “Lưu khối” để áp dụng." right={
          <div className="flex gap-1">
            <button type="button" onClick={() => setDevice("desktop")} className={`${btnCls} ${device === "desktop" ? "border-emerald-500 text-emerald-300" : ""}`}><Monitor size={14} />Máy tính</button>
            <button type="button" onClick={() => setDevice("mobile")} className={`${btnCls} ${device === "mobile" ? "border-emerald-500 text-emerald-300" : ""}`}><Smartphone size={14} />Điện thoại</button>
          </div>
        }>
          <div className="max-h-[78vh] overflow-auto rounded-xl border border-white/10 bg-[#0B0F19]">
            <div className="mx-auto text-white transition-all" style={{ maxWidth: device === "mobile" ? 400 : undefined }}>
              {zonePage && <PreviewZone label="Khối đầu trang" blocks={preview.filter((b) => b.zone !== "bottom")} />}
              {zonePage && <div className="m-3 rounded-lg border border-dashed border-white/15 p-6 text-center text-xs text-slate-500">— Nội dung gốc của trang {path} —</div>}
              {zonePage ? <PreviewZone label="Khối cuối trang" blocks={preview.filter((b) => b.zone === "bottom")} /> : <BlockRenderer blocks={preview} preview />}
            </div>
          </div>
        </Panel>
      </div>

      {adding && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/70 p-6" onClick={() => setAdding(false)}>
          <div className="max-h-[85vh] w-full max-w-3xl overflow-auto rounded-2xl border border-white/10 bg-[#0f1a2e] p-5" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-black">Chọn loại khối</h3><button type="button" onClick={() => setAdding(false)} className={btnCls}><X size={14} /></button></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {BLOCK_TYPES.map((t) => (
                <button key={t.type} type="button" onClick={() => add(t.type)} className="rounded-xl border border-white/10 bg-[#0b1324] p-4 text-left hover:border-emerald-500">
                  <span className="text-2xl">{t.icon}</span>
                  <span className="mt-1 block font-bold">{t.label}</span>
                  <span className="block text-xs text-slate-400">{t.description}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PreviewZone({ label, blocks }: { label: string; blocks: Block[] }) {
  return (
    <div className="p-3">
      <p className="mb-2 text-[10px] font-bold uppercase text-slate-500">{label} ({blocks.length})</p>
      {blocks.length ? <div className="space-y-4"><BlockRenderer blocks={blocks} preview /></div> : <p className="text-xs text-slate-600">Trống</p>}
    </div>
  );
}
