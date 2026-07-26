"use client";

import { useEffect } from "react";
import { X, ScanLine, HeartHandshake, Pencil, Image as ImageIcon, History, Activity } from "lucide-react";
import Button from "./ui/Button";
import Badge from "./ui/Badge";
import { Child, DonationRequest, DonationRequestStatus, Scan } from "@/lib/types";
import { sortScansByDate } from "@/lib/growth";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

const STATUS_TONE: Record<DonationRequestStatus, "graphite" | "marigold" | "pine" | "berry"> = {
  pending: "graphite",
  matched: "marigold",
  fulfilled: "pine",
  cancelled: "berry",
};

type ChildDetailPanelProps = {
  child: Child;
  scans: Scan[];
  requests: DonationRequest[];
  onClose: () => void;
  onScan: () => void;
  onEdit: () => void;
  onRequestDonation: () => void;
};

export default function ChildDetailPanel({
  child,
  scans,
  requests,
  onClose,
  onScan,
  onEdit,
  onRequestDonation,
}: ChildDetailPanelProps) {
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const orderedScans = sortScansByDate(scans).reverse();
  const orderedRequests = [...requests].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const activity = [
    { id: `created-${child.id}`, label: "Added to child records", timestamp: child.createdAt },
    ...(child.updatedAt !== child.createdAt ? [{ id: `updated-${child.id}`, label: "Information updated", timestamp: child.updatedAt }] : []),
    ...orderedScans.map((scan) => ({ id: `scan-${scan.id}`, label: `Scanned at ${scan.heightCm} cm, size ${scan.size}`, timestamp: scan.capturedAt })),
    ...orderedRequests.map((request) => ({
      id: `request-${request.id}`,
      label: `Donation request ${request.status === "pending" ? "submitted" : request.status}`,
      timestamp: request.updatedAt,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  const photos = [
    ...(child.photoDataUrl ? [{ id: "profile", url: child.photoDataUrl, label: "Profile photo" }] : []),
    ...orderedScans.flatMap((scan) => {
      const scanDate = DATE_FORMAT.format(new Date(scan.capturedAt));
      const entries: { id: string; url: string; label: string }[] = [];
      if (scan.photoDataUrl) {
        entries.push({ id: `${scan.id}-front`, url: scan.photoDataUrl, label: `Front, ${scanDate}` });
      }
      if (scan.sidePhotoDataUrl) {
        entries.push({ id: `${scan.id}-side`, url: scan.sidePhotoDataUrl, label: `Side, ${scanDate}` });
      }
      if (scan.backPhotoDataUrl) {
        entries.push({ id: `${scan.id}-back`, url: scan.backPhotoDataUrl, label: `Back, ${scanDate}` });
      }
      return entries;
    }),
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-ink/40 animate-fade-in" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="child-detail-title"
        className="flex h-full w-full max-w-lg flex-col overflow-y-auto bg-chalk p-6 shadow-card-hover animate-scale-in"
      >
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {child.photoDataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={child.photoDataUrl} alt={`Photo of ${child.fullName}`} className="h-16 w-16 rounded-full object-cover" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-pine/10 font-display text-2xl font-semibold text-pine">
                {child.fullName.charAt(0).toUpperCase()}
              </div>
            )}
            <div>
              <h2 id="child-detail-title" className="font-display text-xl font-semibold text-ink">
                {child.fullName}
              </h2>
              <p className="text-sm text-graphite">
                Age {child.age}
                {child.gender ? ` · ${child.gender}` : ""}
              </p>
            </div>
          </div>
          <button onClick={onClose} aria-label="Close" className="rounded p-1 text-graphite hover:bg-ink/5">
            <X size={20} />
          </button>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <Button onClick={onScan} className="px-3 py-2 text-xs">
            <ScanLine size={14} aria-hidden="true" />
            Scan child
          </Button>
          <Button variant="secondary" onClick={onRequestDonation} className="px-3 py-2 text-xs">
            <HeartHandshake size={14} aria-hidden="true" />
            Request donation
          </Button>
          <Button variant="secondary" onClick={onEdit} className="px-3 py-2 text-xs">
            <Pencil size={14} aria-hidden="true" />
            Edit info
          </Button>
        </div>

        <section className="mt-6">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite">Personal information</h3>
          <dl className="mt-2 grid grid-cols-2 gap-3 text-sm">
            <div>
              <dt className="text-xs text-graphite">Clothing size</dt>
              <dd className="font-mono font-medium text-ink">{child.clothingSize}</dd>
            </div>
            <div>
              <dt className="text-xs text-graphite">Shoe size</dt>
              <dd className="font-mono font-medium text-ink">{child.shoeSize ?? "Not on file"}</dd>
            </div>
            <div>
              <dt className="text-xs text-graphite">Date added</dt>
              <dd className="font-mono font-medium text-ink">{DATE_FORMAT.format(new Date(child.dateAdded))}</dd>
            </div>
            <div>
              <dt className="text-xs text-graphite">Last updated</dt>
              <dd className="font-mono font-medium text-ink">{DATE_FORMAT.format(new Date(child.updatedAt))}</dd>
            </div>
          </dl>
          {child.notes && (
            <div className="mt-3">
              <p className="text-xs text-graphite">Notes</p>
              <p className="mt-1 text-sm text-ink">{child.notes}</p>
            </div>
          )}
        </section>

        <section className="mt-6">
          <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-wide text-graphite">
            <History size={14} aria-hidden="true" />
            Clothing and shoe size history
          </h3>
          {orderedScans.length === 0 ? (
            <p className="mt-2 text-sm text-graphite">No scans yet, sizes on file only reflect manual entry.</p>
          ) : (
            <ul className="mt-2 space-y-1.5 text-sm">
              {orderedScans.map((scan) => (
                <li key={scan.id} className="flex justify-between text-ink">
                  <span className="font-mono text-xs text-graphite">{DATE_FORMAT.format(new Date(scan.capturedAt))}</span>
                  <span className="font-mono">
                    Clothing {scan.size}
                    {scan.estimatedShoeSize ? ` · Shoe ${scan.estimatedShoeSize}` : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-6">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite">Scan history</h3>
          {orderedScans.length === 0 ? (
            <p className="mt-2 text-sm text-graphite">No scans logged yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {orderedScans.map((scan) => (
                <li key={scan.id} className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white/60 p-2.5">
                  {scan.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={scan.photoDataUrl} alt="" loading="lazy" className="h-10 w-10 rounded-md object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-ink/5 text-graphite">
                      <ScanLine size={14} aria-hidden="true" />
                    </div>
                  )}
                  <div className="text-sm">
                    <p className="font-mono text-ink">{scan.heightCm} cm · {DATE_FORMAT.format(new Date(scan.capturedAt))}</p>
                    <p className="text-xs text-graphite">
                      {scan.source ? `Via ${scan.source === "upload" ? "upload" : "camera"}` : "No size mismatch flagged"}
                      {scan.notes ? ` · ${scan.notes}` : ""}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-6">
          <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-graphite">Donation request history</h3>
          {orderedRequests.length === 0 ? (
            <p className="mt-2 text-sm text-graphite">No donation requests for {child.fullName} yet.</p>
          ) : (
            <ul className="mt-2 space-y-2">
              {orderedRequests.map((request) => (
                <li key={request.id} className="rounded-lg border border-ink/10 bg-white/60 p-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-ink">{request.neededItems}</span>
                    <Badge tone={STATUS_TONE[request.status]}>{request.status}</Badge>
                  </div>
                  <p className="mt-1 font-mono text-xs text-graphite">{DATE_FORMAT.format(new Date(request.createdAt))}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {photos.length > 0 && (
          <section className="mt-6">
            <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-wide text-graphite">
              <ImageIcon size={14} aria-hidden="true" />
              Uploaded photos
            </h3>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {photos.map((photo) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={photo.id} src={photo.url} alt={photo.label} loading="lazy" className="aspect-square w-full rounded-md object-cover" />
              ))}
            </div>
          </section>
        )}

        <section className="mt-6">
          <h3 className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-wide text-graphite">
            <Activity size={14} aria-hidden="true" />
            Recent activity
          </h3>
          <ul className="mt-2 space-y-2">
            {activity.slice(0, 8).map((item) => (
              <li key={item.id} className="text-sm text-ink">
                {item.label}
                <span className="ml-2 font-mono text-xs text-graphite">{DATE_FORMAT.format(new Date(item.timestamp))}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
