"use client";

import { AlertCircle, RotateCcw } from "lucide-react";

export default function ErrorState({
  title = "Unable to Load Data",
  message = "Could not fetch records from the server. Please check your database connection and try again.",
  onRetry,
}) {
  return (
    <div className="flex flex-col items-center justify-center p-8 md:p-12 text-center bg-white rounded-xl border border-crimson-border card-shadow my-4">
      <div className="w-12 h-12 rounded-full bg-crimson-light flex items-center justify-center text-crimson mb-3">
        <AlertCircle className="w-6 h-6" />
      </div>

      <h3 className="font-heading text-base font-bold text-ink mb-1">{title}</h3>

      <p className="text-sm text-ink-muted max-w-md mb-5 leading-relaxed">
        {message}
      </p>

      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors shadow-sm"
        >
          <RotateCcw className="w-4 h-4 text-clay" />
          <span>Retry</span>
        </button>
      )}
    </div>
  );
}
