"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Trash2, X, Lightbulb } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function downloadCSV(filename, rows) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function GoalsClient({ initialGoals, userId }) {
  const supabase = createClient();
  const [goals, setGoals] = useState(initialGoals);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: "", horizon: "Monthly", progress: 0 });

  async function add() {
    if (!form.title.trim()) return;
    const { data } = await supabase.from("goals").insert({ user_id: userId, title: form.title.trim(), horizon: form.horizon, progress: Number(form.progress) }).select().single();
    if (data) setGoals((prev) => [data, ...prev]);
    setForm({ title: "", horizon: "Monthly", progress: 0 }); setAdding(false);
  }
  async function bump(g, delta) {
    const progress = Math.min(100, Math.max(0, g.progress + delta));
    setGoals((prev) => prev.map((x) => (x.id === g.id ? { ...x, progress } : x)));
    await supabase.from("goals").update({ progress }).eq("id", g.id);
  }
  async function remove(id) {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    await supabase.from("goals").delete().eq("id", id);
  }

  const stalled = goals.find((g) => g.progress < 20 && g.horizon !== "Daily");

  function exportReport() {
    const rows = [["Title", "Horizon", "Progress %"]];
    goals.forEach((g) => rows.push([g.title, g.horizon, g.progress]));
    downloadCSV(`goals_report_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim"><ArrowLeft size={14} /> Back to menu</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export report</button>
      </div>
      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Direction</div>
      <h1 className="text-[26px] font-semibold mb-6 font-display">Personal goals</h1>

      {stalled && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
          <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
          <span className="text-[12.5px] leading-relaxed text-amber/90">"{stalled.title}" is at {stalled.progress}%. Breaking a {stalled.horizon.toLowerCase()} goal into one concrete action for this week often restarts momentum.</span>
        </div>
      )}

      <div className="flex justify-end mb-3">
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1"><Plus size={14} /> Add goal</button>
      </div>

      <div className="flex flex-col gap-3">
        {goals.map((g) => (
          <div key={g.id} className="p-4 rounded-xl bg-panel border border-panelBorder group">
            <div className="flex items-center justify-between mb-1">
              <span className="text-[13.5px]">{g.title}</span>
              <button onClick={() => remove(g.id)} className="opacity-0 group-hover:opacity-100"><Trash2 size={13} className="text-inkFaint" /></button>
            </div>
            <div className="text-[11px] mb-2 text-inkFaint">{g.horizon} goal</div>
            <div className="flex items-center gap-3">
              <div className="h-1.5 rounded-full w-full bg-line"><div className="h-1.5 rounded-full bg-amber" style={{ width: `${g.progress}%` }} /></div>
              <span className="text-[12px] shrink-0 text-amber">{g.progress}%</span>
            </div>
            <div className="flex gap-2 mt-2.5">
              <button onClick={() => bump(g, -10)} className="px-2.5 py-1 rounded-md text-[11px] bg-line text-inkDim">−10%</button>
              <button onClick={() => bump(g, 10)} className="px-2.5 py-1 rounded-md text-[11px] bg-line text-inkDim">+10%</button>
            </div>
          </div>
        ))}
        {goals.length === 0 && <div className="text-[13px] text-inkFaint">No goals set yet.</div>}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setAdding(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display">New goal</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Title</label>
              <input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Horizon</label>
              <select value={form.horizon} onChange={(e) => setForm({ ...form, horizon: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder">
                {["Daily", "Weekly", "Monthly", "Quarterly", "Yearly", "Lifetime"].map((h) => <option key={h}>{h}</option>)}
              </select>
            </div>
            <div className="mb-4">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Starting progress (%)</label>
              <input type="number" min="0" max="100" value={form.progress} onChange={(e) => setForm({ ...form, progress: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
            </div>
            <button onClick={add} className="w-full py-2.5 rounded-lg text-[13.5px] font-medium bg-amber text-bg">Add goal</button>
          </div>
        </div>
      )}
    </main>
  );
}
