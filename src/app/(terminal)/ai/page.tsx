import { Suspense } from "react";
import { ChatPanel } from "@/features/ai/chat-panel";

export const metadata = { title: "AI Research" };

export default function AiPage() {
  return (
    <div className="mx-auto flex h-[calc(100vh-8.5rem)] max-w-4xl flex-col">
      <Suspense>
        <ChatPanel />
      </Suspense>
    </div>
  );
}
