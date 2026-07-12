import { PageHeader } from "@/components/layout/shell";
import { PaperLibrary } from "@/features/papers/paper-library";

export const metadata = { title: "Research Papers" };

export default function PapersPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Research Papers"
        subtitle="Curated academic literature on DeFi market structure — arXiv, SSRN, ACM and IEEE — with AI digests and a citation graph."
      />
      <PaperLibrary />
    </div>
  );
}
