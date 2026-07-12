import type { ReactNode } from "react";

/**
 * Clerk is optional: when publishable keys are present we wrap the app in
 * ClerkProvider; otherwise Sentinel runs in open single-analyst mode.
 * The dynamic require keeps Clerk fully out of the bundle when unused.
 */
const clerkEnabled = Boolean(process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);

export async function AuthProvider({ children }: { children: ReactNode }) {
  if (!clerkEnabled) return <>{children}</>;
  const { ClerkProvider } = await import("@clerk/nextjs");
  return (
    <ClerkProvider
      appearance={{
        variables: {
          colorPrimary: "#3987e5",
          colorBackground: "#0c0c0d",
          colorText: "#f5f5f4",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}

export const isAuthEnabled = clerkEnabled;
