import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-5 py-24 text-center">
      <p className="font-mono text-sm text-graphite">404</p>
      <h1 className="mt-2 font-display text-3xl font-semibold text-ink">
        No mark on the doorframe here
      </h1>
      <p className="mt-4 text-graphite">
        This page doesn&apos;t exist. The scan, timeline, and donation pages do.
      </p>
      <Link
        href="/"
        className="mt-6 inline-block rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
      >
        Back to Growth Relay
      </Link>
    </div>
  );
}
