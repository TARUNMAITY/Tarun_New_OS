"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Circle, CheckCircle2, Trash2, X, Lightbulb, AlertTriangle, Clock, Briefcase, Users, FileText, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function daysUntil(d) { return Math.ceil((new Date(d) - new Date(new Date().toDateString())) / 86400000); }
function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const PRIORITY_COLORS = { Critical: "#E0593E", High: "#D9A441", Medium: "#5C7A8A", Low: "#6B6457" };
const STATUSES = ["Todo", "In Progress", "Done"];
const WORK_TYPES = ["BOM preparation", "Client meeting", "Site visit", "Documentation", "Technical review", "Procurement", "Commissioning", "Reporting", "Team management", "Sales support", "Training", "Other"];

const APM_PRINCIPLES = [
  { icon: FileText, title: "Document everything", desc: "MOM after every meeting. Written decisions are traceable. Verbal ones cause disputes.", color: "#D9A441" },
  { icon: Users, title: "Communicate proactively", desc: "Never surprise your client or manager. Bad news early = manageable. Late = crisis.", color: "#5FAF8A" },
  { icon: AlertTriangle, title: "Flag blockers immediately", desc: "A blocker held silently for 2 days becomes a 2-week delay. Raise it the moment it appears.", color: "#E0593E" },
  { icon: Clock, title: "Protect your timeline", desc: "Scope creep kills projects. Every new request needs a formal change + timeline revision.", color: "#5C7A8A" },
  { icon: Zap, title: "Lead, don't just coordinate", desc: "APM role = enabling team execution + removing blockers, not just forwarding emails.", color: "#9B7BE8" },
  { icon: Briefcase, title: "Own the BOM accuracy", desc: "BOM errors caught before procurement are free. After ordering = expensive. Double-check always.", color: "#D9A441" },
];

