"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Send, Search, Bookmark, Trash2, ExternalLink, Loader2, Sparkles, Clock } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

const CATEGORIES = ["General", "Technical", "Sales", "Business", "Finance", "Engineering", "Legal", "Health", "Education", "Other"];
const QUICK = [
  "How to handle price objection in B2B sales?",
  "What is PLC and how does it work?",
  "How to write a professional proposal?",
  "What is Modbus TCP communication?",
  "How to calculate ROI for a customer?",
  "Best practices for cold calling in India",
  "What is SCADA system?",
  "How to identify the decision maker in a company?",
];

export default function EnquiryClient({ initialHistory, userId }) {
  const supabase = createClient();
  const [question, setQuestion] = useState("");
  const [category, setCategory] = useState("General");
  const [loading, setLoading] = useState(false);
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState(initialHistory);
  const [tab, setTab] = useState("ask"); // ask | history
  const [error, setError] = useState("");
  const answerRef = useRef(null);

  useEffect(() => {
    if (current && answerRef.current) answerRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [current]);

  async function ask(q) {
    const qText = (q || question).trim();
    if (!qText) return;
    setError("");
    setLoading(true);
    setCurrent(null);
    setQuestion(qText);

    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: qText, category }),
      });
      const data = await res.json();
      if (data.error) { setError(data.error); setLoading(false); return; }

      const entry = { id: Math.random().toString(36).slice(2), question: qText, answer: data.answer, source: "claude", category, created_at: new Date().toISOString(), saved: false };
      setCurrent(entry);

      // Save to database
      const { data: saved } = await supabase.from("enquiries").insert({ user_id: userId, question: qText, answer: data.answer, source: "claude", category }).select().single();
      if (saved) { setHistory(prev => [saved, ...prev]); setCurrent(saved); }
    } catch { setError("Could not get an answer. Check your connection."); }
    setLoading(false);
  }

  async function toggleSave(entry) {
    const newSaved = !entry.saved;
    setHistory(prev => prev.map(h => h.id === entry.id ? { ...h, saved: newSaved } : h));
    if (current?.id === entry.id) setCurrent(prev => ({ ...prev, saved: newSaved }));
    await supabase.from("enquiries").update({ saved: newSaved }).eq("id", entry.id);
  }

  async function deleteEntry(id) {
    setHistory(prev => prev.filter(h => h.id !== id));
    if (current?.id === id) setCurrent(null);
    await supabase.from("enquiries").delete().eq("id", id);
  }

  function openWeb(q) {
    window.open(`https://www.google.com/search?q=${encodeURIComponent(q)}`, "_blank");
  }
  function openWiki(q) {
    window.open(`https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`, "_blank");
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14} /> Dashboard</Link>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">AI-powered</div>
      <h1 className="text-[26px] font-semibold mb-2 font-display text-ink">My Enquiry</h1>
      <p className="text-[13px] text-inkFaint mb-6">Ask anything — technical, sales, business, or general. Powered by Claude AI with web search capability.</p>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-panel rounded-xl p-1 border border-panelBorder">
        {[["ask", "Ask a question", Sparkles], ["history", "My history", Clock]].map(([key, label, Icon]) => (
          <button key={key} onClick={() => setTab(key)} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${tab === key ? "bg-amber text-bg" : "text-inkDim hover:text-ink"}`}>
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {tab === "ask" && (
        <>
          {/* Search box */}
          <div className="rounded-2xl p-5 bg-panel border border-panelBorder mb-5">
            <div className="mb-3">
              <select value={category} onChange={e => setCategory(e.target.value)} className="px-3 py-1.5 rounded-lg text-[12px] outline-none bg-bg border border-panelBorder text-inkDim mb-3">
                {CATEGORIES.map(c => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div className="relative">
              <textarea
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); } }}
                rows={3}
                className="w-full px-4 py-3 pr-12 rounded-xl text-[14px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50 transition-colors resize-none"
                placeholder="Ask anything… e.g. How to handle a customer who says your price is too high?"
              />
              <button onClick={() => ask()} disabled={loading || !question.trim()} className="absolute right-3 bottom-3 w-8 h-8 rounded-lg flex items-center justify-center bg-amber text-bg disabled:opacity-40 transition-opacity shadow-sm shadow-amber/20">
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
              </button>
            </div>
            {question.trim() && (
              <div className="flex gap-2 mt-2">
                <button onClick={() => openWeb(question)} className="flex items-center gap-1 text-[11.5px] text-inkFaint hover:text-inkDim transition-colors"><ExternalLink size={11} /> Search Google</button>
                <button onClick={() => openWiki(question)} className="flex items-center gap-1 text-[11.5px] text-inkFaint hover:text-inkDim transition-colors"><ExternalLink size={11} /> Search Wikipedia</button>
              </div>
            )}
          </div>

          {/* Quick questions */}
          {!current && !loading && (
            <div className="mb-6">
              <div className="text-[11.5px] font-medium text-inkFaint mb-3 uppercase tracking-wide">Quick questions for sales engineers</div>
              <div className="flex flex-wrap gap-2">
                {QUICK.map(q => (
                  <button key={q} onClick={() => ask(q)} className="px-3 py-1.5 rounded-lg text-[12px] bg-panel border border-panelBorder text-inkDim hover:border-amber/30 hover:text-ink transition-colors text-left">
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="flex flex-col items-center py-12 gap-3">
              <Loader2 size={28} className="text-amber animate-spin" />
              <p className="text-[13px] text-inkDim">Getting the best answer for you…</p>
            </div>
          )}

          {/* Error */}
          {error && (
            <div className="px-4 py-3 rounded-xl bg-rust/10 border border-rust/20 text-rust text-[13px] mb-5">{error}</div>
          )}

          {/* Answer */}
          {current && !loading && (
            <div ref={answerRef} className="rounded-2xl bg-panel border border-panelBorder overflow-hidden">
              <div className="px-5 py-4 border-b border-panelBorder flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1"><Sparkles size={13} className="text-amber" /><span className="text-[11px] text-amber font-medium uppercase tracking-wide">Claude AI</span></div>
                  <p className="text-[13.5px] font-medium text-ink">{current.question}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button onClick={() => openWeb(current.question)} title="Search Google" className="p-1.5 rounded-lg hover:bg-line transition-colors"><ExternalLink size={13} className="text-inkFaint" /></button>
                  <button onClick={() => toggleSave(current)} className={`p-1.5 rounded-lg transition-colors ${current.saved ? "text-amber" : "text-inkFaint hover:text-inkDim"}`}><Bookmark size={13} fill={current.saved ? "currentColor" : "none"} /></button>
                </div>
              </div>
              <div className="px-5 py-5">
                {current.answer.split("\n").map((line, i) => {
                  if (line.startsWith("## ")) return <h2 key={i} className="text-[14px] font-semibold text-amber mt-4 mb-2 first:mt-0">{line.replace("## ", "")}</h2>;
                  if (line.startsWith("# ")) return <h1 key={i} className="text-[16px] font-semibold text-ink mt-3 mb-2">{line.replace("# ", "")}</h1>;
                  if (line.startsWith("**") && line.endsWith("**")) return <p key={i} className="text-[13.5px] font-semibold text-ink mb-1">{line.replace(/\*\*/g, "")}</p>;
                  if (line.startsWith("- ") || line.startsWith("• ")) return <div key={i} className="flex items-start gap-2 text-[13px] text-inkDim mb-1.5"><span className="text-amber mt-1.5 shrink-0 text-xs">•</span><span>{line.replace(/^[-•]\s/, "")}</span></div>;
                  if (line.match(/^\d+\./)) return <div key={i} className="flex items-start gap-2 text-[13px] text-inkDim mb-1.5"><span className="text-amber shrink-0 font-medium min-w-4">{line.match(/^\d+/)?.[0]}.</span><span>{line.replace(/^\d+\.\s*/, "")}</span></div>;
                  if (line.trim() === "") return <div key={i} className="h-2" />;
                  return <p key={i} className="text-[13px] text-inkDim leading-relaxed mb-1">{line}</p>;
                })}
              </div>
              <div className="px-5 py-3 border-t border-panelBorder flex gap-3">
                <button onClick={() => openWeb(current.question)} className="flex items-center gap-1.5 text-[12px] text-inkFaint hover:text-inkDim transition-colors"><ExternalLink size={12} /> View on Google</button>
                <button onClick={() => openWiki(current.question)} className="flex items-center gap-1.5 text-[12px] text-inkFaint hover:text-inkDim transition-colors"><ExternalLink size={12} /> View on Wikipedia</button>
              </div>
            </div>
          )}
        </>
      )}

      {tab === "history" && (
        <div className="flex flex-col gap-2">
          {history.length === 0 && (
            <div className="text-center py-14 text-inkFaint">
              <Search size={36} className="mx-auto mb-3 opacity-20" />
              <p className="text-[13px]">No enquiries yet. Ask your first question above.</p>
            </div>
          )}
          {history.map(h => (
            <div key={h.id} className="rounded-xl p-4 bg-panel border border-panelBorder group">
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0 cursor-pointer" onClick={() => { setCurrent(h); setTab("ask"); setQuestion(h.question); }}>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-line text-inkFaint">{h.category}</span>
                    <span className="text-[11px] text-inkFaint">{new Date(h.created_at).toLocaleDateString("en-IN")}</span>
                    {h.saved && <Bookmark size={11} className="text-amber" fill="currentColor" />}
                  </div>
                  <p className="text-[13px] text-ink font-medium truncate">{h.question}</p>
                  <p className="text-[12px] text-inkFaint truncate mt-0.5">{h.answer.slice(0, 100)}…</p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => toggleSave(h)} className={`p-1.5 rounded-lg ${h.saved ? "text-amber" : "text-inkFaint"}`}><Bookmark size={13} fill={h.saved ? "currentColor" : "none"} /></button>
                  <button onClick={() => deleteEntry(h.id)}><Trash2 size={13} className="text-inkFaint" /></button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
