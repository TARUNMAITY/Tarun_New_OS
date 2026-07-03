import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function POST(req) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { customerId } = await req.json();

    const { data: customer } = await supabase
      .from("sales_customers")
      .select("*")
      .eq("id", customerId)
      .eq("user_id", user.id)
      .single();

    if (!customer) return NextResponse.json({ error: "Customer not found" }, { status: 404 });

    const prompt = `You are an expert B2B sales strategist and business analyst. Analyse this customer profile and provide a complete, actionable sales intelligence report.

CUSTOMER PROFILE:
Company: ${customer.company_name}
Contact: ${customer.contact_name} (${customer.designation})
Industry: ${customer.industry}
Company Size: ${customer.company_size}
Location: ${customer.location}
Lead Source: ${customer.lead_source}

NEEDS & PAIN POINTS:
Primary Requirement: ${customer.primary_requirement}
Secondary Requirements: ${customer.secondary_requirements}
Pain Points: ${customer.pain_points}
Current Solution: ${customer.current_solution}
Technical Specs Required: ${customer.technical_specs}

BUYING SIGNALS:
Budget Range: ${customer.budget_range}
Decision Timeline: ${customer.decision_timeline}
Decision Maker: ${customer.decision_maker}
Influencers: ${customer.influencers}
Competitors Considered: ${customer.competitors_considered}

RELATIONSHIP PROFILE:
Communication Style: ${customer.communication_style}
Key Motivators: ${customer.key_motivators}
Concerns/Objections: ${customer.concerns_objections}
Personal Notes: ${customer.personal_notes}

CURRENT STATUS:
Sale Status: ${customer.sale_status}
Products Proposed: ${customer.products_proposed}
Proposal Value: ₹${customer.proposal_value}
Proposal Status: ${customer.proposal_status}

Generate a structured report with these exact sections:

## 1. CUSTOMER SUMMARY
Brief 3-4 line profile of who this customer is and where they are in the buying journey.

## 2. LEAD QUALITY SCORE
Score this lead 1-10 with clear reasoning. What makes them hot or cold?

## 3. PAIN POINT ANALYSIS
Deep analysis of their pain points. What is the real underlying problem they're trying to solve?

## 4. HOW TO APPROACH THEM
Specific approach strategy based on their communication style and motivators. What tone, what language, what channel.

## 5. HOW TO SELL TO THEM
Step-by-step selling strategy tailored to THIS customer. Include emotional triggers, logical arguments, and timing.

## 6. OBJECTION HANDLING
For each concern/objection listed, give a specific counter-response to use.

## 7. PROPOSAL STRATEGY
How to structure the proposal for maximum impact. What to emphasise, what to avoid, pricing strategy.

## 8. COMPETITIVE POSITIONING
How to position against the competitors they're considering.

## 9. EMOTIONAL CONNECTION STRATEGY
How to build genuine rapport and trust with this specific person. What matters to them personally.

## 10. NEXT BEST ACTION
The single most important thing to do in the next 48 hours to move this deal forward.

## 11. RISK FACTORS
What could kill this deal and how to mitigate each risk.

## 12. REVENUE FORECAST
Realistic probability of closing, expected timeline, and recommended deal value strategy.

Be specific, practical, and direct. No generic advice — everything must be tailored to THIS customer's data.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    const report = data.content?.[0]?.text || "Analysis failed. Please try again.";

    return NextResponse.json({ report, customer });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
