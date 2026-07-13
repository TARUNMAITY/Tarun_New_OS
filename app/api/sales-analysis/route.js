import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { customer, interactions } = await req.json();

    const prompt = `You are an expert sales coach and business analyst with 20+ years of experience in B2B sales across industrial automation, engineering services, and technical products.

Analyze this customer/prospect data and produce a comprehensive sales intelligence report:

CUSTOMER PROFILE:
- Company: ${customer.company_name}
- Contact: ${customer.contact_name} (${customer.designation})
- Industry: ${customer.industry}
- Company size: ${customer.company_size}
- Location: ${customer.location}
- Source: ${customer.source}

INTELLIGENCE GATHERED:
- Pain points: ${customer.pain_points || "Not recorded"}
- Current solution they use: ${customer.current_solution || "Not recorded"}
- Budget range: ${customer.budget_range || "Not recorded"}
- Decision timeline: ${customer.decision_timeline || "Not recorded"}
- Decision makers involved: ${customer.decision_makers || "Not recorded"}
- Key requirements: ${customer.key_requirements || "Not recorded"}
- Nice-to-have: ${customer.nice_to_have || "Not recorded"}
- Objections raised: ${customer.objections || "None recorded"}
- Emotional triggers: ${customer.emotional_triggers || "Not recorded"}
- Communication style: ${customer.communication_style || "Not recorded"}
- Competitor context: ${customer.competitor_context || "Not recorded"}

MY PROPOSED APPROACH:
- Product/service fit: ${customer.product_fit || "Not recorded"}
- Value proposition drafted: ${customer.proposed_value || "Not recorded"}

INTERACTION HISTORY (${interactions.length} touchpoints):
${interactions.map(i => `- ${i.interaction_date} [${i.interaction_type}]: ${i.notes} | Outcome: ${i.outcome} | Next: ${i.next_action}`).join("\n") || "No interactions logged yet"}

CURRENT STATUS:
- Stage: ${customer.outcome}
- Relationship score: ${customer.relationship_score}/10
- Priority: ${customer.priority}
- Proposal sent: ${customer.proposal_sent ? "Yes, value: ₹" + customer.proposal_value : "Not yet"}

Please produce a structured sales intelligence report with these sections:

1. CUSTOMER SNAPSHOT — Who they are, what they really need, their buying personality
2. OPPORTUNITY ASSESSMENT — Strength of opportunity, deal probability %, key risk factors
3. EMOTIONAL CONNECT STRATEGY — How to emotionally connect with this specific customer based on their profile
4. OBJECTION HANDLING GUIDE — For each objection they raised, the exact counter-approach
5. WINNING PITCH STRUCTURE — Step-by-step how to present your product/service to THIS customer specifically
6. SMART FOLLOW-UP PLAN — Exact next 3 actions with timing and messaging approach
7. RED FLAGS — Things to watch out for that could kill this deal
8. CLOSING STRATEGY — When and how to ask for the order based on their profile

Be specific, practical, and actionable. Write as if you're briefing the salesperson before their next customer meeting.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": process.env.ANTHROPIC_API_KEY || "",
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    const analysis = data.content?.[0]?.text || "Analysis could not be generated. Please check your API key.";

    return NextResponse.json({ analysis });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
