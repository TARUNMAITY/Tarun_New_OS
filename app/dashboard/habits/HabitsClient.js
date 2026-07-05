"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Flame, Trash2, X, Lightbulb } from "lucide-react";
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

export default function HabitsClient({ initialHabits, userId }) {
  const supabase = createClient();
  const [habits, setHabits] = useState(initialHabits);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");

  async function addHabit() {
    if (!name.trim()) return;
    const { data } = await supabase.from("habits").insert({ user_id: userId, name: name.trim(), streak: 0, log: Array(14).fill(false) }).select().single();
    if (data) setHabits((prev) => [data, ...prev]);
    setName(""); setAdding(false);
  }

  async function toggleToday(h) {
    const log = [...h.log];
    const last = log[log.length - 1];
    log[log.length - 1] = !last;
    const streak = !last ? h.streak + 1 : Math.max(0, h.streak - 1);
    setHabits((prev) => prev.map((x) => (x.id === h.id ? { ...x, log, streak } : x)));
    await supabase.from("habits").update({ log, streak }).eq("id", h.id);
  }

  async function removeHabit(id) {
    setHabits((prev) => prev.filter((h) => h.id !== id));
    await supabase.from("habits").delete().eq("id", id);
  }

  const weakest = habits.length ? [...habits].sort((a, b) => a.streak - b.streak)[0] : null;

  function exportReport() {
    const rows = [["Habit", "Current streak (days)"]];
    habits.forEach((h) => rows.push([h.name, h.streak]));
    downloadCSV(`habits_report_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim"><ArrowLeft size={14} /> Back to menu</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export report</button>
      </div>
      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Consistency</div>
      <h1 className="text-[26px] font-semibold mb-6 font-display">Habits</h1>

      {weakest && weakest.streak < 5 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
          <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
          <span className="text-[12.5px] leading-relaxed text-amber/90">"{weakest.name}" has the shortest streak ({weakest.streak}d). Anchoring it right after an existing habit tends to rebuild consistency faster than willpower alone.</span>
        </div>
      )}

      <div className="flex justify-end mb-3">
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1"><Plus size={14} /> Add habit</button>
      </div>

      <div className="flex flex-col gap-3">
        {habits.map((h) => (
          <div key={h.id} className="p-4 rounded-xl bg-panel border border-panelBorder group">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[13.5px] font-medium">{h.name}</span>
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5"><Flame size={14} className="text-amber" /><span className="text-[12.5px] text-amber">{h.streak}d</span></div>
                <button onClick={() => removeHabit(h.id)} className="opacity-0 group-hover:opacity-100"><Trash2 size={13} className="text-inkFaint" /></button>
              </div>
            </div>
            <div className="flex gap-1">
              {h.log.map((done, i) => (
                <div key={i} onClick={i === h.log.length - 1 ? () => toggleToday(h) : undefined}
                  className="h-5 flex-1 rounded-[3px]"
                  style={{ background: done ? "#D9A441" : "#26241F", cursor: i === h.log.length - 1 ? "pointer" : "default", outline: i === h.log.length - 1 ? "1px solid #4A4536" : "none" }} />
              ))}
            </div>
          </div>
        ))}
        {habits.length === 0 && <div className="text-[13px] text-inkFaint">No habits tracked yet. Add the first one above.</div>}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setAdding(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display">New habit</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-4">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Habit name</label>
              <input autoFocus value={name} onChange={(e) => setName(e.target.value)} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" placeholder="e.g. 20-minute walk" />
            </div>
            <button onClick={addHabit} className="w-full py-2.5 rounded-lg text-[13.5px] font-medium bg-amber text-bg">Add habit</button>
          </div>
        </div>
      )}
    </main>
  );
}
