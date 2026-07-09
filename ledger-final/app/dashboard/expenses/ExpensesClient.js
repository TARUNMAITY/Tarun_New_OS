"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Download, Plus, TrendingUp, TrendingDown, Trash2, X, Lightbulb, Target, ExternalLink, AlertTriangle, PiggyBank, BarChart3 } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }
function monthKey(d) { return d.slice(0, 7); }
function fmtINR(n) { return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 }); }
function downloadCSV(filename, rows) {
  const csv = rows.map(r => r.map(c => `"${String(c ?? "").replace(/"/g, '""')}"`).join(",")).join("\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
}

const CATEGORIES = ["Household", "Food", "Travel", "Education", "Health", "Utilities", "Shopping", "Entertainment", "Investment", "EMI/Loan", "Other"];

const INVESTMENT_RESOURCES = [
  { name: "Zerodha Varsity", url: "https://zerodha.com/varsity/", desc: "Free stock market education — India's best" },
  { name: "NSE India", url: "https://nseindia.com", desc: "Real-time stock prices and market data" },
  { name: "BSE India", url: "https://bseindia.com", desc: "Bombay Stock Exchange — live data" },
  { name: "Moneycontrol", url: "https://moneycontrol.com", desc: "Markets news, portfolio tracker, analysis" },
  { name: "ET Markets", url: "https://economictimes.indiatimes.com/markets", desc: "Economic Times market coverage" },
  { name: "Screener.in", url: "https://screener.in", desc: "Free fundamental stock analysis tool" },
  { name: "Value Research", url: "https://valueresearchonline.com", desc: "Best mutual fund research platform in India" },
  { name: "Groww", url: "https://groww.in", desc: "Invest in mutual funds and stocks — free" },
];

function calcSIP(monthly, years, ratePercent) {
  const r = ratePercent / 100 / 12;
  const n = years * 12;
  return Math.round(monthly * ((Math.pow(1 + r, n) - 1) / r) * (1 + r));
}

export default function ExpensesClient({ initialExpenses, userId }) {
  const supabase = createClient();
  const [expenses, setExpenses] = useState(initialExpenses);
  const [range, setRange] = useState("Monthly");
  const [tab, setTab] = useState("tracker");
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [budget, setBudget] = useState(() => { try { return Number(localStorage.getItem("budget_v2") || 0); } catch { return 0; } });
  const [budgetInput, setBudgetInput] = useState("");
  const [settingBudget, setSettingBudget] = useState(false);
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipYears, setSipYears] = useState(10);
  const [sipRate, setSipRate] = useState(12);
  const [form, setForm] = useState({ title: "", amount: "", category: "Household", entry_date: today(), entry_type: "expense", note: "" });

  async function addEntry() {
    if (!form.title.trim() || !form.amount) return;
    setSaving(true);
    const { data } = await supabase.from("expenses").insert({
      user_id: userId, title: form.title.trim(), amount: Number(form.amount),
      category: form.category, entry_type: form.entry_type, entry_date: form.entry_date, note: form.note,
    }).select().single();
    setSaving(false);
    if (data) { setExpenses(prev => [data, ...prev]); setForm({ title: "", amount: "", category: "Household", entry_date: today(), entry_type: "expense", note: "" }); setAdding(false); }
  }

  async function remove(id) {
    setExpenses(prev => prev.filter(e => e.id !== id));
    await supabase.from("expenses").delete().eq("id", id);
  }

  function saveBudget() {
    const v = Number(budgetInput);
    setBudget(v);
    try { localStorage.setItem("budget_v2", String(v)); } catch {}
    setSettingBudget(false);
  }

  const filtered = useMemo(() => {
    const now = new Date();
    return expenses.filter(e => {
      const d = new Date(e.entry_date);
      if (range === "Daily") return e.entry_date === today();
      if (range === "Weekly") { const diff = (now - d) / 86400000; return diff >= 0 && diff < 7; }
      if (range === "Monthly") return monthKey(e.entry_date) === monthKey(today());
      return d.getFullYear() === now.getFullYear();
    });
  }, [expenses, range]);

  const income = filtered.filter(e => e.entry_type === "income").reduce((a, e) => a + Number(e.amount), 0);
  const spend = filtered.filter(e => e.entry_type === "expense").reduce((a, e) => a + Number(e.amount), 0);
  const net = income - spend;
  const budgetUsed = budget > 0 ? Math.min(100, Math.round((spend / budget) * 100)) : 0;

  const byCategory = useMemo(() => {
    const map = {};
    filtered.filter(e => e.entry_type === "expense").forEach(e => { map[e.category] = (map[e.category] || 0) + Number(e.amount); });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [filtered]);

  const sipResult = calcSIP(sipMonthly, sipYears, sipRate);
  const sipInvested = sipMonthly * sipYears * 12;
  const sipGains = sipResult - sipInvested;

  function exportReport() {
    const rows = [["Title", "Type", "Category", "Amount", "Date", "Note"]];
    filtered.forEach(e => rows.push([e.title, e.entry_type, e.category, e.amount, e.entry_date, e.note || ""]));
    rows.push([], ["Summary"], ["Total Income", income], ["Total Expense", spend], ["Net", net]);
    downloadCSV(`finance_report_${range.toLowerCase()}_${today()}.csv`, rows);
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14} /> Dashboard</Link>
        <button onClick={exportReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim"><Download size={13} /> Export Excel</button>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Smart finance manager</div>
      <h1 className="text-[26px] font-semibold mb-5 font-display text-ink">Finance & Investment</h1>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-line rounded-xl p-1 overflow-x-auto">
        {[["tracker", "Expense Tracker", BarChart3], ["invest", "Investment Guide", TrendingUp], ["sip", "SIP Calculator", PiggyBank], ["markets", "Market Links", ExternalLink]].map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-[12px] font-medium whitespace-nowrap transition-colors ${tab === key ? "bg-panel text-ink shadow-sm" : "text-inkDim"}`}>
            <Icon size={12} />{label}
          </button>
        ))}
      </div>

      {/* EXPENSE TRACKER TAB */}
      {tab === "tracker" && (
        <>
          {budget > 0 && range === "Monthly" && (
            <div className="rounded-xl p-4 mb-5 bg-panel border border-panelBorder">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[13px] font-medium text-ink">Monthly budget usage</span>
                <div className="flex items-center gap-2">
                  {budgetUsed >= 90 && <span className="flex items-center gap-1 text-[11px] text-rust"><AlertTriangle size={11} />{budgetUsed >= 100 ? "Over budget!" : "Near limit"}</span>}
                  <span className="text-[13px] font-semibold" style={{ color: budgetUsed >= 100 ? "#E0593E" : budgetUsed >= 75 ? "#D9A441" : "#5FAF8A" }}>{budgetUsed}%</span>
                </div>
              </div>
              <div className="h-2 rounded-full bg-line mb-2">
                <div className="h-2 rounded-full transition-all" style={{ width: `${Math.min(100, budgetUsed)}%`, background: budgetUsed >= 100 ? "#E0593E" : budgetUsed >= 75 ? "#D9A441" : "#5FAF8A" }} />
              </div>
              <div className="flex justify-between text-[11.5px] text-inkFaint">
                <span>Spent: {fmtINR(spend)}</span>
                <span>Budget: {fmtINR(budget)}</span>
                <span style={{ color: budget - spend >= 0 ? "#5FAF8A" : "#E0593E" }}>Remaining: {fmtINR(Math.abs(budget - spend))}{budget - spend < 0 ? " over" : ""}</span>
              </div>
            </div>
          )}

          {byCategory[0] && spend > 0 && byCategory[0][1] / spend > 0.4 && (
            <div className="flex items-start gap-2.5 px-4 py-3 rounded-xl mb-5 bg-amber/[0.07] border border-amber/20">
              <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
              <span className="text-[12.5px] leading-relaxed text-amber/90">{byCategory[0][0]} is {Math.round((byCategory[0][1] / spend) * 100)}% of your {range.toLowerCase()} spend ({fmtINR(byCategory[0][1])}). Use the 50-30-20 rule: 50% needs, 30% wants, 20% savings/investments.</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2 mb-5">
            {["Daily", "Weekly", "Monthly", "Yearly"].map(r => (
              <button key={r} onClick={() => setRange(r)} className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors ${range === r ? "bg-amber text-bg" : "bg-line text-inkDim hover:bg-panelBorder"}`}>{r}</button>
            ))}
            <div className="flex-1" />
            <button onClick={() => { setBudgetInput(budget || ""); setSettingBudget(true); }} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-medium bg-line text-inkDim hover:bg-panelBorder transition-colors">
              <Target size={13} /> {budget > 0 ? `Budget: ${fmtINR(budget)}` : "Set budget"}
            </button>
            <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1 shadow-sm shadow-amber/20"><Plus size={14} /> Add entry</button>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-5">
            <div className="rounded-xl p-4 bg-panel border border-panelBorder">
              <div className="flex items-center gap-1.5 mb-1"><TrendingUp size={13} className="text-sage" /><span className="text-[11px] uppercase text-inkFaint">Income</span></div>
              <div className="text-[20px] font-semibold font-display text-sage">{fmtINR(income)}</div>
            </div>
            <div className="rounded-xl p-4 bg-panel border border-panelBorder">
              <div className="flex items-center gap-1.5 mb-1"><TrendingDown size={13} className="text-rust" /><span className="text-[11px] uppercase text-inkFaint">Spend</span></div>
              <div className="text-[20px] font-semibold font-display text-rust">{fmtINR(spend)}</div>
            </div>
            <div className="rounded-xl p-4 bg-panel border border-panelBorder">
              <div className="text-[11px] uppercase text-inkFaint mb-1">Net</div>
              <div className={`text-[20px] font-semibold font-display ${net >= 0 ? "text-sage" : "text-rust"}`}>{net >= 0 ? "+" : ""}{fmtINR(net)}</div>
            </div>
          </div>

          {byCategory.length > 0 && (
            <div className="rounded-xl p-5 mb-5 bg-panel border border-panelBorder">
              <div className="text-[12px] font-medium mb-4 text-inkDim uppercase tracking-wide">Spending breakdown</div>
              <div className="flex flex-col gap-3">
                {byCategory.map(([cat, amt]) => (
                  <div key={cat}>
                    <div className="flex justify-between text-[12.5px] mb-1.5"><span className="text-ink">{cat}</span><span className="text-inkDim tabular-nums">{fmtINR(amt)} · {Math.round((amt / spend) * 100)}%</span></div>
                    <div className="h-1.5 rounded-full bg-line"><div className="h-1.5 rounded-full bg-amber transition-all" style={{ width: `${(amt / byCategory[0][1]) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-col gap-2">
            {filtered.map(e => (
              <div key={e.id} className="p-3.5 flex items-start gap-3 rounded-xl bg-panel border border-panelBorder group">
                {e.entry_type === "income" ? <TrendingUp size={15} className="text-sage shrink-0 mt-0.5" /> : <TrendingDown size={15} className="text-rust shrink-0 mt-0.5" />}
                <div className="flex-1 min-w-0">
                  <div className="text-[13px] text-ink">{e.title}</div>
                  <div className="text-[11px] text-inkFaint">{e.category} · {e.entry_date}</div>
                  {e.note && <div className="text-[11.5px] text-inkDim mt-0.5 italic">"{e.note}"</div>}
                </div>
                <span className={`text-[13px] font-medium shrink-0 ${e.entry_type === "income" ? "text-sage" : "text-rust"}`}>{e.entry_type === "income" ? "+" : "−"}{fmtINR(e.amount)}</span>
                <button onClick={() => remove(e.id)} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"><Trash2 size={13} className="text-inkFaint" /></button>
              </div>
            ))}
            {filtered.length === 0 && <div className="text-center py-10 text-inkFaint"><p className="text-[13px]">No entries in this period. Add your first one above.</p></div>}
          </div>
        </>
      )}

      {/* INVESTMENT GUIDE TAB */}
      {tab === "invest" && (
        <div className="space-y-4">
          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <h3 className="text-[15px] font-semibold text-ink mb-1 font-display">50-30-20 Budget Rule</h3>
            <p className="text-[12.5px] text-inkFaint mb-4">The foundation of financial health. Apply this to your monthly income first.</p>
            {[
              { pct: "50%", label: "Needs", desc: "Rent, food, bills, EMI, essential transport", color: "#E0593E" },
              { pct: "30%", label: "Wants", desc: "Entertainment, dining out, shopping, travel", color: "#D9A441" },
              { pct: "20%", label: "Savings & Investment", desc: "SIP, PPF, emergency fund, stocks — pay yourself first", color: "#5FAF8A" },
            ].map(item => (
              <div key={item.label} className="flex items-center gap-4 mb-3 p-3 rounded-xl bg-bg border border-panelBorder">
                <div className="w-12 h-12 rounded-xl flex items-center justify-center text-[14px] font-bold shrink-0" style={{ background: `${item.color}18`, color: item.color }}>{item.pct}</div>
                <div><div className="text-[13.5px] font-semibold text-ink">{item.label}</div><div className="text-[12px] text-inkFaint">{item.desc}</div></div>
              </div>
            ))}
          </div>

          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <h3 className="text-[14px] font-semibold text-ink mb-3 font-display">Investment priority ladder (India)</h3>
            <div className="space-y-3">
              {[
                { step: "1", label: "Emergency fund first", desc: "Build 3-6 months expenses in a savings account or liquid fund. Non-negotiable.", risk: "Zero risk" },
                { step: "2", label: "EPF/PPF max out", desc: "Tax-free, government-backed. Maximize before looking elsewhere.", risk: "Zero risk" },
                { step: "3", label: "Term insurance", desc: "Cover 10-15x your annual income. Not an investment — pure protection.", risk: "Protection" },
                { step: "4", label: "Index fund SIP", desc: "Nifty 50 or Sensex index fund via Groww/Zerodha. 12-15% avg annual return.", risk: "Moderate" },
                { step: "5", label: "Direct stocks", desc: "Only after steps 1-4. Start with large-cap dividend stocks. Use Screener.in for research.", risk: "Higher" },
              ].map(item => (
                <div key={item.step} className="flex items-start gap-3 p-3 rounded-xl bg-bg border border-panelBorder">
                  <div className="w-7 h-7 rounded-full bg-amber/15 text-amber flex items-center justify-center text-[12px] font-bold shrink-0">{item.step}</div>
                  <div className="flex-1">
                    <div className="text-[13px] font-semibold text-ink">{item.label}</div>
                    <div className="text-[12px] text-inkFaint">{item.desc}</div>
                  </div>
                  <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-line text-inkDim shrink-0">{item.risk}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl p-4 bg-amber/[0.07] border border-amber/20">
            <div className="flex items-start gap-2">
              <Lightbulb size={15} className="text-amber shrink-0 mt-0.5" />
              <p className="text-[12.5px] text-amber/90">Money is a tool for your future, not just a way to pay bills. Even ₹2,000/month in a Nifty 50 index SIP becomes ₹45+ lakhs in 20 years at 12% returns. Start today, not "when you have more."</p>
            </div>
          </div>
        </div>
      )}

      {/* SIP CALCULATOR TAB */}
      {tab === "sip" && (
        <div className="space-y-4">
          <div className="rounded-xl p-5 bg-panel border border-panelBorder">
            <h3 className="text-[15px] font-semibold text-ink mb-4 font-display">SIP Returns Calculator</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Monthly SIP amount (₹)</label>
                <input type="number" value={sipMonthly} onChange={e => setSipMonthly(Number(e.target.value))} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" />
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Investment period: {sipYears} years</label>
                <input type="range" min="1" max="30" value={sipYears} onChange={e => setSipYears(Number(e.target.value))} className="w-full accent-amber" />
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Expected annual return: {sipRate}%</label>
                <input type="range" min="6" max="20" value={sipRate} onChange={e => setSipRate(Number(e.target.value))} className="w-full accent-amber" />
                <p className="text-[11px] text-inkFaint mt-1">Nifty 50 avg: ~12% | PPF: 7.1% | FD: ~7%</p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mt-5">
              <div className="rounded-xl p-3 bg-bg border border-panelBorder text-center">
                <div className="text-[11px] text-inkFaint mb-1">You invest</div>
                <div className="text-[15px] font-semibold font-display text-ink">{fmtINR(sipInvested)}</div>
              </div>
              <div className="rounded-xl p-3 bg-bg border border-panelBorder text-center">
                <div className="text-[11px] text-inkFaint mb-1">Gains</div>
                <div className="text-[15px] font-semibold font-display text-sage">{fmtINR(sipGains)}</div>
              </div>
              <div className="rounded-xl p-3 bg-amber/10 border border-amber/30 text-center">
                <div className="text-[11px] text-amber mb-1">Total value</div>
                <div className="text-[15px] font-semibold font-display text-amber">{fmtINR(sipResult)}</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MARKET LINKS TAB */}
      {tab === "markets" && (
        <div className="space-y-3">
          <div className="rounded-xl p-4 bg-panel border border-panelBorder mb-2">
            <p className="text-[12.5px] text-inkDim">Curated resources for Indian investors — all free, all reliable.</p>
          </div>
          {INVESTMENT_RESOURCES.map(r => (
            <a key={r.name} href={r.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 p-4 rounded-xl bg-panel border border-panelBorder hover:border-amber/30 transition-colors block">
              <div className="w-9 h-9 rounded-lg bg-amber/10 flex items-center justify-center shrink-0">
                <TrendingUp size={16} className="text-amber" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[13.5px] font-semibold text-ink">{r.name}</div>
                <div className="text-[12px] text-inkFaint">{r.desc}</div>
              </div>
              <ExternalLink size={13} className="text-inkFaint shrink-0" />
            </a>
          ))}
        </div>
      )}

      {/* Add entry modal */}
      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setAdding(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl p-6 bg-panel border border-panelBorder max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display text-ink">New entry</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="flex gap-2 mb-4">
              {["expense", "income"].map(ty => (
                <button key={ty} onClick={() => setForm({ ...form, entry_type: ty })} className={`flex-1 py-2 rounded-xl text-[13px] font-medium capitalize transition-colors ${form.entry_type === ty ? "bg-amber text-bg" : "bg-line text-inkDim"}`}>{ty}</button>
              ))}
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Title</label>
              <input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder={form.entry_type === "income" ? "e.g. Salary, Freelance project" : "e.g. Groceries, Travel expense"} />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3.5">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Amount (₹)</label>
                <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" />
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Date</label>
                <input type="date" value={form.entry_date} onChange={e => setForm({ ...form, entry_date: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" />
              </div>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Category</label>
              <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink">
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="mb-5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Note (optional)</label>
              <input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="Any context for future reference…" />
            </div>
            <button onClick={addEntry} disabled={saving} className="w-full py-2.5 rounded-xl text-[13.5px] font-medium bg-amber text-bg disabled:opacity-60 shadow-sm shadow-amber/20">{saving ? "Saving…" : "Add entry"}</button>
          </div>
        </div>
      )}

      {/* Budget modal */}
      {settingBudget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setSettingBudget(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-sm rounded-2xl p-6 bg-panel border border-panelBorder">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display text-ink">Monthly budget</h3>
              <button onClick={() => setSettingBudget(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <p className="text-[13px] text-inkFaint mb-4">Set your monthly spending limit. You'll see progress and warnings automatically.</p>
            <div className="mb-5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Budget amount (₹)</label>
              <input autoFocus type="number" value={budgetInput} onChange={e => setBudgetInput(e.target.value)} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="e.g. 30000" />
            </div>
            <button onClick={saveBudget} className="w-full py-2.5 rounded-xl text-[13.5px] font-medium bg-amber text-bg shadow-sm shadow-amber/20">Save budget</button>
          </div>
        </div>
      )}
    </main>
  );
}
