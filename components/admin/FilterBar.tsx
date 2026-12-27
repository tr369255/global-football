export default function FilterBar({ action, q, placeholder, select }: {
  action: string; q?: string; placeholder: string;
  select?: { name: string; value?: string; options: { value: string; label: string }[] };
}) {
  return (
    <form action={action} className="mb-4 flex flex-wrap gap-2">
      <input name="q" defaultValue={q ?? ""} placeholder={placeholder} className="min-w-[200px] flex-1 rounded-lg border border-white/10 bg-[#0f172a] px-3 py-2 text-sm outline-none focus:border-blue-500" />
      {select && (
        <select name={select.name} defaultValue={select.value ?? ""} className="rounded-lg border border-white/10 bg-[#0f172a] px-3 py-2 text-sm">
          {select.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
      <button className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-bold text-white">Lọc</button>
    </form>
  );
}
