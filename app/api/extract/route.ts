import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import type { HeuristicsReport } from "@/lib/types";

const client = new Anthropic();

export async function POST(request: NextRequest) {
  const { content } = await request.json() as { content: string };

  const prompt = `You are a UX analysis tool. Extract structured heuristic issues from the following heuristics evaluation report content.

The content may be:
- A JSON object from a heuristics agent API
- Plain text narrative describing UX issues
- HTML report content
- A mix of the above

Extract all identified UX issues and return them as a JSON object with this EXACT structure:

{
  "siteUrl": "the website URL being evaluated (if found, otherwise null)",
  "desktopScore": number between 0-10 or null,
  "mobileScore": number between 0-10 or null,
  "summary": "one sentence summary of the main findings",
  "issues": [
    {
      "id": "unique string like issue-1, issue-2...",
      "heuristic": "which of Nielsen's 10 heuristics is violated",
      "problem": "specific description of the UX problem",
      "recommendation": "specific actionable recommendation",
      "severity": "Critical" | "High" | "Medium" | "Low",
      "competitorInsight": "what competitors do better in this area (if mentioned)",
      "location": "where on the page this issue occurs (if mentioned)"
    }
  ]
}

If the content is already structured JSON, parse it into this format.
If the content is narrative text, extract as many distinct issues as you can find.

Return ONLY valid JSON, no markdown, no explanation.

Content to analyse:
${content.slice(0, 8000)}`;

  try {
    const response = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4000,
      messages: [{ role: "user", content: prompt }],
    });

    const text = response.content[0].type === "text" ? response.content[0].text : "";

    // Strip any accidental markdown code fences
    const cleaned = text.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();
    const report = JSON.parse(cleaned) as HeuristicsReport;

    return NextResponse.json(report);
  } catch (err) {
    return NextResponse.json(
      { error: "Failed to extract issues. Please check the pasted content." },
      { status: 400 }
    );
  }
}
