"use client";

import ErrorBoundary from "@/components/ErrorBoundary";

/**
 * Client-side wrapper that bridges the server-rendered RootLayout
 * to the client-only ErrorBoundary. Required because layout.tsx
 * is a Server Component and cannot directly use class components.
 */
export default function ErrorBoundaryWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ErrorBoundary>{children}</ErrorBoundary>;
}
