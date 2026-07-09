export const runtime = "nodejs";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { customers } = await req.json();
    if (!customers || customers.length === 0) {
      return NextResponse.json({ error: "No customer data to analyze." }, { status: 400 });
    }

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ report: "⚠️ AI not configured. Add ANTHROPIC_API_KEY in Vercel Environment Variables to enable AI analysis." });
    }

    const total = customers.length;
    const byStage = {};
    customers.forEach(c => { byStage[c.stage] = (byStage[c.stage] || 0) + 1; });
    const totalValue = customers.reduce((a, c) => a + Number(c.deal_value || 0), 0);
    const won = customers.filter(c => c.stage === "Won").length;

    const prompt = `You are an expert B2B sales analyst for industrial automation products in India. Analyze this sales pipeline and give a comprehensive, actionable report.

PIPELINE SUMMARY:
- Total customers: ${total}
- Pipeline value: ₹${totalValue.toLocaleString("en-IN")}
- Stage breakdown: ${JSON.stringify(byStage)}
- Win rate: ${total > 0 ? Math.round((won / total) * 100) : 0}%

CUSTOMER PROFILES:
${customers.slice(0, 10).map(c => `
• ${c.name} | ${c.company} | ${c.industry}
  Stage: ${c.stage} | Probability: ${c.probability}% | Value: ₹${c.deal_value}
  Interest: ${c.product_interest}
  Pain points: ${c.pain_points}
  Concerns: ${c.concerns}
  Personality: ${c.personality_type}
  Next action: ${c.next_action}
`).join("\n")}

Generate a practical sales intelligence report covering:

1. PIPELINE OVERVIEW — key numbers and health assessment
2. TOP 3 PRIORITY CUSTOMERS — who to focus on this week and why
3. CUSTOMER STRATEGY — for each customer: how to emotionally connect, strongest selling argument, how to handle objections
4. COMPETITOR ANALYSIS — where you're losing and how to counter
5. WINNING PITCH TEMPLATE — based on common patterns in this data
6. 30-DAY ACTION PLAN — specific weekly actions to maximize closures
7. RED FLAGS — customers going cold

Be direct, practical, and specific to industrial automation sales in India.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 4000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    if (data.error) return NextResponse.json({ report: `API error: ${data.error.message}` });
    const report = data.content?.map(b => b.text || "").join("\n") || "Could not generate report.";
    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json({ report: `Error: ${err.message}` }, { status: 500 });
  }
}
