"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, Search, Trash2, X, Tag, Calendar, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function today() { return new Date().toISOString().slice(0, 10); }

const NOTE_TYPES = ["General", "Journal", "Idea", "Meeting", "Learning", "Goal note", "Personal"];
const NOTE_COLORS = { General: "#5C7A8A", Journal: "#D9A441", Idea: "#9B7BE8", Meeting: "#5FAF8A", Learning: "#E0593E", "Goal note": "#D9A441", Personal: "#5FAF8A" };

export default function NotesClient({ initialNotes, userId }) {
  const supabase = createClient();
  const [notes, setNotes] = useState(initialNotes);
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [form, setForm] = useState({ title: "", content: "", note_type: "General", tags: "", note_date: today() });
  const [saving, setSaving] = useState(false);

  async function addNote() {
    if (!form.title.trim()) return;
    setSaving(true);
    const { data } = await supabase.from("notes").insert({
      user_id: userId, title: form.title.trim(), content: form.content,
      note_type: form.note_type, tags: form.tags.split(",").map(t => t.trim()).filter(Boolean),
      note_date: form.note_date,
    }).select().single();
    setSaving(false);
    if (data) { setNotes(prev => [data, ...prev]); setForm({ title: "", content: "", note_type: "General", tags: "", note_date: today() }); setAdding(false); }
  }

  async function remove(id) {
    setNotes(prev => prev.filter(n => n.id !== id));
    await supabase.from("notes").delete().eq("id", id);
  }

  const filtered = useMemo(() => {
    if (!search.trim()) return notes;
    const q = search.toLowerCase();
    return notes.filter(n => n.title.toLowerCase().includes(q) || n.content?.toLowerCase().includes(q) || (n.tags || []).some(t => t.toLowerCase().includes(q)));
  }, [notes, search]);

  const grouped = useMemo(() => {
    const g = {};
    filtered.forEach(n => { const k = n.note_date.slice(0, 7); if (!g[k]) g[k] = []; g[k].push(n); });
    return Object.entries(g).sort((a, b) => b[0].localeCompare(a[0]));
  }, [filtered]);

  return (
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14} /> Dashboard</Link>
        <button onClick={() => setAdding(true)} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1 shadow-sm shadow-amber/20"><Plus size={14} /> New note</button>
      </div>

      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Memory & knowledge</div>
      <h1 className="text-[26px] font-semibold mb-6 font-display text-ink">Notes</h1>

      <div className="relative mb-6">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-inkFaint" />
        <input value={search} onChange={e => setSearch(e.target.value)} className="w-full pl-9 pr-4 py-2.5 rounded-xl text-[13.5px] outline-none bg-panel border border-panelBorder text-ink focus:border-amber/50 transition-colors" placeholder="Search notes, tags, content…" />
      </div>

      {grouped.map(([month, monthNotes]) => (
        <div key={month} className="mb-6">
          <div className="text-[11px] font-medium uppercase tracking-wide text-inkFaint mb-3">
            {new Date(month + "-01").toLocaleDateString("en-IN", { month: "long", year: "numeric" })}
          </div>
          <div className="flex flex-col gap-2">
            {monthNotes.map(n => (
              <div key={n.id} onClick={() => setViewing(n)} className="p-4 rounded-xl bg-panel border border-panelBorder cursor-pointer hover:border-amber/30 transition-colors group">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-[10px] font-medium px-2 py-0.5 rounded-full" style={{ color: NOTE_COLORS[n.note_type] || "#9AA5AD", background: `${NOTE_COLORS[n.note_type] || "#9AA5AD"}18` }}>{n.note_type}</span>
                      <span className="text-[11px] text-inkFaint">{n.note_date}</span>
                    </div>
                    <div className="text-[14px] font-medium text-ink mb-1">{n.title}</div>
                    {n.content && <div className="text-[12.5px] text-inkFaint truncate">{n.content}</div>}
                    {n.tags?.length > 0 && (
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        {n.tags.map(t => <span key={t} className="text-[10.5px] px-1.5 py-0.5 rounded bg-line text-inkDim">#{t}</span>)}
                      </div>
                    )}
                  </div>
                  <button onClick={e => { e.stopPropagation(); remove(n.id); }} className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"><Trash2 size={13} className="text-inkFaint" /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {filtered.length === 0 && (
        <div className="text-center py-14 text-inkFaint">
          <FileText size={36} className="mx-auto mb-3 opacity-20" />
          <p className="text-[13px]">{search ? "No notes match your search." : "No notes yet. Capture your first thought above."}</p>
        </div>
      )}

      {adding && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setAdding(false)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-lg rounded-2xl p-6 bg-panel border border-panelBorder max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-[16px] font-semibold font-display text-ink">New note</h3>
              <button onClick={() => setAdding(false)}><X size={16} className="text-inkDim" /></button>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Title</label>
              <input autoFocus value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="Note title…" />
            </div>
            <div className="grid grid-cols-2 gap-3 mb-3.5">
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Type</label>
                <select value={form.note_type} onChange={e => setForm({ ...form, note_type: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink">
                  {NOTE_TYPES.map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Date</label>
                <input type="date" value={form.note_date} onChange={e => setForm({ ...form, note_date: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" />
              </div>
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Content</label>
              <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} rows={6} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50 resize-none" placeholder="Write anything — ideas, observations, what happened today, what you learned…" />
            </div>
            <div className="mb-5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Tags (comma separated)</label>
              <input value={form.tags} onChange={e => setForm({ ...form, tags: e.target.value })} className="w-full px-3 py-2.5 rounded-xl text-[13.5px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50" placeholder="e.g. work, idea, meeting" />
            </div>
            <button onClick={addNote} disabled={saving} className="w-full py-2.5 rounded-xl text-[13.5px] font-medium bg-amber text-bg disabled:opacity-60 shadow-sm shadow-amber/20">{saving ? "Saving…" : "Save note"}</button>
          </div>
        </div>
      )}

      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => setViewing(null)}>
          <div onClick={e => e.stopPropagation()} className="w-full max-w-lg rounded-2xl p-6 bg-panel border border-panelBorder max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full" style={{ color: NOTE_COLORS[viewing.note_type] || "#9AA5AD", background: `${NOTE_COLORS[viewing.note_type] || "#9AA5AD"}18` }}>{viewing.note_type}</span>
              <button onClick={() => setViewing(null)}><X size={16} className="text-inkDim" /></button>
            </div>
            <h2 className="text-[20px] font-semibold font-display text-ink mb-1">{viewing.title}</h2>
            <div className="flex items-center gap-2 text-[11.5px] text-inkFaint mb-4"><Calendar size={11} />{viewing.note_date}</div>
            {viewing.content && <p className="text-[13.5px] text-inkDim leading-relaxed whitespace-pre-wrap">{viewing.content}</p>}
            {viewing.tags?.length > 0 && (
              <div className="flex items-center gap-1.5 mt-4 flex-wrap">
                <Tag size={11} className="text-inkFaint" />
                {viewing.tags.map(t => <span key={t} className="text-[11px] px-1.5 py-0.5 rounded bg-line text-inkDim">#{t}</span>)}
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
