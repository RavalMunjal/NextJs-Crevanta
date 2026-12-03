export default function ProgressBar({
  progress = 0,
  showLabel = true,
  size = "md",
}) {
  // Clamp progress safely between 0 and 100
  const clampedProgress = Math.min(100, Math.max(0, Math.round(progress)));

  let heightClass = "h-2";
  if (size === "sm") heightClass = "h-1.5";
  if (size === "lg") heightClass = "h-3";

  let barColor = "bg-crimson";
  if (clampedProgress === 100) {
    barColor = "bg-sage";
  } else if (clampedProgress > 60) {
    barColor = "bg-plum";
  } else if (clampedProgress > 25) {
    barColor = "bg-clay";
  }

  return (
    <div className="w-full">
      {showLabel && (
        <div className="flex justify-between items-center mb-1 text-xs font-medium text-ink-muted">
          <span>Progress</span>
          <span className="font-mono font-semibold text-ink">{clampedProgress}%</span>
        </div>
      )}

      <div className={`w-full bg-ivory-border rounded-full overflow-hidden ${heightClass}`}>
        <div
          className={`${barColor} ${heightClass} rounded-full transition-all duration-300 ease-out`}
          style={{ width: `${clampedProgress}%` }}
        />
      </div>
    </div>
  );
}
