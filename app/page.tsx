"use client";

import { useState } from "react";
import { InputView } from "@/components/InputView";
import { ReportView } from "@/components/ReportView";
import type { HeuristicsReport } from "@/lib/types";

export default function Home() {
  const [report, setReport] = useState<HeuristicsReport | null>(null);

  if (report) {
    return <ReportView report={report} onBack={() => setReport(null)} />;
  }

  return <InputView onReportLoaded={setReport} />;
}
