import { Suspense } from "react";
import { PageHeader } from "@/components/layout/shell";
import { ReportStudio } from "@/features/reports/report-studio";

export const metadata = { title: "Reports" };

export default function ReportsPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Report Generator"
        subtitle="Institutional-grade research notes composed from terminal data — export as Markdown or print to PDF."
      />
      <Suspense>
        <ReportStudio />
      </Suspense>
    </div>
  );
}
