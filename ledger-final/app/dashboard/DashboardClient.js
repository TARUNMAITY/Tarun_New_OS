"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Repeat, CheckSquare, Wallet, Briefcase, Target, LogOut, Shield, ChevronRight, FileText, Wind, Droplets, TrendingUp, TrendingDown, Users, Search, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

const modules = [
  { key: "habits", label: "Habits", icon: Repeat, desc: "Streaks & daily consistency", color: "#D9A441" },
  { key: "activities", label: "Daily Activities", icon: CheckSquare, desc: "APM execution planner", color: "#5FAF8A" },
  { key: "expenses", label: "Smart Finance", icon: Wallet, desc: "Budget, investment & wealth", color: "#5C7A8A" },
  { key: "work", label: "Professional Work", icon: Briefcase, desc: "APM task & project execution", color: "#E0593E" },
  { key: "goals", label: "Goals & Learning", icon: Target, desc: "SMART goals + Feynman system", color: "#9B7BE8" },
  { key: "notes", label: "Notes & Memory", icon: FileText, desc: "Ideas, logs & journal", color: "#D9A441" },
  { key: "sales", label: "Sales Intelligence", icon: Users, desc: "Pipeline, customers & AI analysis", color: "#5FAF8A" },
  { key: "enquiry", label: "My Enquiry Engine", icon: Search, desc: "Ask anything — AI powered", color: "#9B7BE8" },
];

function greeting(name) {
  const h = new Date().getHours();
  const firstName = (name || "there").split(" ")[0];
  if (h < 12) return `Good morning, ${firstName} 🌅`;
  if (h < 17) return `Good afternoon, ${firstName} ☀️`;
  if (h < 21) return `Good evening, ${firstName} 🌆`;
  return `Good night, ${firstName} 🌙`;
}

function getDayInsight() {
  const day = new Date().getDay();
  const insights = {
    0: "Sunday — plan your week ahead with clear priorities.",
    1: "Monday — set your top 3 goals for the week.",
    2: "Tuesday — deep work day, minimize distractions.",
    3: "Wednesday — mid-week check: are you on track?",
    4: "Thursday — close open loops before the weekend.",
    5: "Friday — review, reflect, and wrap up deliverables.",
    6: "Saturday — recharge and invest in learning.",
  };
  return insights[day];
}

