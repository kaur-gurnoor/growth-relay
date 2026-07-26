"use client";

import { useMemo, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Users,
  HeartHandshake,
  PackageCheck,
  ScanLine,
  Bell,
  Plus,
  Activity,
  Loader2,
  Search,
  LayoutGrid,
  Table as TableIcon,
  Pencil,
  Trash2,
  Eye,
  Gift,
  UserPlus,
  Sparkles,
  Clock,
  Truck,
  CheckCircle2,
} from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import StatCard from "@/components/ui/StatCard";
import ChildFormModal from "@/components/ChildFormModal";
import DonationRequestFormModal from "@/components/DonationRequestFormModal";
import ChildDetailPanel from "@/components/ChildDetailPanel";
import AcceptDonationModal from "@/components/AcceptDonationModal";
import { useToast } from "@/components/ToastProvider";
import {
  deleteChild,
  getAllChildren,
  getAllDonationMatches,
  getAllDonationRequests,
  getAllDonorOffers,
  getAllScans,
} from "@/lib/db";
import { sortScansByDate } from "@/lib/growth";
import { Child, DonationMatch, DonationRequest, DonorOffer, Scan } from "@/lib/types";
import { MATCH_STATUS_LABEL, MATCH_STATUS_TONE, REQUEST_STATUS_LABEL } from "@/lib/statusLabels";

type ViewMode = "cards" | "table";
type AgeFilter = "all" | "0-2" | "3-5" | "6-9" | "10-14" | "15-21";
type DonationFilter = "all" | "awaiting" | "none";
type ScanFilter = "all" | "scanned" | "not-scanned";
type SortBy = "alphabetical" | "newest" | "oldest" | "updated";

const AGE_FILTERS: { value: AgeFilter; label: string }[] = [
  { value: "all", label: "All ages" },
  { value: "0-2", label: "0 to 2" },
  { value: "3-5", label: "3 to 5" },
  { value: "6-9", label: "6 to 9" },
  { value: "10-14", label: "10 to 14" },
  { value: "15-21", label: "15 to 21" },
];

const DONATION_FILTERS: { value: DonationFilter; label: string }[] = [
  { value: "all", label: "Any donation status" },
  { value: "awaiting", label: "Awaiting donation" },
  { value: "none", label: "No active request" },
];

const SCAN_FILTERS: { value: ScanFilter; label: string }[] = [
  { value: "all", label: "Any scan status" },
  { value: "scanned", label: "Scanned" },
  { value: "not-scanned", label: "Not scanned yet" },
];

const SORT_OPTIONS: { value: SortBy; label: string }[] = [
  { value: "alphabetical", label: "Alphabetical" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "updated", label: "Last updated" },
];

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

function matchesAgeFilter(age: number, filter: AgeFilter): boolean {
  if (filter === "all") return true;
  const [min, max] = filter.split("-").map(Number);
  return age >= min && age <= max;
}

