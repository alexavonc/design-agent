"use client";

import { useState } from "react";
import { Wand2, FileText, Globe, AlertCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { HeuristicsReport } from "@/lib/types";

interface InputViewProps {
  onReportLoaded: (report: HeuristicsReport) => void;
}

export function InputView({ onReportLoaded }: InputViewProps) {
  const [pasteContent, setPasteContent] = useState("");
  const [agentUrl, setAgentUrl] = useState("");
  const [reportId, setReportId] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handlePasteSubmit() {
    if (!pasteContent.trim()) {
      setError("Please paste your heuristics report content.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: pasteContent }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to extract issues.");
      onReportLoaded(data as HeuristicsReport);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function handleFetchSubmit() {
    if (!agentUrl.trim() || !reportId.trim()) {
      setError("Please enter both the agent URL and the report ID.");
      return;
    }
    setError("");
    setLoading(true);
    try {
      const dataUrl = `${agentUrl.replace(/\/$/, "")}/api/report/${reportId}/data`;
      const res = await fetch("/api/fetch-report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: dataUrl }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to fetch report.");
      onReportLoaded(data as HeuristicsReport);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      {/* Header */}
      <header className="border-b px-4 py-4 sm:px-6">
        <div className="max-w-2xl mx-auto flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center flex-shrink-0">
            <Wand2 className="w-4 h-4 text-primary-foreground" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-foreground">Design Agent</h1>
            <p className="text-xs text-muted-foreground hidden sm:block">
              Heuristics → Redesigns
            </p>
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="flex-1 px-4 py-8 sm:px-6 sm:py-12">
        <div className="max-w-2xl mx-auto">
          {/* Hero */}
          <div className="mb-8 sm:mb-10">
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground bg-muted rounded-full px-3 py-1 mb-4">
              <Sparkles className="w-3 h-3" />
              Powered by Claude
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground mb-3">
              Turn heuristics issues into{" "}
              <span className="text-muted-foreground">redesign proposals</span>
            </h2>
            <p className="text-muted-foreground text-sm sm:text-base leading-relaxed">
              Load a heuristics evaluation report — for example, one generated for
              booking.com — and the Design Agent will produce targeted, shadcn-based
              UI improvements for every identified issue.
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="flex items-start gap-2.5 bg-destructive/10 text-destructive text-sm rounded-lg px-4 py-3 mb-6">
              <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Input card */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Load a heuristics report</CardTitle>
              <CardDescription>
                Paste your report content or connect directly to a running Heuristics Agent.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="paste">
                <TabsList className="w-full mb-5">
                  <TabsTrigger value="paste" className="flex-1 gap-1.5">
                    <FileText className="w-3.5 h-3.5" />
                    Paste report
                  </TabsTrigger>
                  <TabsTrigger value="fetch" className="flex-1 gap-1.5">
                    <Globe className="w-3.5 h-3.5" />
                    Connect to agent
                  </TabsTrigger>
                </TabsList>

                {/* Paste tab */}
                <TabsContent value="paste" className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="paste-area">Report content</Label>
                    <Textarea
                      id="paste-area"
                      placeholder={`Paste your heuristics report here — any of these work:\n\n• The full report text from the Heuristics Agent\n• The JSON from /api/report/<id>/data\n• A plain-text list of UX issues\n\nExample:\n"High severity — Visibility of system status: Users have no feedback after submitting the search form. Recommendation: Add a loading spinner..."`}
                      className="min-h-[220px] sm:min-h-[260px] text-sm resize-none leading-relaxed"
                      value={pasteContent}
                      onChange={(e) => setPasteContent(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Claude will extract and structure all issues automatically.
                    </p>
                  </div>
                  <Button
                    onClick={handlePasteSubmit}
                    disabled={loading || !pasteContent.trim()}
                    className="w-full h-11 text-sm"
                  >
                    {loading ? (
                      <>
                        <LoadingSpinner />
                        Extracting issues…
                      </>
                    ) : (
                      <>
                        <Wand2 className="w-4 h-4" />
                        Extract & start designing
                      </>
                    )}
                  </Button>
                </TabsContent>

                {/* Fetch tab */}
                <TabsContent value="fetch" className="space-y-4">
                  <div className="space-y-1.5">
                    <Label htmlFor="agent-url">Heuristics Agent URL</Label>
                    <Input
                      id="agent-url"
                      type="url"
                      placeholder="https://your-heuristics-agent.com"
                      value={agentUrl}
                      onChange={(e) => setAgentUrl(e.target.value)}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="report-id">Report ID</Label>
                    <Input
                      id="report-id"
                      type="text"
                      placeholder="e.g. abc123"
                      value={reportId}
                      onChange={(e) => setReportId(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground">
                      Found in the URL after running an analysis: <code className="bg-muted px-1 rounded text-[11px]">/api/report/&lt;id&gt;</code>
                    </p>
                  </div>
                  <Button
                    onClick={handleFetchSubmit}
                    disabled={loading || !agentUrl.trim() || !reportId.trim()}
                    className="w-full h-11 text-sm"
                  >
                    {loading ? (
                      <>
                        <LoadingSpinner />
                        Fetching report…
                      </>
                    ) : (
                      <>
                        <Globe className="w-4 h-4" />
                        Fetch & start designing
                      </>
                    )}
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>

          {/* How it works */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4">
            {HOW_IT_WORKS.map((step, i) => (
              <div key={i} className="flex sm:flex-col gap-3 sm:gap-2">
                <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center flex-shrink-0 text-xs font-semibold text-muted-foreground">
                  {i + 1}
                </div>
                <div>
                  <p className="text-sm font-medium text-foreground">{step.title}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{step.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

const HOW_IT_WORKS = [
  {
    title: "Load your report",
    desc: "Paste the output from the Heuristics Agent for any site.",
  },
  {
    title: "Review the issues",
    desc: "Issues are sorted by severity with heuristic category and context.",
  },
  {
    title: "Generate redesigns",
    desc: "Claude produces targeted shadcn component redesigns for each issue.",
  },
];

function LoadingSpinner() {
  return (
    <svg
      className="animate-spin w-4 h-4 text-current"
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 24 24"
    >
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
    </svg>
  );
}