export default function WorkClient({ initialWork, userId }) {
  const supabase = createClient();
  const [work, setWork] = useState(initialWork);
  const [tab, setTab] = useState("tasks");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({
    title: "", priority: "High", status: "Todo", due_date: addDays(3),
    work_type: "Documentation", assigned_by: "self",
    deliverable: "", stakeholder: "", dependencies: "",
  });
  const [saving, setSaving] = useState(false);

  async function add() {
    if (!form.title.trim()) return;
    setSaving(true);
    const { data } = await supabase.from("work_tasks").insert({
      user_id: userId, title: form.title.trim(), priority: form.priority,
      status: "Todo", due_date: form.due_date, assigned_by: form.assigned_by,
    }).select().single();
    setSaving(false);
    if (data) {
      setWork(prev => [data, ...prev]);
      setForm({ title: "", priority: "High", status: "Todo", due_date: addDays(3), work_type: "Documentation", assigned_by: "self", deliverable: "", stakeholder: "", dependencies: "" });
      setAdding(false);
    }
  }

  async function cycle(w) {
    const status = STATUSES[(STATUSES.indexOf(w.status) + 1) % 3];
    setWork(prev => prev.map(x => x.id === w.id ? { ...x, status } : x));
    await supabase.from("work_tasks").update({ status }).eq("id", w.id);
  }

  async function remove(id) {
    setWork(prev => prev.filter(w => w.id !== id));
    await supabase.from("work_tasks").delete().eq("id", id);
  }

  const overdue = work.filter(w => daysUntil(w.due_date) < 0 && w.status !== "Done");
  const dueToday = work.filter(w => daysUntil(w.due_date) === 0 && w.status !== "Done");
  const open = work.filter(w => w.status !== "Done");
  const done = work.filter(w => w.status === "Done");

  function exportReport() {
    const rows = [["Title", "Priority", "Status", "Due date", "Assigned by"]];
    work.forEach(w => rows.push([w.title, w.priority, w.status, w.due_date, w.assigned_by]));
    rows.push([], ["Summary"], ["Total tasks", work.length], ["Open", open.length], ["Done", done.length], ["Overdue", overdue.length]);
    downloadCSV(`work_report_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14} /> Dashboard</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export</button>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">APM execution hub</div>
      <h1 className="text-[26px] font-semibold mb-5 font-display text-ink">Professional Work</h1>

      {/* Alerts */}
      {overdue.length > 0 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-3 bg-rust/10 border border-rust/20">
          <AlertTriangle size={15} className="text-rust shrink-0 mt-0.5" />
          <span className="text-[12.5px] text-rust">{overdue.length} task{overdue.length > 1 ? "s are" : " is"} overdue — address these first before taking new work.</span>
        </div>
      )}
      {dueToday.length > 0 && (
        <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-3 bg-amber/[0.07] border border-amber/20">
          <Clock size={15} className="text-amber shrink-0 mt-0.5" />
          <span className="text-[12.5px] text-amber/90">{dueToday.length} task{dueToday.length > 1 ? "s are" : " is"} due today. Clear these before end of day.</span>
        </div>
      )}

      {/* Stats strip */}
      <div className="grid grid-cols-4 gap-2 mb-5">
        {[["Total", work.length, "#9AA5AD"], ["Open", open.length, "#D9A441"], ["Done", done.length, "#5FAF8A"], ["Overdue", overdue.length, overdue.length > 0 ? "#E0593E" : "#5C6770"]].map(([label, val, color]) => (
          <div key={label} className="rounded-xl p-3 bg-panel border border-panelBorder text-center">
            <div className="text-[11px] text-inkFaint mb-0.5">{label}</div>
            <div className="text-[20px] font-semibold font-display" style={{ color }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-5 bg-line rounded-xl p-1">
        {[["tasks", "Tasks"], ["principles", "APM Guide"]].map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex-1 py-2 rounded-lg text-[13px] font-medium transition-colors ${tab === key ? "bg-panel text-ink shadow-sm" : "text-inkDim"}`}>{label}</button>
        ))}
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1 shadow-sm shadow-amber/20 ml-1"><Plus size={14} /> Add task</button>
      </div>

      {tab === "tasks" && (
        <div className="flex flex-col gap-2">
          {work.map(w => {
            const dleft = daysUntil(w.due_date);
            return (
              <div key={w.id} className="p-3.5 flex items-start gap-3 rounded-xl bg-panel border border-panelBorder group">
                <button onClick={() => cycle(w)} className="shrink-0 mt-0.5">
                  {w.status === "Done" ? <CheckCircle2 size={17} className="text-sage" /> : <Circle size={17} className="text-[#5C6770]" />}
                </button>
                <div className="flex-1 min-w-0">
                  <div className={`text-[13.5px] ${w.status === "Done" ? "text-inkFaint line-through" : "text-ink"}`}>{w.title}</div>
                  <div className="flex items-center gap-2 text-[11px] mt-0.5 flex-wrap">
                    <span style={{ color: dleft < 0 && w.status !== "Done" ? "#E0593E" : dleft === 0 ? "#D9A441" : "#6B6457" }}>
                      {dleft < 0 ? `${-dleft}d overdue` : dleft === 0 ? "Due today" : `in ${dleft}d`} · {w.due_date}
                    </span>
                    {w.assigned_by !== "self" && <span className="text-inkFaint">· from {w.assigned_by}</span>}
                  </div>
                </div>
                <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full shrink-0" style={{ color: PRIORITY_COLORS[w.priority], background: `${PRIORITY_COLORS[w.priority]}18` }}>{w.priority}</span>
                <span className="text-[10.5px] px-2 py-0.5 rounded-full shrink-0 bg-line text-inkDim">{w.status}</span>
                <button onClick={() => remove(w.id)} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"><Trash2 size={13} className="text-inkFaint" /></button>
              </div>
            );
          })}
          {work.length === 0 && (
            <div className="text-center py-10 text-inkFaint">
              <Briefcase size={32} className="mx-auto mb-2 opacity-20" />
              <p className="text-[13px]">No work tasks yet. Add your first one above.</p>
            </div>
          )}
        </div>
      )}

      {tab === "principles" && (
        <div className="grid gap-3">
          {APM_PRINCIPLES.map(p => (
            <div key={p.title} className="p-4 rounded-xl bg-panel border border-panelBorder flex items-start gap-4">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${p.color}18` }}>
                <p.icon size={18} style={{ color: p.color }} strokeWidth={1.75} />
              </div>
              <div>
                <div className="text-[13.5px] font-semibold text-ink mb-0.5">{p.title}</div>
                <div className="text-[12.5px] text-inkFaint">{p.desc}</div>
              </div>
            </div>
          ))}
        </div>
      )}

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setAdding(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display text-ink">New work task</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Task title (be specific)</label>
              <input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="e.g. Prepare BOM for MSIL hydrogen project — Phase 2" />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3.5">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Priority</label>
                <select value={form.priority} onChange={e => setForm({ ...form, priority: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink">
                  {PRIORITIES.map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Due date</label>
                <input type="date" value={form.due_date} onChange={e => setForm({ ...form, due_date: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" />
              </div>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Work type</label>
              <select value={form.work_type} onChange={e => setForm({ ...form, work_type: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink">
                {WORK_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Expected deliverable</label>
              <input value={form.deliverable} onChange={e => setForm({ ...form, deliverable: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="What is the output? e.g. Approved BOM document" />
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Stakeholder / client</label>
              <input value={form.stakeholder} onChange={e => setForm({ ...form, stakeholder: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="Who is this for?" />
            </div>
            <div className="mb-5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Assigned by</label>
              <input value={form.assigned_by} onChange={e => setForm({ ...form, assigned_by: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="self / manager name / client name" />
            </div>
            <button onClick={add} disabled={saving} className="w-full py-2.5 rounded-xl text-[13.5px] font-medium bg-amber text-bg disabled:opacity-60 shadow-sm shadow-amber/20">{saving ? "Saving…" : "Add task"}</button>
          </div>
        </div>
      )}
    </main>
  );
}
