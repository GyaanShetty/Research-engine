import Link from "next/link";
import { Radar } from "lucide-react";

export default function NotFound() {
  return (
    <div className="grid min-h-screen place-items-center bg-canvas text-center">
      <div>
        <span className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-accent-soft">
          <Radar className="h-6 w-6 text-accent" />
        </span>
        <h1 className="text-2xl font-semibold tracking-tight">Signal lost</h1>
        <p className="mt-2 text-sm text-ink-2">This page isn&apos;t on any chart Sentinel tracks.</p>
        <Link
          href="/"
          className="mt-6 inline-flex h-10 items-center rounded-lg bg-accent px-4 text-sm font-medium text-white transition-all hover:brightness-110"
        >
          Back to the terminal
        </Link>
      </div>
    </div>
  );
}
