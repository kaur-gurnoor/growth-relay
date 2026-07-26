import Link from "next/link";

type LogoProps = {
  withText?: boolean;
  className?: string;
};

export default function Logo({ withText = true, className = "" }: LogoProps) {
  return (
    <Link href="/" className={`flex items-center gap-2.5 ${className}`} aria-label="Growth Relay home">
      <svg width="30" height="30" viewBox="0 0 30 30" fill="none" aria-hidden="true">
        <rect x="0.5" y="0.5" width="29" height="29" rx="8" fill="#2B2E3A" />
        <line x1="11" y1="5" x2="11" y2="25" stroke="#EDE8DD" strokeWidth="2" strokeLinecap="round" />
        <line x1="11" y1="9" x2="19" y2="9" stroke="#E8A33D" strokeWidth="2" strokeLinecap="round" />
        <line x1="11" y1="15" x2="17" y2="15" stroke="#2F5233" strokeWidth="2" strokeLinecap="round" />
        <line x1="11" y1="21" x2="15" y2="21" stroke="#C1435C" strokeWidth="2" strokeLinecap="round" />
      </svg>
      {withText && (
        <span className="font-display text-lg font-semibold tracking-tight text-ink">Growth Relay</span>
      )}
    </Link>
  );
}
