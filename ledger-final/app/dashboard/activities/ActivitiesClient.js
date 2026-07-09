"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Circle, CheckCircle2, Trash2, X, Lightbulb, Clock, AlertTriangle, Target, Zap } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

const CATEGORIES = ["Site visit", "Client meeting", "Documentation", "Technical review", "Procurement", "Team coordination", "Reporting", "Learning", "Follow-up", "Planning", "Personal"];
const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const PRIORITY_COLORS = { Critical: "#E0593E", High: "#D9A441", Medium: "#5C7A8A", Low: "#6B6457" };

const APM_TIPS = [
  "As APM: Always clarify scope before committing to a deadline — unclear scope = guaranteed delay.",
  "As APM: Document every client decision in writing. Verbal commitments are invisible in disputes.",
  "As APM: Your job is to remove blockers from your team, not just assign tasks.",
  "As APM: A 10-minute daily standup prevents 2-hour weekly crisis meetings.",
  "As APM: Track actual vs planned hours — it's the most honest data you have.",
  "As APM: Never surprise your client. Bad news delivered early is manageable. Late bad news is a crisis.",
  "As APM: BOM errors caught before procurement are free. Caught after are expensive.",
];

export default function ActivitiesClient({ initialActivities, userId }) {
  const supabase = createClient();
  const [activities, setActivities] = useState(initialActivities);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState("today");
  const [form, setForm] = useState({
    title: "", category: "Planning", priority: "High",
    activity_date: today(), status: "Todo",
    goal_link: "", resources_needed: "", expected_outcome: "", time_estimate: "",
  });
  const [saving, setSaving] = useState(false);

  const tip = APM_TIPS[new Date().getDay() % APM_TIPS.length];

  async function add() {
    if (!form.title.trim()) return;
    setSaving(true);
    const { data } = await supabase.from("activities").insert({
      user_id: userId, title: form.title.trim(), activity_date: form.activity_date,
      status: "Todo", category: form.category,
    }).select().single();
    setSaving(false);
    if (data) {
      setActivities(prev => [data, ...prev]);
      setForm({ title: "", category: "Planning", priority: "High", activity_date: today(), status: "Todo", goal_link: "", resources_needed: "", expected_outcome: "", time_estimate: "" });
      setAdding(false);
    }
  }

  async function toggle(a) {
    const status = a.status === "Done" ? "Todo" : "Done";
    setActivities(prev => prev.map(x => x.id === a.id ? { ...x, status } : x));
    await supabase.from("activities").update({ status }).eq("id", a.id);
  }

  async function remove(id) {
    setActivities(prev => prev.filter(a => a.id !== id));
    await supabase.from("activities").delete().eq("id", id);
  }

  const todayItems = activities.filter(a => a.activity_date === today());
  const upcomingItems = activities.filter(a => a.activity_date > today() && a.status !== "Done");
  const doneItems = activities.filter(a => a.status === "Done");
  const doneToday = todayItems.filter(a => a.status === "Done").length;
  const pct = todayItems.length ? Math.round((doneToday / todayItems.length) * 100) : 0;

  const displayed = tab === "today" ? todayItems : tab === "upcoming" ? upcomingItems : doneItems;

  function exportReport() {
    const rows = [["Title", "Category", "Date", "Status"]];
    activities.forEach(a => rows.push([a.title, a.category || "", a.activity_date, a.status]));
    downloadCSV(`activities_report_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14} /> Dashboard</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export</button>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">APM execution planner</div>
      <h1 className="text-[26px] font-semibold mb-4 font-display text-ink">Daily Activities</h1>

      {/* APM tip */}
      <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
        <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
        <span className="text-[12.5px] leading-relaxed text-amber/90">{tip}</span>
      </div>

      {/* Today's progress bar */}
      {todayItems.length > 0 && (
        <div className="rounded-xl p-4 mb-5 bg-panel border border-panelBorder">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[13px] font-medium text-ink">Today's execution progress</span>
            <span className="text-[13px] font-semibold text-amber">{doneToday}/{todayItems.length} done</span>
          </div>
          <div className="h-2 rounded-full bg-line mb-1.5">
            <div className="h-2 rounded-full transition-all" style={{ width: `${pct}%`, background: pct >= 80 ? "#5FAF8A" : pct >= 50 ? "#D9A441" : "#E0593E" }} />
          </div>
          <div className="text-[11.5px] text-inkFaint">{pct < 50 && todayItems.length > 0 ? "Focus: close at least one high-priority item next." : pct >= 80 ? "Excellent execution today! 🎯" : "Good progress — keep going."}</div>
        </div>
      )}

      {/* Tabs + Add button */}
      <div className="flex items-center gap-2 mb-5">
        <div className="flex gap-1 bg-line rounded-xl p-1 flex-1">
          {[["today", `Today (${todayItems.length})`], ["upcoming", `Upcoming (${upcomingItems.length})`], ["done", `Done (${doneItems.length})`]].map(([key, label]) => (
            <button key={key} onClick={() => setTab(key)} className={`flex-1 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${tab === key ? "bg-panel text-ink shadow-sm" : "text-inkDim"}`}>{label}</button>
          ))}
        </div>
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1 shadow-sm shadow-amber/20 shrink-0"><Plus size={14} /> Add</button>
      </div>

      {/* Activity list */}
      <div className="flex flex-col gap-2">
        {displayed.map(a => (
          <div key={a.id} className="p-3.5 flex items-start gap-3 rounded-xl bg-panel border border-panelBorder group">
            <button onClick={() => toggle(a)} className="shrink-0 mt-0.5">
              {a.status === "Done" ? <CheckCircle2 size={17} className="text-sage" /> : <Circle size={17} className="text-[#5C6770]" />}
            </button>
            <div className="flex-1 min-w-0">
              <div className={`text-[13.5px] ${a.status === "Done" ? "text-inkFaint line-through" : "text-ink"}`}>{a.title}</div>
              <div className="flex items-center gap-2 text-[11px] text-inkFaint mt-0.5 flex-wrap">
                {a.category && <span className="px-1.5 py-0.5 rounded bg-line text-inkDim">{a.category}</span>}
                <span>{a.activity_date}</span>
              </div>
            </div>
            <button onClick={() => remove(a.id)} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"><Trash2 size={13} className="text-inkFaint" /></button>
          </div>
        ))}
        {displayed.length === 0 && (
          <div className="text-center py-10 text-inkFaint">
            <Target size={32} className="mx-auto mb-2 opacity-20" />
            <p className="text-[13px]">{tab === "today" ? "No activities planned for today. Add your first one." : `No ${tab} activities.`}</p>
          </div>
        )}
      </div>

      {/* APM execution framework */}
      <div className="mt-8 rounded-xl p-5 bg-panel border border-panelBorder">
        <h3 className="text-[14px] font-semibold text-ink mb-4 font-display">APM Execution Framework</h3>
        <div className="grid grid-cols-2 gap-3">
          {[
            { icon: Zap, label: "Plan first", desc: "Define outcome before starting any task", color: "#D9A441" },
            { icon: Target, label: "One priority", desc: "Identify the single most important task each morning", color: "#5FAF8A" },
            { icon: Clock, label: "Time-box tasks", desc: "Assign time limits — open tasks expand to fill all time", color: "#5C7A8A" },
            { icon: AlertTriangle, label: "Flag blockers", desc: "Raise blockers immediately — don't absorb them silently", color: "#E0593E" },
          ].map(item => (
            <div key={item.label} className="p-3 rounded-xl bg-bg border border-panelBorder">
              <div className="flex items-center gap-2 mb-1">
                <item.icon size={14} style={{ color: item.color }} />
                <span className="text-[12.5px] font-semibold text-ink">{item.label}</span>
              </div>
              <p className="text-[11.5px] text-inkFaint">{item.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setAdding(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display text-ink">New activity</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">What needs to be done? (be specific)</label>
              <input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="e.g. Review and approve BOM for MSIL project" />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3.5">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Category</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink">
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Date</label>
                <input type="date" value={form.activity_date} onChange={e => setForm({ ...form, activity_date: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" />
              </div>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Expected outcome</label>
              <input value={form.expected_outcome} onChange={e => setForm({ ...form, expected_outcome: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="What does 'done' look like for this task?" />
            </div>
            <div className="mb-5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Time estimate</label>
              <input value={form.time_estimate} onChange={e => setForm({ ...form, time_estimate: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="e.g. 2 hours, 30 minutes" />
            </div>
            <button onClick={add} disabled={saving} className="w-full py-2.5 rounded-xl text-[13.5px] font-medium bg-amber text-bg disabled:opacity-60 shadow-sm shadow-amber/20">{saving ? "Saving…" : "Add activity"}</button>
          </div>
        </div>
      )}
    </main>
  );
}
