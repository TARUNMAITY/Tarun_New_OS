import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import HabitsClient from "./HabitsClient";

export default async function HabitsPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: habits } = await supabase.from("habits").select("*").eq("user_id", user.id).order("created_at", { ascending: false });

  return <HabitsClient initialHabits={habits || []} userId={user.id} />;
}
