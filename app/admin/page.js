import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import AdminClient from "./AdminClient";

export default async function AdminPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();
  if (!profile || profile.role !== "admin") redirect("/dashboard");

  const { data: profiles } = await supabase.from("profiles").select("*");
  const { data: allWork } = await supabase.from("work_tasks").select("*");
  const { data: allExpenses } = await supabase.from("expenses").select("*");
  const { data: allHabits } = await supabase.from("habits").select("*");
  const { data: allActivities } = await supabase.from("activities").select("*");
  const { data: allGoals } = await supabase.from("goals").select("*");

  return (
    <AdminClient
      profiles={profiles || []}
      currentUserId={user.id}
      allWork={allWork || []}
      allExpenses={allExpenses || []}
      allHabits={allHabits || []}
      allActivities={allActivities || []}
      allGoals={allGoals || []}
    />
  );
}
