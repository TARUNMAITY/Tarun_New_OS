import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import ActivitiesClient from "./ActivitiesClient";

export default async function ActivitiesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: activities } = await supabase.from("activities").select("*").eq("user_id", user.id).order("activity_date", { ascending: false });
  return <ActivitiesClient initialActivities={activities || []} userId={user.id} />;
}
