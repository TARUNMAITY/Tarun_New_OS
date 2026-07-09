"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, Trash2, X, Lightbulb, Target, BookOpen, Brain, CheckCircle2, Circle, ChevronDown, ChevronUp } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function addDays(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); }
function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

const HORIZONS = ["Daily", "Weekly", "Monthly", "Quarterly", "Yearly", "Lifetime"];
const CATEGORIES = ["Career", "Skill learning", "Health", "Financial", "Personal", "Project", "Relationship", "Spiritual"];

const FEYNMAN_STEPS = [
  { id: 1, label: "Choose a concept", desc: "Write down exactly what you want to learn or understand." },
  { id: 2, label: "Teach it simply", desc: "Explain it as if teaching a 12-year-old. No jargon." },
  { id: 3, label: "Find your gaps", desc: "Notice where you got stuck or used complex words — those are gaps." },
  { id: 4, label: "Go back & simplify", desc: "Return to source material, fill the gaps, then simplify further." },
];

const FREE_RESOURCES = [
  { name: "Khan Academy", url: "https://khanacademy.org", desc: "Free courses in math, science, engineering" },
  { name: "Coursera (audit)", url: "https://coursera.org", desc: "Audit top university courses for free" },
  { name: "MIT OpenCourseWare", url: "https://ocw.mit.edu", desc: "Full MIT course materials free" },
  { name: "YouTube", url: "https://youtube.com", desc: "Search '[topic] full course' for free lectures" },
  { name: "edX (audit)", url: "https://edx.org", desc: "Audit Harvard, MIT, IIT courses free" },
  { name: "NPTEL", url: "https://nptel.ac.in", desc: "IIT/IISc courses — excellent for engineering" },
  { name: "Claude AI (this app)", url: "/dashboard/enquiry", desc: "Ask anything — your AI tutor is here" },
];

