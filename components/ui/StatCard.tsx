import { LucideIcon } from "lucide-react";
import Card from "./Card";

type StatCardProps = {
  label: string;
  value: string | number;
  icon: LucideIcon;
  hint?: string;
};

export default function StatCard({ label, value, icon: Icon, hint }: StatCardProps) {
  return (
    <Card className="flex items-start justify-between">
      <div>
        <p className="text-sm text-graphite">{label}</p>
        <p className="mt-1 font-mono text-3xl font-semibold text-ink">{value}</p>
        {hint && <p className="mt-1 text-xs text-graphite">{hint}</p>}
      </div>
      <div className="rounded-full bg-pine/10 p-2.5 text-pine">
        <Icon size={20} aria-hidden="true" />
      </div>
    </Card>
  );
}
