import Link from "next/link";
import { FileQuestion, ArrowLeft } from "lucide-react";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[420px] p-8 text-center bg-white rounded-xl border border-ivory-border card-shadow max-w-lg mx-auto mt-12">
      <div className="w-14 h-14 rounded-full bg-ivory-hover flex items-center justify-center text-plum mb-4">
        <FileQuestion className="w-7 h-7" />
      </div>

      <h2 className="font-heading text-2xl font-bold text-ink mb-2">
        Page Not Found
      </h2>

      <p className="text-sm text-ink-muted mb-6 leading-relaxed">
        The page or record you requested could not be found in CREVANTA.
      </p>

      <Link
        href="/"
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-plum text-white hover:bg-plum-light transition-colors"
      >
        <ArrowLeft className="w-4 h-4 text-clay" />
        <span>Return to Dashboard</span>
      </Link>
    </div>
  );
}
