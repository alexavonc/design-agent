import Anthropic from "@anthropic-ai/sdk";
import { NextRequest } from "next/server";
import type { HeuristicIssue } from "@/lib/types";

const client = new Anthropic();

export async function POST(request: NextRequest) {
  const { issue, siteUrl, competitorInsights } = await request.json() as {
    issue: HeuristicIssue;
    siteUrl?: string;
    competitorInsights?: string;
  };

  const prompt = `You are a senior UI/UX designer and React developer. A heuristics evaluation tool has identified the following UX issue on ${siteUrl || "a website"}.

## Identified Issue

**Heuristic Violated:** ${issue.heuristic}
**Severity:** ${issue.severity}
**Problem:** ${issue.problem}
**Recommendation:** ${issue.recommendation}
${issue.location ? `**Location on page:** ${issue.location}` : ""}
${competitorInsights || issue.competitorInsight ? `**What competitors do better:** ${competitorInsights || issue.competitorInsight}` : ""}

## Your Task

Design a concrete UI improvement that directly addresses this issue. Provide:

1. **Design Rationale** — a short paragraph explaining the design decisions and why this solves the heuristic violation.

2. **React Component** — a self-contained, copy-paste-ready React component using shadcn/ui components (Button, Card, Input, Badge, Progress, Tabs, Label, Textarea, Select, Separator). The component should visually demonstrate the improved UX pattern. Use Tailwind CSS classes for styling. Import from shadcn like: \`import { Button } from "@/components/ui/button"\`.

3. **Key Improvements** — 3-5 bullet points listing the specific UX improvements made.

Format your response EXACTLY like this:

## Design Rationale
[your explanation here]

## React Component
\`\`\`tsx
[complete React component code here]
\`\`\`

## Key Improvements
- [improvement 1]
- [improvement 2]
- [improvement 3]

Keep the component realistic, visually polished, and mobile-friendly. Use realistic placeholder content relevant to ${siteUrl || "the website"}.`;

  const stream = client.messages.stream({
    model: "claude-sonnet-4-6",
    max_tokens: 2000,
    messages: [{ role: "user", content: prompt }],
  });

  const encoder = new TextEncoder();

  const readable = new ReadableStream({
    async start(controller) {
      try {
        for await (const chunk of stream) {
          if (
            chunk.type === "content_block_delta" &&
            chunk.delta.type === "text_delta"
          ) {
            controller.enqueue(encoder.encode(chunk.delta.text));
          }
        }
        controller.close();
      } catch (err) {
        controller.error(err);
      }
    },
  });

  return new Response(readable, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-cache",
      "Transfer-Encoding": "chunked",
    },
  });
}
