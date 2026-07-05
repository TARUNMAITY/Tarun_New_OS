"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, TrendingUp, TrendingDown, Trash2, Lightbulb, X } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function monthKey(d) { return d.slice(0, 7); }
function fmtINR(n) { return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }

function downloadCSV(filename, rows) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function ExpensesClient({ initialExpenses, userId }) {
  const supabase = createClient();
  const [expenses, setExpenses] = useState(initialExpenses);
  const [range, setRange] = useState("Monthly");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ title: "", amount: "", category: "Household", entry_date: today(), entry_type: "expense" });

  async function addEntry() {
    if (!form.title.trim() || !form.amount) return;
    setSaving(true);
    const { data, error } = await supabase
      .from("expenses")
      .insert({ user_id: userId, title: form.title.trim(), amount: Number(form.amount), category: form.category, entry_type: form.entry_type, entry_date: form.entry_date })
      .select()
      .single();
    setSaving(false);
    if (!error && data) {
      setExpenses((prev) => [data, ...prev]);
      setForm({ title: "", amount: "", category: "Household", entry_date: today(), entry_type: "expense" });
      setAdding(false);
    }
  }

  async function removeEntry(id) {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    await supabase.from("expenses").delete().eq("id", id);
  }

  const filtered = useMemo(() => {
    const now = new Date();
    return expenses.filter((e) => {
      const d = new Date(e.entry_date);
      if (range === "Daily") return e.entry_date === today();
      if (range === "Weekly") { const diff = (now - d) / 86400000; return diff >= 0 && diff < 7; }
      if (range === "Monthly") return monthKey(e.entry_date) === monthKey(today());
      return d.getFullYear() === now.getFullYear();
    });
  }, [expenses, range]);

  const income = filtered.filter((e) => e.entry_type === "income").reduce((a, e) => a + Number(e.amount), 0);
  const spend = filtered.filter((e) => e.entry_type === "expense").reduce((a, e) => a + Number(e.amount), 0);
  const net = income - spend;

  const byCategory = useMemo(() => {
    const map = {};
    filtered.filter((e) => e.entry_type === "expense").forEach((e) => { map[e.category] = (map[e.category] || 0) + Number(e.amount); });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filtered]);
  const topCategory = byCategory[0];

  function exportReport() {
    const rows = [["Title", "Type", "Category", "Amount", "Date"]];
    filtered.forEach((e) => rows.push([e.title, e.entry_type, e.category, e.amount, e.entry_date]));
    rows.push([], ["Total income", "", "", income, ""], ["Total expense", "", "", spend, ""], ["Net", "", "", net, ""]);
    downloadCSV(`expenses_${range.toLowerCase()}_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim"><ArrowLeft size={14} /> Back to menu</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export report</button>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Cash flow</div>
      <h1 className="text-[26px] font-semibold mb-6 font-display">Expenses</h1>

      {topCategory && spend > 0 && topCategory[1] / spend > 0.4 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
          <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
          <span className="text-[12.5px] leading-relaxed text-amber/90">
            {topCategory[0]} accounts for {Math.round((topCategory[1] / spend) * 100)}% of {range.toLowerCase()} spend ({fmtINR(topCategory[1])}). Worth checking if that's a one-off or a pattern worth budgeting against.
          </span>
        </div>
      )}

      <div className="flex items-center gap-2 mb-4">
        {["Daily", "Weekly", "Monthly", "Yearly"].map((r) => (
          <button key={r} onClick={() => setRange(r)} className={`px-3 py-1.5 rounded-lg text-[12px] font-medium ${range === r ? "bg-amber text-bg" : "bg-line text-inkDim"}`}>{r}</button>
        ))}
        <div className="flex-1" />
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1"><Plus size={14} /> Add entry</button>
      </div>

      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="rounded-xl p-4 bg-panel border border-panelBorder"><div className="text-[11px] uppercase mb-1 text-inkFaint">Income</div><div className="text-[19px] font-semibold font-display text-sage">{fmtINR(income)}</div></div>
        <div className="rounded-xl p-4 bg-panel border border-panelBorder"><div className="text-[11px] uppercase mb-1 text-inkFaint">Spend</div><div className="text-[19px] font-semibold font-display text-rust">{fmtINR(spend)}</div></div>
        <div className="rounded-xl p-4 bg-panel border border-panelBorder"><div className="text-[11px] uppercase mb-1 text-inkFaint">Net</div><div className={`text-[19px] font-semibold font-display ${net >= 0 ? "text-sage" : "text-rust"}`}>{fmtINR(net)}</div></div>
      </div>

      {byCategory.length > 0 && (
        <div className="rounded-xl p-4 mb-5 bg-panel border border-panelBorder">
          <div className="text-[12px] font-medium mb-3 text-inkDim">By category</div>
          <div className="flex flex-col gap-2.5">
            {byCategory.map(([cat, amt]) => (
              <div key={cat}>
                <div className="flex justify-between text-[12px] mb-1"><span>{cat}</span><span className="text-inkDim">{fmtINR(amt)}</span></div>
                <div className="h-1.5 rounded-full w-full bg-line"><div className="h-1.5 rounded-full bg-amber" style={{ width: `${(amt / byCategory[0][1]) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        {filtered.map((e) => (
          <div key={e.id} className="p-3.5 flex items-center gap-3 rounded-xl bg-panel border border-panelBorder group">
            {e.entry_type === "income" ? <TrendingUp size={15} className="text-sage" /> : <TrendingDown size={15} className="text-rust" />}
            <div className="flex-1 min-w-0">
              <div className="text-[13px]">{e.title}</div>
              <div className="text-[11px] text-inkFaint">{e.category} · {e.entry_date}</div>
            </div>
            <span className={`text-[13px] font-medium ${e.entry_type === "income" ? "text-sage" : "text-rust"}`}>{e.entry_type === "income" ? "+" : "−"}{fmtINR(e.amount)}</span>
            <button onClick={() => removeEntry(e.id)} className="opacity-0 group-hover:opacity-100"><Trash2 size={13} className="text-inkFaint" /></button>
          </div>
        ))}
        {filtered.length === 0 && <div className="text-[13px] text-inkFaint">No entries in this period.</div>}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setAdding(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display">New entry</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="flex gap-2 mb-3.5">
              {["expense", "income"].map((ty) => (
                <button key={ty} onClick={() => setForm({ ...form, entry_type: ty })} className={`flex-1 py-2 rounded-lg text-[12.5px] font-medium capitalize ${form.entry_type === ty ? "bg-amber text-bg" : "bg-line text-inkDim"}`}>{ty}</button>
              ))}
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Title</label>
              <input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" placeholder={form.entry_type === "income" ? "e.g. Salary" : "e.g. Groceries"} />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3.5">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Amount (₹)</label>
                <input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Date</label>
                <input type="date" value={form.entry_date} onChange={(e) => setForm({ ...form, entry_date: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
              </div>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder">
                {["Household", "Travel", "Food", "Education", "Health", "Utilities", "Income", "Other"].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <button onClick={addEntry} disabled={saving} className="w-full py-2.5 rounded-lg text-[13.5px] font-medium bg-amber text-bg disabled:opacity-60">{saving ? "Saving…" : "Add entry"}</button>
          </div>
        </div>
      )}
    </main>
  );
}
