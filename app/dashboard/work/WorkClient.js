"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Circle, CheckCircle2, Trash2, X, Lightbulb } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function daysUntil(d) { return Math.ceil((new Date(d) - new Date(new Date().toDateString())) / 86400000); }
function downloadCSV(filename, rows) {
  const csv = rows.map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
const priorityColor = { High: "#E0593E", Medium: "#D9A441", Low: "#5C7A8A" };
const statuses = ["Todo", "In Progress", "Done"];

export default function WorkClient({ initialWork, userId }) {
  const supabase = createClient();
  const [work, setWork] = useState(initialWork);
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ title: "", priority: "Medium", due_date: addDays(2) });

  async function add() {
    if (!form.title.trim()) return;
    const { data } = await supabase.from("work_tasks").insert({ user_id: userId, status: "Todo", assigned_by: "self", ...form }).select().single();
    if (data) setWork((prev) => [data, ...prev]);
    setForm({ title: "", priority: "Medium", due_date: addDays(2) }); setAdding(false);
  }
  async function cycle(w) {
    const status = statuses[(statuses.indexOf(w.status) + 1) % 3];
    setWork((prev) => prev.map((x) => (x.id === w.id ? { ...x, status } : x)));
    await supabase.from("work_tasks").update({ status }).eq("id", w.id);
  }
  async function remove(id) {
    setWork((prev) => prev.filter((w) => w.id !== id));
    await supabase.from("work_tasks").delete().eq("id", id);
  }

  const overdue = work.filter((w) => daysUntil(w.due_date) < 0 && w.status !== "Done").length;

  function exportReport() {
    const rows = [["Title", "Priority", "Status", "Due date", "Assigned by"]];
    work.forEach((w) => rows.push([w.title, w.priority, w.status, w.due_date, w.assigned_by]));
    downloadCSV(`work_report_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim"><ArrowLeft size={14} /> Back to menu</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export report</button>
      </div>
      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Execution</div>
      <h1 className="text-[26px] font-semibold mb-6 font-display">Professional work</h1>

      {overdue > 0 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
          <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
          <span className="text-[12.5px] leading-relaxed text-amber/90">{overdue} {overdue === 1 ? "task is" : "tasks are"} past due. Clearing the oldest one first usually unblocks the rest of the queue.</span>
        </div>
      )}

      <div className="flex justify-end mb-3">
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1"><Plus size={14} /> Add task</button>
      </div>

      <div className="flex flex-col gap-2">
        {work.map((w) => {
          const dleft = daysUntil(w.due_date);
          return (
            <div key={w.id} className="p-3.5 flex items-center gap-3 rounded-xl bg-panel border border-panelBorder group">
              <button onClick={() => cycle(w)}>{w.status === "Done" ? <CheckCircle2 size={17} className="text-sage" /> : <Circle size={17} className="text-[#5C6770]" />}</button>
              <div className="flex-1 min-w-0">
                <div className={`text-[13px] ${w.status === "Done" ? "text-inkFaint line-through" : ""}`}>{w.title}</div>
                <div className={`text-[11px] ${dleft < 0 && w.status !== "Done" ? "text-rust" : "text-inkFaint"}`}>
                  {w.due_date}{w.assigned_by !== "self" && ` · assigned by ${w.assigned_by}`}
                </div>
              </div>
              <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full shrink-0" style={{ color: priorityColor[w.priority], background: `${priorityColor[w.priority]}1A` }}>{w.priority}</span>
              <span className="text-[10.5px] px-2 py-0.5 rounded-full shrink-0 bg-line text-inkDim">{w.status}</span>
              <button onClick={() => remove(w.id)} className="opacity-0 group-hover:opacity-100"><Trash2 size={13} className="text-inkFaint" /></button>
            </div>
          );
        })}
        {work.length === 0 && <div className="text-[13px] text-inkFaint">No work items yet.</div>}
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setAdding(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display">New work task</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Title</label>
              <input autoFocus value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-4">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Priority</label>
                <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder">
                  {["High", "Medium", "Low"].map((p) => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Due date</label>
                <input type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder" />
              </div>
            </div>
            <button onClick={add} className="w-full py-2.5 rounded-lg text-[13.5px] font-medium bg-amber text-bg">Add task</button>
          </div>
        </div>
      )}
    </main>
  );
}
