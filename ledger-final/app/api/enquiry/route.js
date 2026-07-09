export const runtime = "nodejs";
import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { question } = await req.json();
    if (!question?.trim()) return NextResponse.json({ error: "No question provided." }, { status: 400 });

    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return NextResponse.json({
        answer: "⚠️ AI is not configured yet. Please add ANTHROPIC_API_KEY in your Vercel Environment Variables. Get your key from console.anthropic.com → API Keys.",
        source: "System"
      });
    }

    const prompt = `You are a highly knowledgeable personal assistant for Tarun Maity — an Assistant Project Manager and Sales Support Engineer at SAS Automation Pvt Ltd, working in industrial automation (PLC/SCADA, green hydrogen, pharma, water treatment) based in West Bengal, India.

The user is asking: "${question}"

Answer comprehensively and practically:
- Give a direct answer first (2-3 sentences)
- Detailed explanation with clear numbered points
- If technical: practical examples for industrial automation/engineering
- If sales/business: actionable advice for B2B industrial sales in India  
- If financial: investment insights relevant to Indian markets (NSE/BSE, mutual funds, SIPs)
- End with 2-3 related things worth knowing

Be specific, accurate, and genuinely useful. Never give vague generic answers.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01",
      },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 2000,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    if (data.error) {
      return NextResponse.json({ answer: `API error: ${data.error.message}. Check your ANTHROPIC_API_KEY in Vercel.`, source: "Error" });
    }
    const answer = data.content?.map(b => b.text || "").join("\n") || "Could not get an answer.";
    return NextResponse.json({ answer, source: "Claude AI" });
  } catch (err) {
    return NextResponse.json({ answer: `Network error: ${err.message}`, source: "Error" }, { status: 500 });
  }
}
