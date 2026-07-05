"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Circle, CheckCircle2, Trash2, X, Lightbulb } from "lucide-react";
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

export default function ActivitiesClient({ initialActivities, userId }) {
  const supabase = createClient();
  const [activities, setActivities] = useState(initialActivities);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: "", activity_date: today() });

  async function add() {
    if (!form.title.trim()) return;
    const { data } = await supabase.from("activities").insert({ user_id: userId, title: form.title.trim(), activity_date: form.activity_date, status: "Todo" }).select().single();
    if (data) setActivities((prev) => [data, ...prev]);
    setForm({ title: "", activity_date: today() }); setAdding(false);
  }
  async function toggle(a) {
    const status = a.status === "Done" ? "Todo" : "Done";
    setActivities((prev) => prev.map((x) => (x.id === a.id ? { ...x, status } : x)));
    await supabase.from("activities").update({ status }).eq("id", a.id);
  }
  async function remove(id) {
    setActivities((prev) => prev.filter((a) => a.id !== id));
    await supabase.from("activities").delete().eq("id", id);
  }

  const todays = activities.filter((a) => a.activity_date === today());
  const doneCount = todays.filter((a) => a.status === "Done").length;
  const pct = todays.length ? Math.round((doneCount / todays.length) * 100) : 0;

  function exportReport() {
    const rows = [["Title", "Date", "Status"]];
    activities.forEach((a) => rows.push([a.title, a.activity_date, a.status]));
    downloadCSV(`activities_report_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim"><ArrowLeft size={14} /> Back to menu</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export report</button>
      </div>
      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Day plan</div>
      <h1 className="text-[26px] font-semibold mb-6 font-display">Daily activities</h1>

      {todays.length > 0 && pct < 50 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
          <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
          <span className="text-[12.5px] leading-relaxed text-amber/90">Only {pct}% of today's planned activities are closed. Consider moving the lowest-priority item to tomorrow rather than letting all of them slip.</span>
        </div>
      )}

      <div className="flex items-center justify-between mb-3">
        <span className="text-[12.5px] text-inkDim">Today: {doneCount}/{todays.length} done</span>
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1"><Plus size={14} /> Add activity</button>
      </div>

      <div className="flex flex-col gap-2">
        {activities.map((a) => (
          <div key={a.id} className="p-3.5 flex items-center gap-3 rounded-xl bg-panel border border-panelBorder group">
            <button onClick={() => toggle(a)}>{a.status === "Done" ? <CheckCircle2 size={17} className="text-sage" /> : <Circle size={17} className="text-[#5C6770]" />}</button>
            <div className="flex-1 min-w-0">
              <div className={`text-[13px] ${a.status === "Done" ? "text-inkFaint line-through" : ""}`}>{a.title}</div>
              <div className="text-[11px] text-inkFaint">{a.activity_date}</div>
            </div>
            <button onClick={() => remove(a.id)} className="opacity-0 group-hover:opacity-100"><Trash2 size={13} className="text-inkFaint" /></button>
          </div>
        ))}
        {activities.length === 0 && <div className="text-[13px] text-inkFaint">Nothing planned yet.</div>}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setAdding(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display">New activity</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">What needs doing</label>
              <input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
            </div>
            <div className="mb-4">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Date</label>
              <input type="date" value={form.activity_date} onChange={(e) => setForm({ ...form, activity_date: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
            </div>
            <button onClick={add} className="w-full py-2.5 rounded-lg text-[13.5px] font-medium bg-amber text-bg">Add activity</button>
          </div>
        </div>
      )}
    </main>
  );
}
