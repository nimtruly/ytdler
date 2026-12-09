"use client";

import dynamic from "next/dynamic";

const LazyToaster = dynamic(
  () => import("react-hot-toast").then((m) => m.Toaster),
  { ssr: false },
);

export function ClientToaster() {
  return (
    <LazyToaster
      position="top-center"
      toastOptions={{
        style: {
          background: "hsl(var(--popover))",
          color: "hsl(var(--popover-foreground))",
          border: "none",
          boxShadow: "0 12px 32px -12px rgba(0, 0, 0, 0.45)",
          borderRadius: "14px",
          fontSize: "0.875rem",
        },
      }}
    />
  );
}
