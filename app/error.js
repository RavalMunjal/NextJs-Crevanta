"use client";

import { useEffect } from "react";
import { AlertCircle, RotateCcw } from "lucide-react";

export default function RootError({ error, reset }) {
  useEffect(() => {
    console.error("CREVANTA error boundary:", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[400px] p-8 text-center bg-white rounded-xl border border-ivory-border card-shadow max-w-lg mx-auto mt-12">
      <div className="w-14 h-14 rounded-full bg-crimson-light flex items-center justify-center text-crimson mb-4">
        <AlertCircle className="w-7 h-7" />
      </div>

      <h2 className="font-heading text-xl font-bold text-ink mb-2">
        Something Went Wrong
      </h2>

      <p className="text-sm text-ink-muted mb-6 leading-relaxed">
        {error?.message || "An unexpected error occurred while loading this page. Please try again."}
      </p>

      <button
        type="button"
        onClick={() => reset()}
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors"
      >
        <RotateCcw className="w-4 h-4 text-clay" />
        <span>Try Again</span>
      </button>
    </div>
  );
}
