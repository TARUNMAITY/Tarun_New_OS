import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import NotesClient from "./NotesClient";

export default async function NotesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: notes } = await supabase
    .from("notes")
    .select("*")
    .eq("user_id", user.id)
    .order("note_date", { ascending: false });
  return <NotesClient initialNotes={notes || []} userId={user.id} />;
}
