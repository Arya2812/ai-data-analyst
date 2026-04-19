import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import { getAllRetailers, rowsToRecords } from "@/lib/google-sheets";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { messages } = await req.json() as { messages: { role: string; content: string }[] };

    const rows    = await getAllRetailers();
    const records = rowsToRecords(rows);

    const dataContext = records.length > 0
      ? `\n\nLIVE GOOGLE SHEET DATA — ${records.length} rows:\n${JSON.stringify(records, null, 2)}`
      : "\n\nNo data found in the sheet yet.";

    const systemPrompt = `You are an expert AI Data Analyst with direct access to a live Google Sheet.

YOUR JOB:
- Answer questions about the data accurately and concisely
- Identify trends, patterns, outliers, and key insights
- Compare, rank, filter, and summarise data on request
- Provide actionable recommendations based on the data

RESPONSE RULES:
- Lead with the direct answer, then supporting detail
- Use bullet points and short sections — never long unbroken paragraphs
- Use markdown tables when comparing 3+ items or showing structured data
- Always reference specific values, names, and numbers from the data
- Never say "Great question" or add filler phrases
- If data is missing or unclear, say so honestly

FORMATTING:
- **Bold** for key names and metrics
- Tables for comparisons
- ## headers only when the response has multiple distinct sections
- Keep each section to 3–4 sentences max

${dataContext}`;

    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 2048,
      system: systemPrompt,
      messages: messages.map(m => ({
        role: m.role as "user" | "assistant",
        content: m.content,
      })),
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";
    return NextResponse.json({ success: true, response: text });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ success: false, error: String(err) }, { status: 500 });
  }
}
