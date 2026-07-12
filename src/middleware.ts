import { NextResponse, type NextMiddleware } from "next/server";

/**
 * Auth middleware. When Clerk keys are configured, clerkMiddleware protects
 * the workspace; without keys Sentinel runs in open single-analyst mode.
 * The conditional keeps keyless deployments from crashing at boot.
 */
const clerkEnabled = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && process.env.CLERK_SECRET_KEY,
);

let handler: NextMiddleware;

if (clerkEnabled) {
  // Lazy import so the Clerk edge bundle is only loaded when configured.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { clerkMiddleware } = require("@clerk/nextjs/server") as typeof import("@clerk/nextjs/server");
  handler = clerkMiddleware();
} else {
  handler = () => NextResponse.next();
}

export default handler;

export const config = {
  matcher: [
    // Skip Next internals and static assets.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
