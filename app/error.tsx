"use client";

import { useEffect } from "react";

export default function GrimoireError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Keep the technical details available in development without exposing
    // them in the user-facing fallback.
    if (process.env.NODE_ENV === "development") {
      console.error("[grimoire] Render error", error);
    }
  }, [error]);

  return (
    <main className="min-h-screen flex items-center justify-center bg-[var(--surface-page)] px-6 text-[var(--text-primary)]">
      <div
        role="alert"
        className="w-full max-w-md rounded-2xl border border-[var(--border-modal)] bg-[var(--surface-modal)] p-8 text-center shadow-[var(--shadow-modal)]"
      >
        <p className="logo-font text-3xl text-[var(--gold)] mb-3">
          The page is torn.
        </p>
        <h1 className="text-lg font-semibold mb-2">
          Grimoire could not finish opening this view.
        </h1>
        <p className="text-sm text-[var(--text-secondary)] mb-6">
          Your saved cards have not been changed. Try reopening the view, or
          reload the grimoire.
        </p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="h-10 px-5 rounded-full bg-[var(--gold)] hover:bg-[var(--gold-hover)] text-sm font-semibold text-[var(--text-on-gold)] transition"
          >
            Try again
          </button>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="h-10 px-5 rounded-full text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-hover)] transition"
          >
            Reload
          </button>
        </div>
      </div>
    </main>
  );
}
