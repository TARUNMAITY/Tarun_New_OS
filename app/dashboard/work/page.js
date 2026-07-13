import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import WorkClient from "./WorkClient";

export default async function WorkPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: work } = await supabase.from("work_tasks").select("*").eq("user_id", user.id).order("due_date", { ascending: true });
  return <WorkClient initialWork={work || []} userId={user.id} />;
}
