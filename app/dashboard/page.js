import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import DashboardClient from "./DashboardClient";

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  let stats = { openTasks: 0, dueTodayTasks: 0, netMonth: 0 };

  try {
    const today = new Date().toISOString().slice(0, 10);
    const monthStart = today.slice(0, 7) + "-01";

    const [{ data: work }, { data: expenses }] = await Promise.all([
      supabase.from("work_tasks").select("status, due_date").eq("user_id", user.id),
      supabase.from("expenses").select("amount, entry_type, entry_date").eq("user_id", user.id).gte("entry_date", monthStart),
    ]);

    const openTasks = (work || []).filter(w => w.status !== "Done").length;
    const dueTodayTasks = (work || []).filter(w => w.status !== "Done" && w.due_date === today).length;
    const income = (expenses || []).filter(e => e.entry_type === "income").reduce((a, e) => a + Number(e.amount), 0);
    const spend = (expenses || []).filter(e => e.entry_type === "expense").reduce((a, e) => a + Number(e.amount), 0);

    stats = { openTasks, dueTodayTasks, netMonth: income - spend };
  } catch (e) {
    console.error("Stats error:", e);
  }

  return <DashboardClient profile={profile} stats={stats} />;
}