export type Severity = "Critical" | "High" | "Medium" | "Low";

export interface HeuristicIssue {
  id: string;
  heuristic: string; // Which of Nielsen's 10 heuristics
  problem: string;   // What the specific UX problem is
  recommendation: string; // What to do about it
  severity: Severity;
  competitorInsight?: string; // What competitors/benchmarks do better
  location?: string; // Where on the page
}

export interface HeuristicsReport {
  siteUrl?: string;
  desktopScore?: number;
  mobileScore?: number;
  summary?: string;
  issues: HeuristicIssue[];
}

export interface DesignFix {
  issueId: string;
  rationale: string;
  code: string; // React + shadcn component code
  keyImprovements: string[];
}