export default function GoalsClient({ initialGoals, userId }) {
  const supabase = createClient();
  const [goals, setGoals] = useState(initialGoals);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState("goals"); // goals | smart | feynman | resources
  const [expanded, setExpanded] = useState(null);
  const [form, setForm] = useState({
    title: "", category: "Career", horizon: "Monthly", progress: 0,
    specific: "", measurable: "", achievable: "", relevant: "", time_bound: addDays(30),
    why: "", obstacles: "", daily_action: "",
  });
  const [saving, setSaving] = useState(false);

  async function add() {
    if (!form.title.trim()) return;
    setSaving(true);
    const { data } = await supabase.from("goals").insert({
      user_id: userId, title: form.title.trim(), horizon: form.horizon,
      progress: Number(form.progress), category: form.category,
    }).select().single();
    setSaving(false);
    if (data) { setGoals(prev => [data, ...prev]); setAdding(false); setForm({ title: "", category: "Career", horizon: "Monthly", progress: 0, specific: "", measurable: "", achievable: "", relevant: "", time_bound: addDays(30), why: "", obstacles: "", daily_action: "" }); }
  }

  async function bump(g, delta) {
    const progress = Math.min(100, Math.max(0, g.progress + delta));
    setGoals(prev => prev.map(x => x.id === g.id ? { ...x, progress } : x));
    await supabase.from("goals").update({ progress }).eq("id", g.id);
  }

  async function remove(id) {
    setGoals(prev => prev.filter(g => g.id !== id));
    await supabase.from("goals").delete().eq("id", id);
  }

  function exportReport() {
    const rows = [["Title", "Category", "Horizon", "Progress %"]];
    goals.forEach(g => rows.push([g.title, g.category || "", g.horizon, g.progress]));
    downloadCSV(`goals_report_${today()}.csv`, rows);
  }

  const stalled = goals.find(g => g.progress < 20 && g.horizon !== "Daily");

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14} /> Dashboard</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export</button>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Direction & mastery</div>
      <h1 className="text-[26px] font-semibold mb-5 font-display text-ink">Goals & Learning</h1>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-line rounded-xl p-1 overflow-x-auto">
        {[["goals", "My Goals", Target], ["smart", "SMART Framework", CheckCircle2], ["feynman", "Feynman Learning", Brain], ["resources", "Free Resources", BookOpen]].map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${tab === key ? "bg-panel text-ink shadow-sm" : "text-inkDim"}`}>
            <Icon size={12} />{label}
          </button>
        ))}
      </div>

      {/* GOALS TAB */}
      {tab === "goals" && (
        <>
          {stalled && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
              <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
              <span className="text-[12.5px] leading-relaxed text-amber/90">"{stalled.title}" is at {stalled.progress}%. Break it into one small daily action — consistency beats intensity every time.</span>
            </div>
          )}
          <div className="flex justify-end mb-3">
            <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1 shadow-sm shadow-amber/20"><Plus size={14} /> Add goal</button>
          </div>
          <div className="flex flex-col gap-3">
            {goals.map(g => (
              <div key={g.id} className="p-4 rounded-xl bg-panel border border-panelBorder group">
                <div className="flex items-start justify-between mb-1">
                  <div>
                    <span className="text-[13.5px] font-medium text-ink">{g.title}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-line text-inkDim">{g.horizon}</span>
                      {g.category && <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-amber/10 text-amber">{g.category}</span>}
                    </div>
                  </div>
                  <button onClick={() => remove(g.id)} className="opacity-0 group-hover:opacity-100 transition-opacity"><Trash2 size={13} className="text-inkFaint" /></button>
                </div>
                <div className="flex items-center gap-3 mt-3">
                  <div className="h-1.5 rounded-full w-full bg-line"><div className="h-1.5 rounded-full bg-amber" style={{ width: `${g.progress}%` }} /></div>
                  <span className="text-[12px] shrink-0 text-amber font-medium">{g.progress}%</span>
                </div>
                <div className="flex gap-2 mt-2.5">
                  <button onClick={() => bump(g, -10)} className="px-2.5 py-1 rounded-md text-[11px] bg-line text-inkDim hover:bg-panelBorder transition-colors">−10%</button>
                  <button onClick={() => bump(g, 10)} className="px-2.5 py-1 rounded-md text-[11px] bg-line text-inkDim hover:bg-panelBorder transition-colors">+10%</button>
                  <button onClick={() => bump(g, 25)} className="px-2.5 py-1 rounded-md text-[11px] bg-amber/10 text-amber hover:bg-amber/20 transition-colors">+25%</button>
                  <button onClick={() => bump(g, 100 - g.progress)} className="px-2.5 py-1 rounded-md text-[11px] bg-sage/10 text-sage hover:bg-sage/20 transition-colors">✓ Done</button>
                </div>
              </div>
            ))}
            {goals.length === 0 && <div className="text-center py-10 text-inkFaint"><Target size={32} className="mx-auto mb-2 opacity-20" /><p className="text-[13px]">No goals yet. Add your first goal above.</p></div>}
          </div>
        </>
      )}

      {/* SMART TAB */}
      {tab === "smart" && (
        <div className="space-y-4">
          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <h3 className="text-[15px] font-semibold text-ink mb-1 font-display">SMART Goal Framework</h3>
            <p className="text-[12.5px] text-inkFaint mb-4">Use this to define any goal properly. Vague goals fail. SMART goals succeed.</p>
            {[
              { key: "S", label: "Specific", color: "#D9A441", prompt: "What exactly do you want to achieve? Be precise.", example: "Bad: 'Get better at PLC' → Good: 'Write a complete SCL program for Modbus RTU communication'" },
              { key: "M", label: "Measurable", color: "#5FAF8A", prompt: "How will you know you've achieved it? What does success look like?", example: "Bad: 'Improve sales' → Good: 'Close 3 new industrial automation leads this month'" },
              { key: "A", label: "Achievable", color: "#5C7A8A", prompt: "Is this realistic given your time, skills, and resources?", example: "Bad: 'Learn 5 programming languages in a week' → Good: 'Complete one Python module per week'" },
              { key: "R", label: "Relevant", color: "#9B7BE8", prompt: "Why does this matter to you? How does it connect to your bigger vision?", example: "Bad: 'Learn cooking' (if career-focused) → Good: 'Get APM certification to strengthen project leadership role'" },
              { key: "T", label: "Time-bound", color: "#E0593E", prompt: "What is your exact deadline?", example: "Bad: 'Soon' or 'Eventually' → Good: 'By 31st July 2026'" },
            ].map(item => (
              <div key={item.key} className="mb-4 p-4 rounded-xl bg-bg border border-panelBorder">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-7 h-7 rounded-lg flex items-center justify-center text-[13px] font-bold" style={{ background: `${item.color}20`, color: item.color }}>{item.key}</div>
                  <span className="text-[14px] font-semibold text-ink">{item.label}</span>
                </div>
                <p className="text-[12.5px] text-inkDim mb-1">{item.prompt}</p>
                <p className="text-[11.5px] text-inkFaint italic">{item.example}</p>
              </div>
            ))}
          </div>

          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <h3 className="text-[14px] font-semibold text-ink mb-3">Turn goals into daily systems</h3>
            <div className="space-y-3 text-[13px] text-inkDim">
              <p>🔁 <strong className="text-ink">Identity-based habits:</strong> Don't say "I want to learn PLC programming" — say "I am an automation engineer who codes every day." Your identity drives your behavior.</p>
              <p>📅 <strong className="text-ink">Implementation intention:</strong> "I will [action] at [time] in [place]" — e.g. "I will study SCADA for 30 minutes at 9pm at my desk every weekday."</p>
              <p>📊 <strong className="text-ink">Weekly review:</strong> Every Sunday, ask: What did I complete? What blocked me? What's my one priority this week?</p>
              <p>🎯 <strong className="text-ink">Leading vs lagging indicators:</strong> Track your daily actions (leading) not just the final result (lagging). You control actions, not outcomes.</p>
            </div>
          </div>
        </div>
      )}

      {/* FEYNMAN TAB */}
      {tab === "feynman" && (
        <div className="space-y-4">
          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <h3 className="text-[15px] font-semibold text-ink mb-1 font-display">The Feynman Technique</h3>
            <p className="text-[12.5px] text-inkFaint mb-5">The fastest way to truly understand anything — not just memorize it. Used by Nobel Prize winners.</p>
            <div className="space-y-4">
              {FEYNMAN_STEPS.map((step, i) => (
                <div key={step.id} className="flex items-start gap-4">
                  <div className="w-8 h-8 rounded-full bg-amber/15 text-amber flex items-center justify-center text-[13px] font-bold shrink-0">{step.id}</div>
                  <div>
                    <div className="text-[13.5px] font-semibold text-ink mb-0.5">{step.label}</div>
                    <div className="text-[12.5px] text-inkDim">{step.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <h3 className="text-[14px] font-semibold text-ink mb-3">Structured learning approach</h3>
            <div className="space-y-3">
              {[
                { phase: "1. Theory", desc: "Watch/read 1 module → take notes in your own words", time: "40% of study time" },
                { phase: "2. Practice", desc: "Do exercises, write code, solve problems — don't just read", time: "40% of study time" },
                { phase: "3. Teach", desc: "Explain what you learned to someone (or write it in Notes here)", time: "10% of study time" },
                { phase: "4. Test", desc: "Take a mock test or quiz yourself without notes", time: "10% of study time" },
              ].map(item => (
                <div key={item.phase} className="flex items-start gap-3 p-3 rounded-lg bg-bg border border-panelBorder">
                  <div className="flex-1">
                    <div className="text-[13px] font-semibold text-ink">{item.phase}</div>
                    <div className="text-[12px] text-inkDim">{item.desc}</div>
                  </div>
                  <span className="text-[11px] text-amber shrink-0">{item.time}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl p-4 bg-amber/[0.07] border border-amber/20">
            <div className="flex items-start gap-2">
              <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
              <p className="text-[12.5px] text-amber/90">Use the <strong>Enquiry Engine</strong> in this app as your AI tutor — ask it to explain any concept simply, quiz you, or give you practice problems on any topic.</p>
            </div>
          </div>
        </div>
      )}

      {/* FREE RESOURCES TAB */}
      {tab === "resources" && (
        <div className="space-y-3">
          <div className="rounded-xl p-4 bg-panel border border-panelBorder mb-2">
            <p className="text-[12.5px] text-inkDim">All platforms below offer <span className="text-amber font-medium">free access</span> to world-class learning content — no credit card needed for the core content.</p>
          </div>
          {FREE_RESOURCES.map(r => (
            <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-4 rounded-xl bg-panel border border-panelBorder hover:border-amber/30 transition-colors block">
              <div className="w-9 h-9 rounded-lg bg-amber/10 flex items-center justify-center shrink-0">
                <BookOpen size={16} className="text-amber" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13.5px] font-semibold text-ink">{r.name}</div>
                <div className="text-[12px] text-inkFaint">{r.desc}</div>
              </div>
              <ChevronDown size={14} className="text-inkFaint -rotate-90 shrink-0" />
            </a>
          ))}
        </div>
      )}

      {/* Add goal modal */}
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setAdding(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display text-ink">New goal</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Goal title (be SPECIFIC)</label>
              <input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="e.g. Complete TIA Portal Advanced PLC course" />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3.5">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Category</label>
                <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink">
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Horizon</label>
                <select value={form.horizon} onChange={e => setForm({ ...form, horizon: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink">
                  {HORIZONS.map(h => <option key={h}>{h}</option>)}
                </select>
              </div>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Why does this matter to you?</label>
              <textarea value={form.why} onChange={e => setForm({ ...form, why: e.target.value })} rows={2} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink resize-none" placeholder="Connect it to your values and bigger purpose…" />
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">One daily action to make progress</label>
              <input value={form.daily_action} onChange={e => setForm({ ...form, daily_action: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="e.g. Practice PLC ladder logic for 30 min at 9pm" />
            </div>
            <div className="mb-5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Starting progress (%)</label>
              <input type="number" min="0" max="100" value={form.progress} onChange={e => setForm({ ...form, progress: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" />
            </div>
            <button onClick={add} disabled={saving} className="w-full py-2.5 rounded-xl text-[13.5px] font-medium bg-amber text-bg disabled:opacity-60 shadow-sm shadow-amber/20">{saving ? "Saving…" : "Add goal"}</button>
          </div>
        </div>
      )}
    </main>
  );
}
