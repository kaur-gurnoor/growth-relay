import Link from "next/link";
import { LucideIcon } from "lucide-react";

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
};

export default function EmptyState({ icon: Icon, title, description, actionLabel, actionHref }: EmptyStateProps) {
  return (
    <div className="rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink/5 text-graphite">
        <Icon size={22} aria-hidden="true" />
      </div>
      <h3 className="mt-4 font-display text-lg font-semibold text-ink">{title}</h3>
      <p className="mx-auto mt-2 max-w-sm text-graphite">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex items-center justify-center gap-2 rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink transition-colors duration-200 hover:brightness-95"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
