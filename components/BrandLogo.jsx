/**
 * Original CREVANTA geometric SVG logo
 * Represents creative structure (hexagon), connected workflow, and upward growth.
 */
export default function BrandLogo({ size = 36, showText = true, lightText = true }) {
  return (
    <div className="flex items-center gap-3 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="flex-shrink-0"
        aria-hidden="true"
      >
        <rect
          width="64"
          height="64"
          rx="16"
          fill={lightText ? "#43374A" : "#302735"}
        />
        <path
          d="M32 14L48 24V40L32 50L16 40V24L32 14Z"
          stroke="#FAF6F0"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M23 35L30 27L35.5 32L42 22"
          stroke="#CE755D"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="42" cy="22" r="3.2" fill="#CE755D" />
      </svg>

      {showText && (
        <div className="leading-tight">
          <span
            className={`block font-heading text-lg font-bold tracking-tight ${
              lightText ? "text-white" : "text-plum"
            }`}
          >
            CREVANTA
          </span>
          <span
            className={`block text-[11px] font-medium tracking-wide ${
              lightText ? "text-clay-light" : "text-mauve"
            }`}
          >
            Create. Manage. Grow.
          </span>
        </div>
      )}
    </div>
  );
}
