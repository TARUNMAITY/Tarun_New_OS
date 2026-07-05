"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

export default function SignupPage() {
  const router = useRouter();
  const supabase = createClient();
  const [showPw, setShowPw] = useState(false);
  const [form, setForm] = useState({ name: "", username: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSignup(e) {
    e.preventDefault();
    setError("");

    if (form.password.length < 6) {
      setError("Password should be at least 6 characters.");
      return;
    }

    setLoading(true);

    const { data, error: signUpError } = await supabase.auth.signUp({
      email: form.email.trim(),
      password: form.password,
    });

    if (signUpError) {
      setLoading(false);
      setError(signUpError.message.includes("already registered") ? "An account with this email already exists." : signUpError.message);
      return;
    }

    if (data.user) {
      const { error: profileError } = await supabase.from("profiles").insert({
        id: data.user.id,
        username: form.username.trim(),
        display_name: form.name.trim() || form.username.trim(),
        role: "member",
      });
      if (profileError) {
        setLoading(false);
        setError("That username may already be taken. Try another.");
        return;
      }
    }

    setLoading(false);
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
          <h1 className="text-[19px] font-semibold mb-1 font-display">Create an account</h1>
          <p className="text-[12.5px] mb-5 text-inkFaint">New local accounts join as standard members.</p>

          <form onSubmit={handleSignup}>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Display name</label>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" placeholder="e.g. Priya Sharma" />
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Username</label>
              <input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" placeholder="Username" />
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Email</label>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" placeholder="you@example.com" />
            </div>
            <div className="mb-3.5">
              <label className="block text-[11.5px] mb-1.5 font-medium text-inkDim">Password</label>
              <div className="relative">
                <input type={showPw ? "text" : "password"} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-lg text-[13.5px] outline-none bg-bg border border-panelBorder text-ink" placeholder="At least 6 characters" />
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
              {loading ? "Creating account…" : "Create account"}
            </button>
          </form>

          <Link href="/login" className="block w-full mt-3 text-[12.5px] text-center text-inkDim">
            Already have an account? Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
