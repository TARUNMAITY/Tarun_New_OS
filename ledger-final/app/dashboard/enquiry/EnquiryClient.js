"use client";
import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Send, Loader2, Search, BookOpen, ExternalLink, Trash2, Clock, Sparkles, History } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

const QUICK_TOPICS = [
  "How to handle price objection in B2B industrial sales?",
  "What is Modbus RTU vs Modbus TCP difference?",
  "How to calculate ROI for automation project proposal?",
  "Best way to approach a pharmaceutical plant manager for PLC automation?",
  "What is SCADA and how does it differ from DCS?",
  "How to write a technical proposal for industrial automation?",
  "Best SIP mutual funds to invest in India 2025?",
  "How to use Feynman technique to learn PLC programming?",
  "How to negotiate with procurement in Indian manufacturing companies?",
  "What questions to ask before an automation sales visit?",
];

export default function EnquiryClient({ initialHistory, userId }) {
  const supabase = createClient();
  const [history, setHistory] = useState(initialHistory);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [currentAnswer, setCurrentAnswer] = useState(null);
  const [tab, setTab] = useState("ask");
  const answerRef = useRef(null);

  useEffect(() => {
    if (currentAnswer && answerRef.current) {
      answerRef.current.scrollIntoView({ behavior: "smooth" });
    }
  }, [currentAnswer]);

  async function ask(q) {
    const query = (q || question).trim();
    if (!query || loading) return;
    setLoading(true);
    setCurrentAnswer(null);
    setQuestion(query);
    setTab("ask");

    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: query }),
      });
      const data = await res.json();
      const answer = data.answer || data.error || "Could not get an answer.";
      const source = data.source || "Claude AI";
      setCurrentAnswer({ question: query, answer, source });

      // Save to Supabase history
      const { data: saved, error } = await supabase
        .from("enquiries")
        .insert({ user_id: userId, question: query, answer, source })
        .select()
        .single();
      if (saved && !error) setHistory(prev => [saved, ...prev]);
    } catch (err) {
      setCurrentAnswer({ question: query, answer: `Network error: ${err.message}. Check your internet connection.`, source: "Error" });
    }
    setLoading(false);
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); ask(); }
  }

  async function deleteHistory(id) {
    setHistory(prev => prev.filter(h => h.id !== id));
    await supabase.from("enquiries").delete().eq("id", id);
  }

  const googleUrl = q => `https://www.google.com/search?q=${encodeURIComponent(q)}`;
  const wikiUrl = q => `https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(q)}`;

  function renderAnswer(text) {
    if (!text) return null;
    return text.split("\n").map((line, i) => {
      if (!line.trim()) return <div key={i} className="h-2" />;
      if (line.startsWith("# ") || line.startsWith("## ")) return <h4 key={i} className="text-[14px] font-semibold text-ink mt-4 mb-1.5">{line.replace(/^#+\s*/, "")}</h4>;
      if (line.startsWith("**") && line.endsWith("**")) return <p key={i} className="text-[13px] font-semibold text-ink mt-2">{line.slice(2, -2)}</p>;
      if (/^\d+\./.test(line.trim())) return <div key={i} className="flex items-start gap-2 text-[13px] text-inkDim mb-1"><span className="text-amber shrink-0 font-medium min-w-[16px]">{line.match(/^\d+/)?.[0]}.</span><span>{line.replace(/^\d+\.\s*/, "")}</span></div>;
      if (line.startsWith("- ") || line.startsWith("• ") || line.startsWith("* ")) return <div key={i} className="flex items-start gap-2 text-[13px] text-inkDim mb-1"><span className="text-amber mt-1 shrink-0">•</span><span>{line.slice(2)}</span></div>;
      return <p key={i} className="text-[13px] text-inkDim leading-relaxed mb-1">{line}</p>;
    });
  }

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14} /> Dashboard</Link>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">AI powered</div>
      <h1 className="text-[26px] font-semibold mb-1 font-display text-ink">My Enquiry Engine</h1>
      <p className="text-[13px] text-inkFaint mb-6">Ask anything — sales, technical, business, finance, or general knowledge. Powered by Claude AI.</p>

      {/* Tabs */}
      <div className="flex gap-1 mb-6 bg-line rounded-xl p-1">
        <button onClick={() => setTab("ask")} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${tab === "ask" ? "bg-panel text-ink shadow-sm" : "text-inkDim"}`}>
          <Sparkles size={13} /> Ask a question
        </button>
        <button onClick={() => setTab("history")} className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-[13px] font-medium transition-colors ${tab === "history" ? "bg-panel text-ink shadow-sm" : "text-inkDim"}`}>
          <History size={13} /> History ({history.length})
        </button>
      </div>

      {tab === "ask" && (
        <>
          {/* Input box */}
          <div className="rounded-2xl p-4 bg-panel border border-panelBorder mb-5">
            <div className="flex items-start gap-3">
              <Sparkles size={18} className="text-amber shrink-0 mt-2" />
              <textarea
                value={question}
                onChange={e => setQuestion(e.target.value)}
                onKeyDown={handleKey}
                rows={3}
                className="flex-1 bg-transparent text-[14px] outline-none text-ink resize-none placeholder:text-inkFaint"
                placeholder="Ask anything… e.g. How do I approach a pharma plant manager for PLC automation sales?"
              />
            </div>
            <div className="flex items-center justify-between mt-3 pt-3 border-t border-panelBorder">
              <div className="flex items-center gap-3">
                <a href={googleUrl(question || "industrial automation india")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[11.5px] text-inkFaint hover:text-inkDim transition-colors">
                  <ExternalLink size={11} /> Google
                </a>
                <a href={wikiUrl(question || "industrial automation")} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1 text-[11.5px] text-inkFaint hover:text-inkDim transition-colors">
                  <BookOpen size={11} /> Wikipedia
                </a>
              </div>
              <button onClick={() => ask()} disabled={loading || !question.trim()} className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg disabled:opacity-50 shadow-sm shadow-amber/20">
                {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                {loading ? "Thinking…" : "Ask"}
              </button>
            </div>
          </div>

          {/* Quick topics */}
          {!currentAnswer && !loading && (
            <div className="mb-6">
              <div className="text-[11.5px] font-medium text-inkFaint uppercase tracking-wide mb-3">Quick topics for you</div>
              <div className="grid gap-1.5">
                {QUICK_TOPICS.map(q => (
                  <button key={q} onClick={() => ask(q)} className="text-left px-3.5 py-2.5 rounded-xl bg-panel border border-panelBorder text-[12.5px] text-inkDim hover:text-ink hover:border-amber/30 transition-colors flex items-center gap-2">
                    <Search size={11} className="text-amber shrink-0" />{q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="flex flex-col items-center py-12 gap-3">
              <Loader2 size={28} className="text-amber animate-spin" />
              <p className="text-[13px] text-inkFaint">Claude AI is thinking…</p>
            </div>
          )}

          {currentAnswer && !loading && (
            <div ref={answerRef} className="rounded-2xl p-6 bg-panel border border-panelBorder">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={14} className="text-amber" />
                <span className="text-[11.5px] font-medium text-amber">{currentAnswer.source}</span>
              </div>
              <h3 className="text-[15px] font-semibold text-ink mb-4 font-display">"{currentAnswer.question}"</h3>
              <div>{renderAnswer(currentAnswer.answer)}</div>
              <div className="mt-5 pt-4 border-t border-panelBorder">
                <div className="text-[11.5px] text-inkFaint mb-2">Also search on:</div>
                <div className="flex gap-2">
                  <a href={googleUrl(currentAnswer.question)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] bg-line text-inkDim hover:text-ink hover:bg-panelBorder transition-colors">
                    <ExternalLink size={11} /> Google
                  </a>
                  <a href={wikiUrl(currentAnswer.question)} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] bg-line text-inkDim hover:text-ink hover:bg-panelBorder transition-colors">
                    <BookOpen size={11} /> Wikipedia
                  </a>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {tab === "history" && (
        <div className="flex flex-col gap-3">
          {history.map(h => (
            <div key={h.id} className="p-4 rounded-xl bg-panel border border-panelBorder group">
              <div className="flex items-start justify-between gap-3 mb-2">
                <button onClick={() => { setCurrentAnswer(h); setTab("ask"); setQuestion(h.question); }} className="text-left flex-1">
                  <div className="text-[13.5px] font-medium text-ink hover:text-amber transition-colors">{h.question}</div>
                </button>
                <button onClick={() => deleteHistory(h.id)} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                  <Trash2 size={13} className="text-inkFaint" />
                </button>
              </div>
              <div className="flex items-center gap-2 text-[11px] text-inkFaint">
                <Clock size={10} />
                {new Date(h.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                <span>·</span><span>{h.source}</span>
              </div>
            </div>
          ))}
          {history.length === 0 && (
            <div className="text-center py-14 text-inkFaint">
              <Search size={36} className="mx-auto mb-3 opacity-20" />
              <p className="text-[13px]">No search history yet. Ask your first question above.</p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
