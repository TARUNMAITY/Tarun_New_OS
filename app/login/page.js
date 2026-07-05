"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

export default function LoginPage() {
  const router = useRouter();
  const supabase = createClient();
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: form.email.trim(),
      password: form.password,
    });
    setLoading(false);
    if (error) {
      setError("Email or password doesn't match our records.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center px-5">
      <div className="w-full max-w-sm">
        <div className="flex items-center gap-2.5 mb-8 justify-center">
          <div className="w-7 h-7 rounded-md flex items-center justify-center bg-amber">
            <div className="w-2 h-2 rounded-full bg-bg" />
          </div>
          <span className="text-[17px] font-semibold font-display">Ledger</span>
        </div>

        <div className="rounded-xl p-6 bg-panel border border-panelBorder">
          <h1 className="text-[19px] font-semibold mb-1 font-display">Sign in</h1>
          <p className="text-[12.5px] mb-5 text-inkFaint">Your habits, work, and expenses — one place.</p>

          <form onSubmit={handleLogin}>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Email</label>
              <input
                type="email"
                required
                autoFocus
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder text-ink"
                placeholder="you@example.com"
              />
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Password</label>
              <div className="relative">
                <input
                  type={showPw ? "text" : "password"}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder text-ink"
                  placeholder="Password"
                />
                <button type="button" onClick={() => setShowPw((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2">
                  {showPw ? <EyeOff size={15} className="text-inkFaint" /> : <Eye size={15} className="text-inkFaint" />}
                </button>
              </div>
            </div>

            {error && (
              <div className="flex items-center gap-2 mb-3.5 text-[12px] text-rust">
                <AlertCircle size={13} /> {error}
              </div>
            )}

            <button type="submit" disabled={loading} className="w-full mt-1 px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg disabled:opacity-60">
              {loading ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <Link href="/signup" className="block w-full mt-3 text-[12.5px] text-center text-inkDim">
            New here? Create an account
          </Link>
        </div>
      </div>
    </div>
  );
}
