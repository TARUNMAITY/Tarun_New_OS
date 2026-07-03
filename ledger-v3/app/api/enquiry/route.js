import { NextResponse } from "next/server";

export async function POST(req) {
  try {
    const { question } = await req.json();
    if (!question?.trim()) return NextResponse.json({ error: "No question provided." }, { status: 400 });

    const prompt = `You are a highly knowledgeable assistant for a sales engineer and project manager working in industrial automation, PLC/SCADA, green hydrogen, pharma, and water treatment industries based in India.

The user is asking: "${question}"

Answer this question comprehensively. Structure your answer clearly with:
- A direct answer first (2-3 sentences)
- Detailed explanation with key points
- If technical: include practical examples relevant to industrial automation or engineering
- If about sales/business: include actionable advice
- If factual: include sources or context where relevant
- End with 2-3 related things they might also want to know

Be accurate, practical, and specific. Avoid vague generic answers.`;

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-6",
        max_tokens: 1500,
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    const answer = data.content?.map(b => b.text || "").join("\n") || "Could not get an answer.";
    return NextResponse.json({ answer, source: "Claude AI" });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
