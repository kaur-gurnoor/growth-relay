import Link from "next/link";

const NAV_LINKS = [
  { href: "/scan", label: "Scan" },
  { href: "/timeline", label: "Timeline" },
  { href: "/donate", label: "Donate" },
];

export default function SiteHeader() {
  return (
    <header className="border-b border-ink/10">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-5">
        <Link href="/" className="font-display text-lg font-semibold tracking-tight text-ink">
          Growth Relay
        </Link>
        <nav className="flex flex-wrap gap-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded px-3 py-2 font-body text-sm font-medium text-ink hover:bg-ink/5"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}
