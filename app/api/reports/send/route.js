import { Resend } from "resend";
import { createAdminClient } from "@/lib/supabase-server";
import { NextResponse } from "next/server";

// Call this route (e.g. from a button, or a scheduled Vercel Cron job)
// with { userId, period } in the POST body to email that user a report.
export async function POST(req) {
  try {
    const { userId, period } = await req.json(); // period: "daily" | "weekly" | "monthly" | "yearly"

    const resend = new Resend(process.env.RESEND_API_KEY);
    const supabase = createAdminClient();

    const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).single();
    if (!profile) return NextResponse.json({ error: "User not found" }, { status: 404 });

    // Need the user's email from auth.users via admin API
    const { data: authUser } = await supabase.auth.admin.getUserById(userId);
    const email = authUser?.user?.email;
    if (!email) return NextResponse.json({ error: "Email not found" }, { status: 404 });

    const since = periodStartDate(period);

    const [{ data: expenses }, { data: work }, { data: activities }] = await Promise.all([
      supabase.from("expenses").select("*").eq("user_id", userId).gte("entry_date", since),
      supabase.from("work_tasks").select("*").eq("user_id", userId),
      supabase.from("activities").select("*").eq("user_id", userId).gte("activity_date", since),
    ]);

    const income = (expenses || []).filter((e) => e.entry_type === "income").reduce((a, e) => a + Number(e.amount), 0);
    const spend = (expenses || []).filter((e) => e.entry_type === "expense").reduce((a, e) => a + Number(e.amount), 0);
    const doneActivities = (activities || []).filter((a) => a.status === "Done").length;
    const openWork = (work || []).filter((w) => w.status !== "Done").length;

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; color: #222;">
        <h2 style="margin-bottom: 4px;">Your ${period} report</h2>
        <p style="color: #777; margin-top: 0;">${profile.display_name} · ${new Date().toLocaleDateString()}</p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px;">
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;">Income</td><td style="text-align: right; border-bottom: 1px solid #eee;">₹${income.toLocaleString("en-IN")}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;">Spend</td><td style="text-align: right; border-bottom: 1px solid #eee;">₹${spend.toLocaleString("en-IN")}</td></tr>
          <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;">Activities completed</td><td style="text-align: right; border-bottom: 1px solid #eee;">${doneActivities}</td></tr>
          <tr><td style="padding: 8px 0;">Open work tasks</td><td style="text-align: right;">${openWork}</td></tr>
        </table>
        <p style="color: #999; font-size: 12px; margin-top: 24px;">Sign in to your Ledger account for the full breakdown and to export an Excel file.</p>
      </div>
    `;

    await resend.emails.send({
      from: process.env.REPORTS_FROM_EMAIL,
      to: email,
      subject: `Your ${period} report — Ledger`,
      html,
    });

    return NextResponse.json({ success: true });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

function periodStartDate(period) {
  const d = new Date();
  if (period === "daily") d.setDate(d.getDate() - 1);
  else if (period === "weekly") d.setDate(d.getDate() - 7);
  else if (period === "monthly") d.setMonth(d.getMonth() - 1);
  else d.setFullYear(d.getFullYear() - 1);
  return d.toISOString().slice(0, 10);
}
