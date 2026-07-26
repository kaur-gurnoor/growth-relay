import Link from "next/link";
import Logo from "./Logo";

const FOOTER_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/donate", label: "Donation Requests" },
  { href: "/children", label: "Child Records" },
];

export default function SiteFooter() {
  return (
    <footer className="border-t border-ink/10">
      <div className="mx-auto max-w-6xl px-5 py-10">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Logo />
            <p className="mt-3 max-w-xs text-sm text-graphite">
              Real measurements, a growth record that keeps itself, and a way to pass outgrown
              clothes on to the family that needs them next.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
            {FOOTER_LINKS.map((link) => (
              <Link key={link.href} href={link.href} className="text-sm text-ink hover:text-pine">
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
        <p className="mt-8 font-mono text-xs text-graphite">
          Built for the Measureme Up hackathon, hosted by snap2measure. Measurements powered by
          the SnapMeasure API.
        </p>
      </div>
    </footer>
  );
}
