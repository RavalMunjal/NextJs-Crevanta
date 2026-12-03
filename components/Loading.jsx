export default function Loading({ message = "Loading workspace..." }) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[280px] p-6 text-center">
      <div className="relative w-11 h-11 mb-4">
        <div className="w-11 h-11 rounded-full border-4 border-ivory-border border-t-plum animate-spin" />
      </div>
      <p className="text-sm font-medium text-ink-muted">{message}</p>
    </div>
  );
}
