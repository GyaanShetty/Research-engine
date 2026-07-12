import { PageHeader } from "@/components/layout/shell";
import { SettingsPanel } from "@/features/settings/settings-panel";

export const metadata = { title: "Settings" };

export default function SettingsPage() {
  const integrations = {
    anthropic: Boolean(process.env.ANTHROPIC_API_KEY),
    openai: Boolean(process.env.OPENAI_API_KEY),
    clerk: Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY),
    supabase: Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL),
    coingecko: Boolean(process.env.COINGECKO_API_KEY),
    github: Boolean(process.env.GITHUB_TOKEN),
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Settings"
        subtitle="Workspace preferences, integrations, watchlists and saved prompts."
      />
      <SettingsPanel integrations={integrations} />
    </div>
  );
}
