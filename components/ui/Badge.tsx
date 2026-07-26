import clsx from "clsx";

type Tone = "pine" | "marigold" | "berry" | "graphite";

const TONE_CLASSES: Record<Tone, string> = {
  pine: "bg-pine/10 text-pine border-pine/25",
  marigold: "bg-marigold/15 text-ink border-marigold/40",
  berry: "bg-berry/10 text-berry border-berry/25",
  graphite: "bg-graphite/10 text-graphite border-graphite/25",
};

export default function Badge({ tone = "graphite", children }: { tone?: Tone; children: React.ReactNode }) {
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full border px-2.5 py-1 font-mono text-xs font-medium",
        TONE_CLASSES[tone]
      )}
    >
      {children}
    </span>
  );
}
