import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { HeuristicsReport } from "@/lib/types";

const client = new Anthropic();

export async function POST(request: NextRequest) {
  const { url } = await request.json() as { url: string };

  try {
    // Fetch the report data from the heuristics agent
    const res = await fetch(url, { cache: "no-store" });
    if (!res.ok) {
      return NextResponse.json(
        { error: `Heuristics agent returned ${res.status}. Check the URL and report ID.` },
        { status: 400 }
      );
    }

    const raw = await res.text();

    // Use Claude to extract structured issues from whatever the agent returned
    const extraction = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 4000,
      messages: [
        {
          role: "user",
          content: `Extract heuristic issues from this heuristics agent API response and return structured JSON.

The JSON must have this exact shape:
{
  "siteUrl": string | null,
  "desktopScore": number | null,
  "mobileScore": number | null,
  "summary": string,
  "issues": [
    {
      "id": "issue-1",
      "heuristic": string,
      "problem": string,
      "recommendation": string,
      "severity": "Critical" | "High" | "Medium" | "Low",
      "competitorInsight": string | null,
      "location": string | null
    }
  ]
}

Return ONLY valid JSON, no markdown.

API response:
${raw.slice(0, 6000)}`,
        },
      ],
    });

    const text =
      extraction.content[0].type === "text" ? extraction.content[0].text : "";
    const cleaned = text
      .replace(/^```json\s*/i, "")
      .replace(/```\s*$/i, "")
      .trim();
    const report = JSON.parse(cleaned) as HeuristicsReport;

    return NextResponse.json(report);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    return NextResponse.json(
      { error: `Failed to fetch report: ${message}` },
      { status: 500 }
    );
  }
}
