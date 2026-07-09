import { createClient } from "@/lib/supabase-server";
import { redirect } from "next/navigation";
import SalesClient from "./SalesClient";

export default async function SalesPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: customers, error } = await supabase
    .from("sales_customers")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false });

  if (error) console.error("Sales fetch error:", error);

  return <SalesClient initialCustomers={customers || []} userId={user.id} />;
}
