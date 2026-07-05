"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Shield, Users, Download, Plus, X } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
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

export default function AdminClient({ profiles, currentUserId, allWork, allExpenses, allHabits, allActivities, allGoals }) {
  const supabase = createClient();
  const [selected, setSelected] = useState(null);
  const [assigning, setAssigning] = useState(false);
  const [work, setWork] = useState(allWork);
  const [form, setForm] = useState({ title: "", priority: "Medium", due_date: addDays(3) });

  const currentProfile = profiles.find((p) => p.id === currentUserId);

  async function assignTask() {
    if (!form.title.trim() || !selected) return;
    const { data } = await supabase.from("work_tasks").insert({
      user_id: selected.id, status: "Todo", assigned_by: currentProfile.username, ...form,
    }).select().single();
    if (data) setWork((prev) => [data, ...prev]);
    setForm({ title: "", priority: "Medium", due_date: addDays(3) }); setAssigning(false);
  }

  function exportAll() {
    const rows = [["User", "Module", "Item", "Detail", "Date/Status"]];
    profiles.forEach((p) => {
      allHabits.filter((h) => h.user_id === p.id).forEach((h) => rows.push([p.username, "Habit", h.name, `Streak: ${h.streak}d`, ""]));
      allActivities.filter((a) => a.user_id === p.id).forEach((a) => rows.push([p.username, "Activity", a.title, a.status, a.activity_date]));
      allExpenses.filter((e) => e.user_id === p.id).forEach((e) => rows.push([p.username, "Expense", e.title, `${e.entry_type}: ${fmtINR(e.amount)}`, e.entry_date]));
      work.filter((w) => w.user_id === p.id).forEach((w) => rows.push([p.username, "Work", w.title, `${w.priority}/${w.status}`, w.due_date]));
      allGoals.filter((g) => g.user_id === p.id).forEach((g) => rows.push([p.username, "Goal", g.title, `${g.progress}%`, g.horizon]));
    });
    downloadCSV(`admin_full_report_${today()}.csv`, rows);
  }

  const selectedWork = selected ? work.filter((w) => w.user_id === selected.id) : [];

  return (
    <div className="min-h-screen w-full">
      <header className="flex items-center justify-between px-6 py-4 border-b border-panelBorder">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim"><ArrowLeft size={14} /> Back to menu</Link>
        <div className="flex items-center gap-1.5"><Shield size={14} className="text-amber" /><span className="text-[13px] font-medium text-amber">Admin panel</span></div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Oversight</div>
            <h1 className="text-[24px] font-semibold font-display">All users</h1>
          </div>
          <button onClick={exportAll} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export all data</button>
        </div>

        <div className="grid sm:grid-cols-2 gap-3 mb-7">
          {profiles.map((p) => {
            const openWork = work.filter((w) => w.user_id === p.id && w.status !== "Done").length;
            const spend = allExpenses.filter((e) => e.user_id === p.id && e.entry_type === "expense").reduce((a, e) => a + Number(e.amount), 0);
            const isSelected = selected?.id === p.id;
            return (
              <button key={p.id} onClick={() => setSelected(p)} className={`text-left p-4 rounded-xl ${isSelected ? "bg-amber/10 border border-amber/30" : "bg-panel border border-panelBorder"}`}>
                <div className="flex items-center gap-2 mb-2">
                  <Users size={14} className="text-inkDim" />
                  <span className="text-[13.5px] font-medium">{p.display_name}</span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded uppercase tracking-wide ${p.role === "admin" ? "bg-amber/15 text-amber" : "bg-line text-inkFaint"}`}>{p.role}</span>
                </div>
                <div className="text-[11.5px] text-inkFaint">{openWork} open tasks · {fmtINR(spend)} tracked spend</div>
              </button>
            );
          })}
        </div>

        {selected && (
          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[15px] font-semibold">Assign task to {selected.display_name}</h3>
              <button onClick={() => setAssigning(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1"><Plus size={13} /> New task</button>
            </div>
            <div className="flex flex-col gap-2">
              {selectedWork.map((w) => (
                <div key={w.id} className="flex items-center gap-3 px-3 py-2.5 rounded-lg bg-line">
                  <span className="flex-1 text-[13px]">{w.title}</span>
                  <span className="text-[11px] text-inkFaint">due {w.due_date}</span>
                  <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-panel text-inkDim">{w.status}</span>
                </div>
              ))}
              {selectedWork.length === 0 && <div className="text-[12.5px] text-inkFaint">No tasks assigned yet.</div>}
            </div>
          </div>
        )}
      </main>

      {assigning && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setAssigning(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display">Assign task to {selected.display_name}</h3>
              <button onClick={() => setAssigning(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Task</label>
              <input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" placeholder="What needs to get done?" />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Priority</label>
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder">
                  {["High", "Medium", "Low"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Timeline (due)</label>
                <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
              </div>
            </div>
            <button onClick={assignTask} className="w-full py-2.5 rounded-lg text-[13.5px] font-medium bg-amber text-bg">Assign task</button>
          </div>
        </div>
      )}
    </div>
  );
}
