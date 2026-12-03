import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  href,
  colorScheme = "plum",
}) {
  const colorMap = {
    plum: {
      bg: "bg-plum/10",
      text: "text-plum",
    },
    sage: {
      bg: "bg-sage-light",
      text: "text-sage",
    },
    clay: {
      bg: "bg-clay-light",
      text: "text-clay-dark",
    },
    crimson: {
      bg: "bg-crimson-light",
      text: "text-crimson",
    },
    gold: {
      bg: "bg-gold-light",
      text: "text-gold",
    },
    mauve: {
      bg: "bg-mauve-light",
      text: "text-mauve-dark",
    },
  };

  const scheme = colorMap[colorScheme] || colorMap.plum;

  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted mb-1 truncate">
            {title}
          </p>
          <h3 className="font-heading text-2xl sm:text-[28px] font-bold text-ink tracking-tight leading-tight">
            {value}
          </h3>
        </div>

        {Icon && (
          <div className={`p-2.5 rounded-lg flex-shrink-0 ${scheme.bg} ${scheme.text}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>

      {(subtitle || trend || href) && (
        <div className="flex items-center justify-between mt-3 pt-3 border-t border-ivory-border text-xs gap-2">
          {subtitle && (
            <span className="text-ink-muted truncate">{subtitle}</span>
          )}
          {trend && (
            <span className={`font-medium ${trend.isPositive ? "text-sage" : "text-crimson"}`}>
              {trend.text}
            </span>
          )}
          {href && (
            <span className="flex items-center gap-0.5 text-plum font-semibold ml-auto hover:text-clay transition-colors flex-shrink-0">
              View <ArrowUpRight className="w-3.5 h-3.5" />
            </span>
          )}
        </div>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block p-5 bg-white rounded-xl border border-ivory-border card-shadow card-hover cursor-pointer"
      >
        {content}
      </Link>
    );
  }

  return (
    <div className="p-5 bg-white rounded-xl border border-ivory-border card-shadow">
      {content}
    </div>
  );
}
