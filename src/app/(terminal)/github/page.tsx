import { PageHeader } from "@/components/layout/shell";
import { REPOS } from "@/data/seed";
import { DevActivityBoard } from "@/features/github/dev-activity-board";

export const metadata = { title: "GitHub Activity" };

export default function GithubPage() {
  const totalCommits = REPOS.reduce((a, r) => a + r.commits30d, 0);
  const prevCommits = REPOS.reduce((a, r) => a + r.commitsPrev30d, 0);
  const delta = ((totalCommits - prevCommits) / Math.max(prevCommits, 1)) * 100;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="GitHub Intelligence"
        subtitle={`Tracking ${REPOS.length} core repositories. Aggregate developer activity ${
          delta >= 0 ? "increased" : "decreased"
        } ${Math.abs(delta).toFixed(0)}% over the past month (${totalCommits} vs ${prevCommits} commits).`}
      />
      <DevActivityBoard />
    </div>
  );
}
