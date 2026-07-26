"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Search, LayoutGrid, Table as TableIcon, Pencil, Trash2, Users, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import ChildFormModal from "@/components/ChildFormModal";
import { useToast } from "@/components/ToastProvider";
import { deleteChild, getAllChildren } from "@/lib/db";
import { Child } from "@/lib/types";

type ViewMode = "cards" | "table";
type AgeFilter = "all" | "0-2" | "3-5" | "6-9" | "10-14" | "15-21";

const AGE_FILTERS: { value: AgeFilter; label: string }[] = [
  { value: "all", label: "All ages" },
  { value: "0-2", label: "0 to 2" },
  { value: "3-5", label: "3 to 5" },
  { value: "6-9", label: "6 to 9" },
  { value: "10-14", label: "10 to 14" },
  { value: "15-21", label: "15 to 21" },
];

function matchesAgeFilter(age: number, filter: AgeFilter): boolean {
  if (filter === "all") return true;
  const [min, max] = filter.split("-").map(Number);
  return age >= min && age <= max;
}

export default function ChildrenPage() {
  const { notify } = useToast();
  const [children, setChildren] = useState<Child[] | null>(null);
  const [query, setQuery] = useState("");
  const [ageFilter, setAgeFilter] = useState<AgeFilter>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("cards");
  const [modalChild, setModalChild] = useState<Child | "new" | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Child | null>(null);

  async function refresh() {
    const all = await getAllChildren();
    setChildren(all.sort((a, b) => a.fullName.localeCompare(b.fullName)));
  }

  useEffect(() => {
    refresh();
  }, []);

  const filtered = useMemo(() => {
    if (!children) return [];
    const normalizedQuery = query.trim().toLowerCase();
    return children.filter((child) => {
      const matchesName = normalizedQuery === "" || child.fullName.toLowerCase().includes(normalizedQuery);
      return matchesName && matchesAgeFilter(child.age, ageFilter);
    });
  }, [children, query, ageFilter]);

  async function confirmDelete() {
    if (!pendingDelete) return;
    await deleteChild(pendingDelete.id);
    notify("success", `Removed ${pendingDelete.fullName} from your records.`);
    setPendingDelete(null);
    refresh();
  }

  if (children === null) {
    return (
      <div className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-5 py-24 text-graphite">
        <Loader2 className="animate-spin" size={18} aria-hidden="true" />
        <span className="font-mono text-sm">Loading records…</span>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-5 py-12">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-ink">Child records</h1>
          <p className="mt-2 text-graphite">Every kid you&apos;re tracking, with sizes kept current as they grow.</p>
        </div>
        <Button onClick={() => setModalChild("new")}>
          <Plus size={16} aria-hidden="true" />
          Add child
        </Button>
      </div>

      {children.length > 0 && (
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[220px]">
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
          <select
            value={ageFilter}
            onChange={(event) => setAgeFilter(event.target.value as AgeFilter)}
            aria-label="Filter by age"
            className="rounded-md border border-ink/20 bg-white px-3 py-2.5 text-sm text-ink focus-visible:border-pine"
          >
            {AGE_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="flex overflow-hidden rounded-md border border-ink/20" role="group" aria-label="Change view">
            <button
              onClick={() => setViewMode("cards")}
              aria-pressed={viewMode === "cards"}
              className={`p-2.5 ${viewMode === "cards" ? "bg-ink text-chalk" : "bg-white text-ink hover:bg-ink/5"}`}
              aria-label="Card view"
            >
              <LayoutGrid size={16} />
            </button>
            <button
              onClick={() => setViewMode("table")}
              aria-pressed={viewMode === "table"}
              className={`p-2.5 ${viewMode === "table" ? "bg-ink text-chalk" : "bg-white text-ink hover:bg-ink/5"}`}
              aria-label="Table view"
            >
              <TableIcon size={16} />
            </button>
          </div>
        </div>
      )}

      {children.length === 0 && (
        <div className="mt-8 rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink/5 text-graphite">
            <Users size={22} aria-hidden="true" />
          </div>
          <h3 className="mt-4 font-display text-lg font-semibold text-ink">No children added yet</h3>
          <p className="mx-auto mt-2 max-w-sm text-graphite">
            Add a child to store their sizes, notes, and a photo in one place. You can edit or
            remove records anytime.
          </p>
          <Button onClick={() => setModalChild("new")} className="mt-5">
            Add your first child
          </Button>
        </div>
      )}

      {children.length > 0 && filtered.length === 0 && (
        <p className="mt-10 text-center text-graphite">No records match that search.</p>
      )}

      {viewMode === "cards" && filtered.length > 0 && (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((child) => (
            <Card key={child.id} interactive className="flex flex-col">
              <div className="flex items-center gap-3">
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
                  <p className="text-sm text-graphite">Age {child.age}{child.gender ? ` · ${child.gender}` : ""}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <Badge tone="pine">Clothing {child.clothingSize}</Badge>
                {child.shoeSize && <Badge tone="graphite">Shoe {child.shoeSize}</Badge>}
              </div>
              {child.notes && <p className="mt-3 text-sm text-graphite">{child.notes}</p>}
              <p className="mt-3 font-mono text-xs text-graphite">
                Added {new Date(child.dateAdded).toLocaleDateString()}
              </p>
              <div className="mt-4 flex gap-2 pt-2">
                <Button variant="secondary" onClick={() => setModalChild(child)} className="flex-1">
                  <Pencil size={14} aria-hidden="true" />
                  Edit
                </Button>
                <Button variant="danger" onClick={() => setPendingDelete(child)} className="flex-1">
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {viewMode === "table" && filtered.length > 0 && (
        <div className="mt-8 overflow-x-auto rounded-xl2 border border-ink/10 bg-white/60 shadow-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-ink/10 text-xs uppercase tracking-wide text-graphite">
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Age</th>
                <th scope="col" className="px-4 py-3">Clothing</th>
                <th scope="col" className="px-4 py-3">Shoe</th>
                <th scope="col" className="px-4 py-3">Added</th>
                <th scope="col" className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((child) => (
                <tr key={child.id} className="border-b border-ink/5 last:border-0">
                  <td className="px-4 py-3 font-medium text-ink">{child.fullName}</td>
                  <td className="px-4 py-3 font-mono text-graphite">{child.age}</td>
                  <td className="px-4 py-3 font-mono text-graphite">{child.clothingSize}</td>
                  <td className="px-4 py-3 font-mono text-graphite">{child.shoeSize ?? "—"}</td>
                  <td className="px-4 py-3 font-mono text-graphite">{new Date(child.dateAdded).toLocaleDateString()}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setModalChild(child)} aria-label={`Edit ${child.fullName}`} className="rounded p-1.5 text-ink hover:bg-ink/5">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => setPendingDelete(child)} aria-label={`Delete ${child.fullName}`} className="rounded p-1.5 text-berry hover:bg-berry/10">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalChild && (
        <ChildFormModal
          child={modalChild === "new" ? undefined : modalChild}
          onClose={() => setModalChild(null)}
          onSaved={() => {
            setModalChild(null);
            refresh();
          }}
        />
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 animate-fade-in">
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-title" className="w-full max-w-sm rounded-xl2 bg-chalk p-6 shadow-card-hover animate-scale-in">
            <h2 id="delete-title" className="font-display text-lg font-semibold text-ink">
              Remove {pendingDelete.fullName}?
            </h2>
            <p className="mt-2 text-sm text-graphite">This deletes their record and photo. It can&apos;t be undone.</p>
            <div className="mt-5 flex justify-end gap-3">
              <Button variant="secondary" onClick={() => setPendingDelete(null)}>
                Cancel
              </Button>
              <Button variant="danger" onClick={confirmDelete}>
                Delete
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
