"use client";

import { useState, useMemo } from "react";
import {
  ArrowLeft,
  Wand2,
  ChevronDown,
  ChevronUp,
  Monitor,
  Smartphone,
  Filter,
  Sparkles,
  Code2,
  Copy,
  Check,
  AlertTriangle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ScrollArea } from "@/components/ui/scroll-area";
import type { HeuristicsReport, HeuristicIssue, Severity } from "@/lib/types";

const SEVERITY_ORDER: Record<Severity, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const SEVERITY_VARIANT: Record<Severity, "critical" | "high" | "medium" | "low"> = {
  Critical: "critical",
  High: "high",
  Medium: "medium",
  Low: "low",
};

interface ReportViewProps {
  report: HeuristicsReport;
  onBack: () => void;
}

export function ReportView({ report, onBack }: ReportViewProps) {
  const [severityFilter, setSeverityFilter] = useState<string>("all");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [generatingId, setGeneratingId] = useState<string | null>(null);
  const [designs, setDesigns] = useState<Record<string, string>>({});
  const [activeTab, setActiveTab] = useState<Record<string, "rationale" | "code" | "improvements">>({});

  const counts = useMemo(() => {
    const c = { Critical: 0, High: 0, Medium: 0, Low: 0 };
    report.issues.forEach((i) => { c[i.severity] = (c[i.severity] || 0) + 1; });
    return c;
  }, [report.issues]);

  const filteredIssues = useMemo(() => {
    const sorted = [...report.issues].sort(
      (a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]
    );
    if (severityFilter === "all") return sorted;
    return sorted.filter((i) => i.severity === severityFilter);
  }, [report.issues, severityFilter]);

  async function generateDesign(issue: HeuristicIssue) {
    setGeneratingId(issue.id);
    setExpandedId(issue.id);
    setActiveTab((prev) => ({ ...prev, [issue.id]: "rationale" }));

    try {
      const res = await fetch("/api/design", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          issue,
          siteUrl: report.siteUrl,
        }),
      });

      if (!res.ok || !res.body) throw new Error("Failed to generate design.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let text = "";

      setDesigns((prev) => ({ ...prev, [issue.id]: "" }));

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        text += decoder.decode(value, { stream: true });
        setDesigns((prev) => ({ ...prev, [issue.id]: text }));
      }
    } catch {
      setDesigns((prev) => ({
        ...prev,
        [issue.id]: "## Error\nFailed to generate the design. Please try again.",
      }));
    } finally {
      setGeneratingId(null);
    }
  }

  return (
    <div className="min-h-[100dvh] flex flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-10 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-4 py-3 sm:px-6">
        <div className="max-w-3xl mx-auto flex items-center gap-3">
          <Button
            variant="ghost"
            size="icon"
            onClick={onBack}
            className="h-8 w-8 -ml-1 flex-shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-4 h-4" />
          </Button>
          <div className="flex-1 min-w-0">
            <h1 className="text-sm font-semibold truncate">
              {report.siteUrl || "Heuristics Report"}
            </h1>
            <p className="text-xs text-muted-foreground">
              {report.issues.length} issues identified
            </p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            <Wand2 className="w-3.5 h-3.5 text-muted-foreground" />
            <span className="text-xs text-muted-foreground hidden sm:inline">Design Agent</span>
          </div>
        </div>
      </header>

      <main className="flex-1 px-4 py-6 sm:px-6">
        <div className="max-w-3xl mx-auto space-y-5">

          {/* Score cards */}
          {(report.desktopScore !== undefined || report.mobileScore !== undefined) && (
            <div className="grid grid-cols-2 gap-3">
              {report.desktopScore !== undefined && (
                <ScoreCard
                  icon={<Monitor className="w-4 h-4" />}
                  label="Desktop score"
                  score={report.desktopScore}
                />
              )}
              {report.mobileScore !== undefined && (
                <ScoreCard
                  icon={<Smartphone className="w-4 h-4" />}
                  label="Mobile score"
                  score={report.mobileScore}
                />
              )}
            </div>
          )}

          {/* Summary */}
          {report.summary && (
            <Card>
              <CardContent className="pt-4 pb-4">
                <p className="text-sm text-muted-foreground leading-relaxed">{report.summary}</p>
              </CardContent>
            </Card>
          )}

          {/* Severity breakdown */}
          <div className="grid grid-cols-4 gap-2">
            {(["Critical", "High", "Medium", "Low"] as Severity[]).map((s) => (
              <button
                key={s}
                onClick={() => setSeverityFilter(severityFilter === s ? "all" : s)}
                className={`rounded-lg border p-2.5 text-left transition-colors min-h-[44px] ${
                  severityFilter === s
                    ? "bg-foreground text-background border-foreground"
                    : "bg-background hover:bg-muted border-border"
                }`}
              >
                <div className="text-lg font-bold leading-none">{counts[s]}</div>
                <div className="text-[10px] mt-1 opacity-70 font-medium">{s}</div>
              </button>
            ))}
          </div>

          {/* Filter row */}
          <div className="flex items-center gap-2">
            <Filter className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
            <span className="text-xs text-muted-foreground">Filter by severity:</span>
            <Select value={severityFilter} onValueChange={setSeverityFilter}>
              <SelectTrigger className="h-8 text-xs w-[130px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All issues</SelectItem>
                <SelectItem value="Critical">Critical</SelectItem>
                <SelectItem value="High">High</SelectItem>
                <SelectItem value="Medium">Medium</SelectItem>
                <SelectItem value="Low">Low</SelectItem>
              </SelectContent>
            </Select>
            <span className="text-xs text-muted-foreground ml-auto">
              {filteredIssues.length} of {report.issues.length}
            </span>
          </div>

          {/* Issue list */}
          <div className="space-y-3">
            {filteredIssues.map((issue) => (
              <IssueCard
                key={issue.id}
                issue={issue}
                isExpanded={expandedId === issue.id}
                isGenerating={generatingId === issue.id}
                design={designs[issue.id]}
                activeTab={activeTab[issue.id] || "rationale"}
                onToggle={() => setExpandedId(expandedId === issue.id ? null : issue.id)}
                onGenerate={() => generateDesign(issue)}
                onTabChange={(tab) => setActiveTab((prev) => ({ ...prev, [issue.id]: tab }))}
              />
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

function ScoreCard({
  icon,
  label,
  score,
}: {
  icon: React.ReactNode;
  label: string;
  score: number;
}) {
  const color =
    score >= 7 ? "text-green-600" : score >= 5 ? "text-amber-600" : "text-red-600";

  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-center gap-1.5 text-muted-foreground mb-2">
          {icon}
          <span className="text-xs">{label}</span>
        </div>
        <div className={`text-2xl font-bold ${color}`}>
          {score.toFixed(1)}
          <span className="text-sm font-normal text-muted-foreground">/10</span>
        </div>
        <Progress value={score * 10} className="mt-2 h-1.5" />
      </CardContent>
    </Card>
  );
}

function IssueCard({
  issue,
  isExpanded,
  isGenerating,
  design,
  activeTab,
  onToggle,
  onGenerate,
  onTabChange,
}: {
  issue: HeuristicIssue;
  isExpanded: boolean;
  isGenerating: boolean;
  design?: string;
  activeTab: "rationale" | "code" | "improvements";
  onToggle: () => void;
  onGenerate: () => void;
  onTabChange: (tab: "rationale" | "code" | "improvements") => void;
}) {
  const hasDesign = !!design && !isGenerating;
  const parsed = hasDesign ? parseDesign(design) : null;

  return (
    <Card className="overflow-hidden">
      {/* Issue header — always visible, tappable */}
      <button
        className="w-full text-left px-4 py-4 sm:px-5"
        onClick={onToggle}
        aria-expanded={isExpanded}
      >
        <div className="flex items-start gap-3">
          <Badge variant={SEVERITY_VARIANT[issue.severity]} className="mt-0.5 flex-shrink-0">
            {issue.severity}
          </Badge>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-muted-foreground mb-1">
              {issue.heuristic}
            </p>
            <p className="text-sm font-medium text-foreground leading-snug line-clamp-2">
              {issue.problem}
            </p>
          </div>
          <div className="flex-shrink-0 mt-0.5 text-muted-foreground">
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </div>
        </div>
      </button>

      {/* Expanded content */}
      {isExpanded && (
        <>
          <Separator />
          <CardContent className="px-4 py-4 sm:px-5 space-y-4">
            {/* Problem + Recommendation */}
            <div className="space-y-3">
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                  Problem
                </p>
                <p className="text-sm text-foreground leading-relaxed">{issue.problem}</p>
              </div>
              <div>
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-1">
                  Recommendation
                </p>
                <p className="text-sm text-foreground leading-relaxed">{issue.recommendation}</p>
              </div>
              {issue.competitorInsight && (
                <div className="bg-muted/50 rounded-lg px-3 py-2.5">
                  <p className="text-xs font-semibold text-muted-foreground mb-1">
                    Competitor benchmark
                  </p>
                  <p className="text-xs text-foreground leading-relaxed">
                    {issue.competitorInsight}
                  </p>
                </div>
              )}
              {issue.location && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium">Location:</span> {issue.location}
                </p>
              )}
            </div>

            {/* Generate button or design output */}
            {!design && !isGenerating && (
              <Button
                onClick={(e) => { e.stopPropagation(); onGenerate(); }}
                className="w-full h-10 text-sm gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Generate design fix
              </Button>
            )}

            {isGenerating && (
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse [animation-delay:0.2s]" />
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-primary animate-pulse [animation-delay:0.4s]" />
                  <span>Generating design…</span>
                </div>
                {design && (
                  <div className="text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2 font-mono whitespace-pre-wrap max-h-40 overflow-y-auto">
                    {design}
                  </div>
                )}
              </div>
            )}

            {hasDesign && parsed && (
              <DesignOutput
                design={parsed}
                activeTab={activeTab}
                onTabChange={onTabChange}
              />
            )}
          </CardContent>
        </>
      )}
    </Card>
  );
}

interface ParsedDesign {
  rationale: string;
  code: string;
  improvements: string[];
}

function parseDesign(text: string): ParsedDesign {
  const rationaleMatch = text.match(/## Design Rationale\n([\s\S]*?)(?=\n## |\n```|$)/);
  const codeMatch = text.match(/```tsx\n([\s\S]*?)```/);
  const improvementsMatch = text.match(/## Key Improvements\n([\s\S]*?)(?=\n## |$)/);

  const improvements = (improvementsMatch?.[1] || "")
    .split("\n")
    .filter((l) => l.trim().startsWith("-"))
    .map((l) => l.replace(/^-\s*/, "").trim());

  return {
    rationale: rationaleMatch?.[1]?.trim() || text.trim(),
    code: codeMatch?.[1]?.trim() || "",
    improvements,
  };
}

function DesignOutput({
  design,
  activeTab,
  onTabChange,
}: {
  design: ParsedDesign;
  activeTab: "rationale" | "code" | "improvements";
  onTabChange: (tab: "rationale" | "code" | "improvements") => void;
}) {
  const [copied, setCopied] = useState(false);

  async function copyCode() {
    await navigator.clipboard.writeText(design.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tabs: Array<{ key: "rationale" | "code" | "improvements"; label: string }> = [
    { key: "rationale", label: "Rationale" },
    { key: "code", label: "Component" },
    { key: "improvements", label: "Improvements" },
  ];

  return (
    <div className="rounded-lg border overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b bg-muted/30">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => onTabChange(tab.key)}
            className={`flex-1 py-2.5 text-xs font-medium transition-colors min-h-[44px] ${
              activeTab === tab.key
                ? "bg-background text-foreground border-b-2 border-primary -mb-px"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="p-4">
        {activeTab === "rationale" && (
          <p className="text-sm text-foreground leading-relaxed">{design.rationale}</p>
        )}

        {activeTab === "code" && design.code && (
          <div className="relative">
            <button
              onClick={copyCode}
              className="absolute top-2 right-2 z-10 flex items-center gap-1.5 text-xs text-muted-foreground bg-muted hover:bg-muted/80 rounded-md px-2 py-1.5 min-h-[32px]"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
            <ScrollArea className="h-72 sm:h-96">
              <pre className="text-[11px] sm:text-xs font-mono text-foreground leading-relaxed whitespace-pre-wrap pr-16">
                {design.code}
              </pre>
            </ScrollArea>
          </div>
        )}

        {activeTab === "code" && !design.code && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground py-4">
            <AlertTriangle className="w-4 h-4" />
            <span>No component code was generated.</span>
          </div>
        )}

        {activeTab === "improvements" && (
          <ul className="space-y-2">
            {design.improvements.length > 0 ? (
              design.improvements.map((item, i) => (
                <li key={i} className="flex items-start gap-2.5 text-sm">
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary flex items-center justify-center text-[10px] font-bold flex-shrink-0 mt-0.5">
                    {i + 1}
                  </span>
                  <span className="text-foreground leading-snug">{item}</span>
                </li>
              ))
            ) : (
              <li className="text-sm text-muted-foreground">No improvements listed.</li>
            )}
          </ul>
        )}
      </div>

      {/* Footer */}
      {activeTab === "code" && design.code && (
        <div className="border-t bg-muted/20 px-4 py-2.5 flex items-center gap-1.5">
          <Code2 className="w-3.5 h-3.5 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">React + shadcn/ui component</span>
        </div>
      )}
    </div>
  );
}
