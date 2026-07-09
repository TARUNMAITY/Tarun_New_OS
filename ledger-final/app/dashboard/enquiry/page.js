import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import EnquiryClient from "./EnquiryClient";

export default async function EnquiryPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: history } = await supabase
    .from("enquiries")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  return <EnquiryClient initialHistory={history || []} userId={user.id} />;
}
