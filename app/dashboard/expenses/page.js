import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import ExpensesClient from "./ExpensesClient";

export default async function ExpensesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: expenses } = await supabase
    .from("expenses")
    .select("*")
    .eq("user_id", user.id)
    .order("entry_date", { ascending: false });

  return <ExpensesClient initialExpenses={expenses || []} userId={user.id} />;
}