export default function DashboardPage() {
  const router = useRouter();
  const { notify } = useToast();

  const [children, setChildren] = useState<Child[] | null>(null);
  const [requests, setRequests] = useState<DonationRequest[] | null>(null);
  const [scans, setScans] = useState<Scan[] | null>(null);
  const [matches, setMatches] = useState<DonationMatch[] | null>(null);
  const [offers, setOffers] = useState<DonorOffer[] | null>(null);

  const [query, setQuery] = useState("");
  const [ageFilter, setAgeFilter] = useState<AgeFilter>("all");
  const [donationFilter, setDonationFilter] = useState<DonationFilter>("all");
  const [scanFilter, setScanFilter] = useState<ScanFilter>("all");
  const [sortBy, setSortBy] = useState<SortBy>("alphabetical");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");

  const [childFormTarget, setChildFormTarget] = useState<Child | "new" | null>(null);
  const [donationFormTarget, setDonationFormTarget] = useState<Child | "blank" | null>(null);
  const [detailChild, setDetailChild] = useState<Child | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Child | null>(null);
  const [acceptModal, setAcceptModal] = useState<{
    request: DonationRequest;
    match: DonationMatch;
    offer: DonorOffer;
    allMatchesForRequest: DonationMatch[];
    initialStep?: "review" | "accept-confirm" | "decline-confirm" | "details";
  } | null>(null);

  async function refreshAll() {
    const [childRows, requestRows, scanRows, matchRows, offerRows] = await Promise.all([
      getAllChildren(),
      getAllDonationRequests(),
      getAllScans(),
      getAllDonationMatches(),
      getAllDonorOffers(),
    ]);
    setChildren(childRows.sort((a, b) => a.fullName.localeCompare(b.fullName)));
    setRequests(requestRows);
    setScans(scanRows);
    setMatches(matchRows);
    setOffers(offerRows);
  }

  useEffect(() => {
    refreshAll();
  }, []);

  function scansForChild(childId: string): Scan[] {
    return (scans ?? []).filter((scan) => scan.childId === childId);
  }

  function requestsForChild(childId: string): DonationRequest[] {
    return (requests ?? []).filter((request) => request.childId === childId);
  }

  function donationStatusForChild(childId: string): "awaiting" | "none" {
    const childRequests = requestsForChild(childId);
    const isAwaiting = childRequests.some(
      (request) => request.status !== "completed" && request.status !== "cancelled"
    );
    return isAwaiting ? "awaiting" : "none";
  }

  function matchesForRequestId(requestId: string): DonationMatch[] {
    return (matches ?? []).filter((match) => match.donationRequestId === requestId);
  }

  function offerById(offerId: string): DonorOffer | undefined {
    return (offers ?? []).find((offer) => offer.id === offerId);
  }

  function lastScanDate(childId: string): string | null {
    const childScans = scansForChild(childId);
    if (childScans.length === 0) return null;
    return sortScansByDate(childScans).reverse()[0].capturedAt;
  }

  const filteredChildren = useMemo(() => {
    if (!children) return [];
    const normalizedQuery = query.trim().toLowerCase();
    let list = children.filter((child) => {
      const matchesQuery = normalizedQuery === "" || child.fullName.toLowerCase().includes(normalizedQuery);
      const matchesAge = matchesAgeFilter(child.age, ageFilter);
      const status = donationStatusForChild(child.id);
      const matchesDonation =
        donationFilter === "all" ||
        (donationFilter === "awaiting" ? status !== "none" : status === "none");
      const scanned = scansForChild(child.id).length > 0;
      const matchesScan = scanFilter === "all" || (scanFilter === "scanned" ? scanned : !scanned);
      return matchesQuery && matchesAge && matchesDonation && matchesScan;
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case "newest":
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case "oldest":
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case "updated":
          return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
        case "alphabetical":
        default:
          return a.fullName.localeCompare(b.fullName);
      }
    });

    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [children, query, ageFilter, donationFilter, scanFilter, sortBy, scans, requests]);

  const activity = useMemo(() => {
    if (!children || !requests || !scans) return [];
    const items: { id: string; label: string; timestamp: string }[] = [];

    children.forEach((child) => {
      items.push({ id: `add-${child.id}`, label: `${child.fullName} was added to child records`, timestamp: child.createdAt });
      if (child.updatedAt !== child.createdAt) {
        items.push({ id: `upd-${child.id}`, label: `${child.fullName}'s information was updated`, timestamp: child.updatedAt });
      }
    });

    scans.forEach((scan) => {
      const name = children.find((child) => child.id === scan.childId)?.fullName ?? "A child";
      items.push({ id: `scan-${scan.id}`, label: `${name} was scanned at ${scan.heightCm} cm`, timestamp: scan.capturedAt });
    });

    requests.forEach((request) => {
      items.push({
        id: `req-${request.id}`,
        label:
          request.status === "pending"
            ? `Donation request submitted for ${request.childName}`
            : `${request.childName}'s donation is now ${REQUEST_STATUS_LABEL[request.status].toLowerCase()}`,
        timestamp: request.status === "pending" ? request.createdAt : request.updatedAt,
      });
    });

    return items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 8);
  }, [children, requests, scans]);

  if (children === null || requests === null || scans === null || matches === null || offers === null) {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-5 py-24 text-graphite">
        <Loader2 className="animate-spin" size={18} aria-hidden="true" />
        <span className="font-mono text-sm">Loading your dashboard…</span>
      </div>
    );
  }

  const activeRequests = requests.filter(
    (request) => request.status !== "completed" && request.status !== "cancelled"
  ).length;
  const completedDonations = requests.filter((request) => request.status === "completed").length;
  const childrenAwaitingDonations = new Set(
    requests
      .filter((request) => request.status !== "completed" && request.status !== "cancelled" && request.childId)
      .map((request) => request.childId)
  ).size;
  const recentlyAddedCount = children.filter((child) => Date.now() - new Date(child.createdAt).getTime() <= WEEK_MS).length;
  const recentScanCount = scans.filter((scan) => Date.now() - new Date(scan.capturedAt).getTime() <= WEEK_MS).length;

  const childrenWithoutScans = children.filter((child) => scansForChild(child.id).length === 0).length;
  const incompleteChildren = children.filter((child) => !child.shoeSize || !child.photoDataUrl).length;
  const pendingRequestsCount = requests.filter((request) => request.status === "pending").length;
  const requestsMissingSize = requests.filter((request) => !request.clothingSize).length;

  function requestForMatch(match: DonationMatch): DonationRequest | undefined {
    return (requests ?? []).find((request) => request.id === match.donationRequestId);
  }

  const pendingMatches = matches
    .filter((match) => match.status === "awaiting_approval")
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const activeMatches = matches
    .filter((match) => match.status === "accepted" || match.status === "in_transit")
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
  const completedMatches = matches
    .filter((match) => match.status === "completed")
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  function openMatch(match: DonationMatch, initialStep?: "review" | "accept-confirm" | "decline-confirm" | "details") {
    const request = requestForMatch(match);
    const offer = offerById(match.donorOfferId);
    if (!request || !offer) return;
    setAcceptModal({ request, match, offer, allMatchesForRequest: matchesForRequestId(request.id), initialStep });
  }

  async function confirmDelete() {
    if (!pendingDelete) return;
    await deleteChild(pendingDelete.id);
    notify("success", `Removed ${pendingDelete.fullName} from your records.`);
    setPendingDelete(null);
    refreshAll();
  }

  const notifications = [
    childrenWithoutScans > 0 && {
      id: "no-scans",
      text: `${childrenWithoutScans} child${childrenWithoutScans === 1 ? "" : "ren"} with no scans yet.`,
    },
    incompleteChildren > 0 && {
      id: "incomplete",
      text: `${incompleteChildren} child${incompleteChildren === 1 ? "" : "ren"} missing shoe size or a photo.`,
    },
    pendingRequestsCount > 0 && {
      id: "pending",
      text: `${pendingRequestsCount} donation request${pendingRequestsCount === 1 ? "" : "s"} pending a match.`,
    },
    requestsMissingSize > 0 && {
      id: "missing-size",
      text: `${requestsMissingSize} donation request${requestsMissingSize === 1 ? "" : "s"} missing a clothing size.`,
    },
  ].filter(Boolean) as { id: string; text: string }[];

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Dashboard</h1>
          <p className="mt-2 text-graphite">Every child, every scan, every request, managed from one place.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button onClick={() => setChildFormTarget("new")}>
            <UserPlus size={16} aria-hidden="true" />
            Add new child
          </Button>
          <Button variant="secondary" onClick={() => router.push("/scan")}>
            <ScanLine size={16} aria-hidden="true" />
            Start new scan
          </Button>
          <Button variant="secondary" onClick={() => setDonationFormTarget("blank")}>
            <Gift size={16} aria-hidden="true" />
            Create donation request
          </Button>
        </div>
      </div>

      {pendingMatches.length > 0 && (
        <div className="mt-8 space-y-3">
          {pendingMatches.map((match) => {
            const request = requestForMatch(match);
            const offer = offerById(match.donorOfferId);
            if (!request || !offer) return null;
            return (
              <div key={match.id} className="flex flex-wrap items-start justify-between gap-4 rounded-xl2 border border-marigold/40 bg-marigold/10 p-5">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-marigold/25 text-ink">
                    <Sparkles size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-display font-semibold text-ink">
                      {request.childName} has been matched with a donation!
                    </p>
                    <p className="mt-1 text-sm text-ink">
                      {offer.itemDescription} from {offer.donorName}
                    </p>
                    <p className="mt-1 font-mono text-xs text-graphite">
                      Matched {new Date(match.createdAt).toLocaleDateString()} · Next step: review and
                      accept to share delivery information.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" className="px-3 py-2 text-xs" onClick={() => openMatch(match, "review")}>
                    View details
                  </Button>
                  <Button className="px-3 py-2 text-xs" onClick={() => openMatch(match, "accept-confirm")}>
                    Accept donation
                  </Button>
                  <Button variant="ghost" className="px-3 py-2 text-xs" onClick={() => openMatch(match, "decline-confirm")}>
                    Decline
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard label="Children registered" value={children.length} icon={Users} hint={recentlyAddedCount > 0 ? `+${recentlyAddedCount} this week` : undefined} />
        <StatCard label="Active donation requests" value={activeRequests} icon={HeartHandshake} />
        <StatCard label="Completed donations" value={completedDonations} icon={PackageCheck} />
        <StatCard label="Total scans completed" value={scans.length} icon={ScanLine} hint={recentScanCount > 0 ? `+${recentScanCount} this week` : undefined} />
        <StatCard label="Children awaiting donations" value={childrenAwaitingDonations} icon={Gift} />
        <StatCard label="Added in the last 7 days" value={recentlyAddedCount} icon={UserPlus} />
      </div>

      <div className="mt-10">
        <h2 className="font-display text-lg font-semibold text-ink">Donation activity</h2>
        <div className="mt-4 grid gap-5 lg:grid-cols-3">
          <div>
            <h3 className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-graphite">
              <Clock size={13} aria-hidden="true" />
              Pending matches ({pendingMatches.length})
            </h3>
            <div className="mt-3 space-y-3">
              {pendingMatches.length === 0 && <p className="text-sm text-graphite">Nothing awaiting your decision.</p>}
              {pendingMatches.map((match) => {
                const request = requestForMatch(match);
                const offer = offerById(match.donorOfferId);
                if (!request || !offer) return null;
                return (
                  <button
                    key={match.id}
                    onClick={() => openMatch(match, "review")}
                    className="block w-full rounded-lg border border-ink/10 bg-white/60 p-3 text-left shadow-card transition-shadow duration-300 hover:shadow-card-hover"
                  >
                    <p className="font-medium text-ink">{request.childName}</p>
                    <p className="mt-0.5 text-xs text-graphite">{offer.itemDescription}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <Badge tone={MATCH_STATUS_TONE[match.status]}>{MATCH_STATUS_LABEL[match.status]}</Badge>
                      <span className="font-mono text-[10px] text-graphite">{new Date(match.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-graphite">
              <Truck size={13} aria-hidden="true" />
              Active donations ({activeMatches.length})
            </h3>
            <div className="mt-3 space-y-3">
              {activeMatches.length === 0 && <p className="text-sm text-graphite">Nothing in progress right now.</p>}
              {activeMatches.map((match) => {
                const request = requestForMatch(match);
                const offer = offerById(match.donorOfferId);
                if (!request || !offer) return null;
                return (
                  <button
                    key={match.id}
                    onClick={() => openMatch(match, "details")}
                    className="block w-full rounded-lg border border-ink/10 bg-white/60 p-3 text-left shadow-card transition-shadow duration-300 hover:shadow-card-hover"
                  >
                    <p className="font-medium text-ink">{request.childName}</p>
                    <p className="mt-0.5 text-xs text-graphite">{offer.itemDescription}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <Badge tone={MATCH_STATUS_TONE[match.status]}>{MATCH_STATUS_LABEL[match.status]}</Badge>
                      <span className="font-mono text-[10px] text-graphite">{new Date(match.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <h3 className="flex items-center gap-1.5 font-mono text-xs font-semibold uppercase tracking-wide text-graphite">
              <CheckCircle2 size={13} aria-hidden="true" />
              Completed donations ({completedMatches.length})
            </h3>
            <div className="mt-3 space-y-3">
              {completedMatches.length === 0 && <p className="text-sm text-graphite">No donations completed yet.</p>}
              {completedMatches.map((match) => {
                const request = requestForMatch(match);
                const offer = offerById(match.donorOfferId);
                if (!request || !offer) return null;
                return (
                  <button
                    key={match.id}
                    onClick={() => openMatch(match, "details")}
                    className="block w-full rounded-lg border border-ink/10 bg-white/60 p-3 text-left shadow-card transition-shadow duration-300 hover:shadow-card-hover"
                  >
                    <p className="font-medium text-ink">{request.childName}</p>
                    <p className="mt-0.5 text-xs text-graphite">{offer.itemDescription}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <Badge tone={MATCH_STATUS_TONE[match.status]}>{MATCH_STATUS_LABEL[match.status]}</Badge>
                      <span className="font-mono text-[10px] text-graphite">{new Date(match.updatedAt).toLocaleDateString()}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-10 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-graphite" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by name"
            aria-label="Search children by name"
            className="w-full rounded-md border border-ink/20 bg-white py-2.5 pl-9 pr-3 text-sm text-ink focus-visible:border-pine"
          />
        </div>
        <select value={ageFilter} onChange={(event) => setAgeFilter(event.target.value as AgeFilter)} aria-label="Filter by age" className="rounded-md border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus-visible:border-pine">
          {AGE_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select value={donationFilter} onChange={(event) => setDonationFilter(event.target.value as DonationFilter)} aria-label="Filter by donation status" className="rounded-md border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus-visible:border-pine">
          {DONATION_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select value={scanFilter} onChange={(event) => setScanFilter(event.target.value as ScanFilter)} aria-label="Filter by scan status" className="rounded-md border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus-visible:border-pine">
          {SCAN_FILTERS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <select value={sortBy} onChange={(event) => setSortBy(event.target.value as SortBy)} aria-label="Sort children" className="rounded-md border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus-visible:border-pine">
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
        <div className="flex overflow-hidden rounded-md border border-ink/20" role="group" aria-label="Change view">
          <button onClick={() => setViewMode("cards")} aria-pressed={viewMode === "cards"} className={`p-2.5 ${viewMode === "cards" ? "bg-ink text-chalk" : "bg-white text-ink hover:bg-ink/5"}`} aria-label="Card view">
            <LayoutGrid size={16} />
          </button>
          <button onClick={() => setViewMode("table")} aria-pressed={viewMode === "table"} className={`p-2.5 ${viewMode === "table" ? "bg-ink text-chalk" : "bg-white text-ink hover:bg-ink/5"}`} aria-label="Table view">
            <TableIcon size={16} />
          </button>
        </div>
      </div>

      {children.length === 0 && (
        <div className="mt-8 rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
          <p className="text-graphite">No children added yet.</p>
          <Button onClick={() => setChildFormTarget("new")} className="mt-5">Add your first child</Button>
        </div>
      )}

      {children.length > 0 && filteredChildren.length === 0 && (
        <p className="mt-10 text-center text-graphite">No records match those filters.</p>
      )}

      {viewMode === "cards" && filteredChildren.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredChildren.map((child) => {
            const status = donationStatusForChild(child.id);
            const lastScan = lastScanDate(child.id);
            return (
              <Card key={child.id} interactive className="flex flex-col">
                <button onClick={() => setDetailChild(child)} className="flex items-center gap-3 text-left">
                  {child.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={child.photoDataUrl} alt={`Photo of ${child.fullName}`} loading="lazy" className="h-12 w-12 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-pine/10 font-display text-lg font-semibold text-pine">
                      {child.fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-display text-lg font-semibold text-ink">{child.fullName}</p>
                    <p className="text-sm text-graphite">Age {child.age}</p>
                  </div>
                </button>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Badge tone="pine">Clothing {child.clothingSize}</Badge>
                  {child.shoeSize && <Badge tone="graphite">Shoe {child.shoeSize}</Badge>}
                  {status !== "none" && <Badge tone="marigold">Awaiting donation</Badge>}
                </div>
                <p className="mt-3 font-mono text-xs text-graphite">
                  {lastScan ? `Last scanned ${DATE_FORMAT.format(new Date(lastScan))}` : "Never scanned"} · Added {DATE_FORMAT.format(new Date(child.dateAdded))}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 pt-2">
                  <Button variant="secondary" onClick={() => setDetailChild(child)} className="px-2 py-2 text-xs">
                    <Eye size={13} aria-hidden="true" /> Details
                  </Button>
                  <Button variant="secondary" onClick={() => router.push(`/scan?childId=${child.id}`)} className="px-2 py-2 text-xs">
                    <ScanLine size={13} aria-hidden="true" /> Scan
                  </Button>
                  <Button variant="secondary" onClick={() => setDonationFormTarget(child)} className="px-2 py-2 text-xs">
                    <HeartHandshake size={13} aria-hidden="true" /> Donate
                  </Button>
                  <Button variant="secondary" onClick={() => setChildFormTarget(child)} className="px-2 py-2 text-xs">
                    <Pencil size={13} aria-hidden="true" /> Edit
                  </Button>
                </div>
                <button onClick={() => setPendingDelete(child)} className="mt-2 flex items-center justify-center gap-1.5 rounded-md border border-berry/30 px-2 py-2 text-xs font-semibold text-berry hover:bg-berry/10">
                  <Trash2 size={13} aria-hidden="true" /> Delete child
                </button>
              </Card>
            );
          })}
        </div>
      )}

      {viewMode === "table" && filteredChildren.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-xl2 border border-ink/10 bg-white/60 shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-xs uppercase tracking-wide text-graphite">
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Age</th>
                <th scope="col" className="px-4 py-3">Clothing</th>
                <th scope="col" className="px-4 py-3">Shoe</th>
                <th scope="col" className="px-4 py-3">Donation</th>
                <th scope="col" className="px-4 py-3">Last scan</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredChildren.map((child) => {
                const status = donationStatusForChild(child.id);
                const lastScan = lastScanDate(child.id);
                return (
                  <tr key={child.id} className="border-b border-ink/5 last:border-0">
                    <td className="px-4 py-3 font-medium text-ink">
                      <button onClick={() => setDetailChild(child)} className="hover:underline">{child.fullName}</button>
                    </td>
                    <td className="px-4 py-3 font-mono text-graphite">{child.age}</td>
                    <td className="px-4 py-3 font-mono text-graphite">{child.clothingSize}</td>
                    <td className="px-4 py-3 font-mono text-graphite">{child.shoeSize ?? "—"}</td>
                    <td className="px-4 py-3">{status !== "none" ? <Badge tone="marigold">Awaiting</Badge> : <span className="text-graphite">—</span>}</td>
                    <td className="px-4 py-3 font-mono text-graphite">{lastScan ? DATE_FORMAT.format(new Date(lastScan)) : "Never"}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button onClick={() => setDetailChild(child)} aria-label={`View ${child.fullName}`} className="rounded p-1.5 text-ink hover:bg-ink/5"><Eye size={15} /></button>
                        <button onClick={() => router.push(`/scan?childId=${child.id}`)} aria-label={`Scan ${child.fullName}`} className="rounded p-1.5 text-ink hover:bg-ink/5"><ScanLine size={15} /></button>
                        <button onClick={() => setDonationFormTarget(child)} aria-label={`Request donation for ${child.fullName}`} className="rounded p-1.5 text-ink hover:bg-ink/5"><HeartHandshake size={15} /></button>
                        <button onClick={() => setChildFormTarget(child)} aria-label={`Edit ${child.fullName}`} className="rounded p-1.5 text-ink hover:bg-ink/5"><Pencil size={15} /></button>
                        <button onClick={() => setPendingDelete(child)} aria-label={`Delete ${child.fullName}`} className="rounded p-1.5 text-berry hover:bg-berry/10"><Trash2 size={15} /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-[2fr,1fr]">
        <Card>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
            <Activity size={17} aria-hidden="true" />
            Recent activity
          </h2>
          {activity.length === 0 ? (
            <p className="mt-3 text-graphite">Nothing logged yet. Add a child or run a scan to get started.</p>
          ) : (
            <ul className="mt-4 space-y-3">
              {activity.map((item) => (
                <li key={item.id} className="flex items-start gap-3 border-b border-ink/5 pb-3 last:border-0 last:pb-0">
                  <Activity size={16} className="mt-0.5 flex-shrink-0 text-pine" aria-hidden="true" />
                  <div>
                    <p className="text-sm text-ink">{item.label}</p>
                    <p className="font-mono text-xs text-graphite">{new Date(item.timestamp).toLocaleString()}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
            <Bell size={17} aria-hidden="true" />
            Needs attention
          </h2>
          {notifications.length === 0 ? (
            <p className="mt-3 text-sm text-graphite">You&apos;re caught up, nothing waiting on you.</p>
          ) : (
            <ul className="mt-3 space-y-2.5">
              {notifications.map((notification) => (
                <li key={notification.id} className="text-sm text-ink">{notification.text}</li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {childFormTarget && (
        <ChildFormModal
          child={childFormTarget === "new" ? undefined : childFormTarget}
          onClose={() => setChildFormTarget(null)}
          onSaved={() => {
            setChildFormTarget(null);
            refreshAll();
          }}
        />
      )}

      {donationFormTarget && (
        <DonationRequestFormModal
          initialChild={donationFormTarget === "blank" ? undefined : donationFormTarget}
          onClose={() => setDonationFormTarget(null)}
          onSaved={() => {
            setDonationFormTarget(null);
            refreshAll();
          }}
        />
      )}

      {detailChild && (
        <ChildDetailPanel
          child={detailChild}
          scans={scansForChild(detailChild.id)}
          requests={requestsForChild(detailChild.id)}
          onClose={() => setDetailChild(null)}
          onScan={() => {
            const id = detailChild.id;
            setDetailChild(null);
            router.push(`/scan?childId=${id}`);
          }}
          onEdit={() => {
            setChildFormTarget(detailChild);
            setDetailChild(null);
          }}
          onRequestDonation={() => {
            setDonationFormTarget(detailChild);
            setDetailChild(null);
          }}
        />
      )}

      {acceptModal && (
        <AcceptDonationModal
          request={acceptModal.request}
          match={acceptModal.match}
          offer={acceptModal.offer}
          allMatchesForRequest={acceptModal.allMatchesForRequest}
          initialStep={acceptModal.initialStep}
          onClose={() => setAcceptModal(null)}
          onUpdated={refreshAll}
        />
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 animate-fade-in">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-sm rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in">
            <h2 id="delete-title" className="font-display text-lg font-semibold text-ink">Remove {pendingDelete.fullName}?</h2>
            <p className="mt-2 text-sm text-graphite">This deletes their record and photo. It can&apos;t be undone.</p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPendingDelete(null)}>Cancel</Button>
              <Button variant="danger" onClick={confirmDelete}>Delete</Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