export default function DashboardClient({ profile, stats }) {
  const router = useRouter();
  const supabase = createClient();
  const [weather, setWeather] = useState(null);
  const [weatherError, setWeatherError] = useState(false);
  const isAdmin = profile?.role === "admin";

  useEffect(() => {
    fetch("/api/weather")
      .then(r => r.json())
      .then(data => {
        if (data.temp !== undefined) setWeather(data);
        else setWeatherError(true);
      })
      .catch(() => setWeatherError(true));
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  const now = new Date();
  const dateStr = now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  const displayName = profile?.display_name || profile?.username || "User";

  return (
    <div className="min-h-screen w-full bg-bg">
      {/* Header */}
      <header className="sticky top-0 z-30 flex items-center justify-between px-6 py-3.5 border-b border-panelBorder bg-bg/90 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-amber shadow-sm shadow-amber/30">
            <div className="w-2 h-2 rounded-full bg-bg" />
          </div>
          <div>
            <span className="text-[15px] font-semibold font-display text-ink">{displayName}</span>
            <span className="text-[11px] text-inkFaint ml-2">Personal Console</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {isAdmin && (
            <Link href="/admin" className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-medium bg-amber/10 text-amber border border-amber/20">
              <Shield size={12} /> Admin
            </Link>
          )}
          <button onClick={handleLogout} className="p-1.5 rounded-lg hover:bg-white/5 transition-colors">
            <LogOut size={15} className="text-inkFaint" />
          </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8">
        {/* Hero greeting */}
        <div className="mb-2">
          <h1 className="text-[28px] font-semibold font-display text-ink leading-tight">{greeting(displayName)}</h1>
          <p className="text-[13px] text-inkFaint mt-0.5">{dateStr}</p>
          <p className="text-[12.5px] text-amber mt-1">💡 {getDayInsight()}</p>
        </div>

        {/* KPI + Weather strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6 mb-8">
          {/* Weather */}
          <div className="col-span-2 rounded-xl p-4 bg-panel border border-panelBorder flex items-center gap-4">
            {weather ? (
              <>
                <div className="text-[40px] leading-none">{weather.emoji}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-[22px] font-semibold font-display text-ink">
                    {weather.temp}°C <span className="text-[14px] font-normal text-inkDim">{weather.condition}</span>
                  </div>
                  <div className="text-[12px] text-inkFaint">{weather.city}{weather.region ? `, ${weather.region}` : ""}</div>
                  <div className="flex items-center gap-3 mt-1 text-[11.5px] text-inkFaint">
                    <span className="flex items-center gap-1"><Droplets size={11} />{weather.humidity}% humidity</span>
                    <span className="flex items-center gap-1"><Wind size={11} />{weather.wind} km/h</span>
                  </div>
                </div>
              </>
            ) : weatherError ? (
              <div className="flex items-center gap-2 text-[12.5px] text-inkFaint">
                <AlertCircle size={14} className="text-amber" />
                Weather unavailable — check your connection
              </div>
            ) : (
              <div className="text-[13px] text-inkFaint animate-pulse">Loading weather…</div>
            )}
          </div>

          {/* Open tasks */}
          <div className="rounded-xl p-4 bg-panel border border-panelBorder">
            <div className="text-[11px] uppercase tracking-wide text-inkFaint mb-1">Open tasks</div>
            <div className="text-[26px] font-semibold font-display text-ink">{stats?.openTasks ?? 0}</div>
            <div className="text-[11.5px] text-inkFaint">{stats?.dueTodayTasks ?? 0} due today</div>
          </div>

          {/* Monthly net */}
          <div className="rounded-xl p-4 bg-panel border border-panelBorder">
            <div className="text-[11px] uppercase tracking-wide text-inkFaint mb-1">This month</div>
            <div className="text-[20px] font-semibold font-display" style={{ color: (stats?.netMonth ?? 0) >= 0 ? "#5FAF8A" : "#E0593E" }}>
              {(stats?.netMonth ?? 0) >= 0 ? "+" : ""}₹{Math.abs(stats?.netMonth ?? 0).toLocaleString("en-IN")}
            </div>
            <div className="flex items-center gap-1 text-[11px] text-inkFaint">
              {(stats?.netMonth ?? 0) >= 0 ? <TrendingUp size={11} className="text-sage" /> : <TrendingDown size={11} className="text-rust" />}
              Net balance
            </div>
          </div>
        </div>

        {/* Module grid */}
        <h2 className="text-[13px] font-medium text-inkFaint uppercase tracking-wide mb-4">Your modules</h2>
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-3.5">
          {modules.map(m => (
            <Link key={m.key} href={`/dashboard/${m.key}`}
              className="group p-5 rounded-xl bg-panel border border-panelBorder hover:border-amber/30 hover:-translate-y-0.5 transition-all duration-200 block">
              <div className="w-9 h-9 rounded-lg flex items-center justify-center mb-3" style={{ background: `${m.color}18` }}>
                <m.icon size={18} style={{ color: m.color }} strokeWidth={1.75} />
              </div>
              <div className="text-[14.5px] font-semibold text-ink mb-0.5">{m.label}</div>
              <div className="text-[12px] text-inkFaint mb-3">{m.desc}</div>
              <div className="flex items-center gap-1 text-[11.5px] text-inkDim group-hover:text-amber transition-colors">
                Open <ChevronRight size={12} />
              </div>
            </Link>
          ))}
        </div>
      </main>
    </div>
  );
}
