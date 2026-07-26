"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Loader2,
  Search,
  Plus,
  Pencil,
  Repeat,
  ScanLine,
  Trash2,
  ShieldAlert,
  ShieldCheck,
  History,
  Camera,
  ImageIcon,
  SkipForward,
} from "lucide-react";
import CameraCapture from "@/components/CameraCapture";
import ChildFormModal from "@/components/ChildFormModal";
import PhotoUploadCard from "@/components/PhotoUploadCard";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import Badge from "@/components/ui/Badge";
import { useToast } from "@/components/ToastProvider";
import { deleteScan, getAllChildren, getScansForChild, putChild, putScan } from "@/lib/db";
import { RawMeasurement, ScanPhotos } from "@/lib/snapmeasure";
import { estimateSizeFromPhoto } from "@/lib/sizeEstimate";
import { estimateShoeSizeForHeight } from "@/lib/sizes";
import { sortScansByDate } from "@/lib/growth";
import { Child, Scan, ScanSource, SizeEstimate } from "@/lib/types";

type ScanMode = ScanSource;
type ScanStage = "setup" | "camera-front" | "camera-side" | "camera-back" | "analyzing" | "result" | "error";

type PhotoBundle = {
  front: string | null;
  side: string | null;
  back: string | null;
};

const EMPTY_PHOTOS: PhotoBundle = { front: null, side: null, back: null };
const DATE_FORMAT = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

export default function ScanPage() {
  return (
    <Suspense fallback={null}>
      <ScanPageContent />
    </Suspense>
  );
}

function ScanPageContent() {
  const { notify } = useToast();
  const searchParams = useSearchParams();
  const requestedChildId = searchParams.get("childId");
  const [children, setChildren] = useState<Child[] | null>(null);
  const [activeChildId, setActiveChildId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [childFormMode, setChildFormMode] = useState<"new" | "edit" | null>(null);

  const [scans, setScans] = useState<Scan[]>([]);
  const [scanMode, setScanMode] = useState<ScanMode>("camera");
  const [scanStage, setScanStage] = useState<ScanStage>("setup");
  const [photos, setPhotos] = useState<PhotoBundle>(EMPTY_PHOTOS);
  const [result, setResult] = useState<RawMeasurement | null>(null);
  const [sizeEstimate, setSizeEstimate] = useState<SizeEstimate | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  async function refreshChildren() {
    const all = await getAllChildren();
    setChildren(all.sort((a, b) => a.fullName.localeCompare(b.fullName)));
  }

  useEffect(() => {
    refreshChildren();
  }, []);

  useEffect(() => {
    if (requestedChildId && children?.some((child) => child.id === requestedChildId)) {
      setActiveChildId(requestedChildId);
    }
  }, [requestedChildId, children]);

  const activeChild = useMemo(
    () => children?.find((child) => child.id === activeChildId) ?? null,
    [children, activeChildId]
  );

  async function refreshScans(childId: string) {
    const all = await getScansForChild(childId);
    setScans(sortScansByDate(all).reverse());
  }

  function resetScanFlow() {
    setPhotos(EMPTY_PHOTOS);
    setResult(null);
    setSizeEstimate(null);
    setScanStage("setup");
  }

  useEffect(() => {
    if (activeChildId) {
      refreshScans(activeChildId);
      resetScanFlow();
    } else {
      setScans([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeChildId]);

  const filteredChildren = useMemo(() => {
    if (!children) return [];
    const normalized = query.trim().toLowerCase();
    if (!normalized) return children;
    return children.filter((child) => child.fullName.toLowerCase().includes(normalized));
  }, [children, query]);

  function handleChildSaved(child: Child) {
    setChildFormMode(null);
    refreshChildren().then(() => setActiveChildId(child.id));
  }

  function switchMode(mode: ScanMode) {
    if (mode === scanMode) return;
    setScanMode(mode);
    resetScanFlow();
  }

  async function runAnalysis(bundle: { front: string; side: string; back?: string }) {
    if (!activeChild) return;
    setScanStage("analyzing");
    try {
      const scanPhotos: ScanPhotos = { front: bundle.front, side: bundle.side, back: bundle.back };
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ photos: scanPhotos, history: scans }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.message ?? "SnapMeasure could not read those photos.");
        setScanStage("error");
        notify("error", "That scan didn't go through.");
        return;
      }

      const measurement = data as RawMeasurement;
      setResult(measurement);

      const additionalPhotoCount = 1 + (bundle.back ? 1 : 0);
      const estimate = await estimateSizeFromPhoto(bundle.front, measurement.size, additionalPhotoCount);
      setSizeEstimate(estimate);

      const scanRecord: Scan = {
        id: crypto.randomUUID(),
        childId: activeChild.id,
        capturedAt: new Date().toISOString(),
        heightCm: measurement.heightCm,
        chestCm: measurement.chestCm,
        waistCm: measurement.waistCm,
        inseamCm: measurement.inseamCm,
        size: measurement.size,
        estimatedShoeSize: estimateShoeSizeForHeight(measurement.heightCm),
        confidence: estimate.confidence,
        photoDataUrl: bundle.front,
        sidePhotoDataUrl: bundle.side,
        backPhotoDataUrl: bundle.back,
        source: scanMode,
        notes: estimate.mismatchWithEntered
          ? `Photo suggested size ${estimate.estimatedSize} instead of the measured ${measurement.size}.`
          : undefined,
      };
      await putScan(scanRecord);
      await refreshScans(activeChild.id);

      setScanStage("result");
      notify("success", "Scan saved to the profile.");
    } catch {
      setErrorMessage("The connection to SnapMeasure dropped mid-scan. Check your connection and try again.");
      setScanStage("error");
      notify("error", "Connection dropped during the scan.");
    }
  }

  async function acceptSuggestedSize() {
    if (!activeChild || !result) return;
    await putChild({
      ...activeChild,
      clothingSize: result.size,
      shoeSize: estimateShoeSizeForHeight(result.heightCm),
      updatedAt: new Date().toISOString(),
    });
    notify("success", `${activeChild.fullName}'s profile updated to size ${result.size}.`);
    refreshChildren();
  }

  async function removeScan(scan: Scan) {
    await deleteScan(scan.id);
    notify("success", "Scan removed.");
    if (activeChildId) refreshScans(activeChildId);
  }

  const lastScan = scans[0];
  const canAnalyzeUpload = Boolean(photos.front && photos.side);
  const processingLocked = scanStage === "analyzing" || scanStage === "result";

  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink">Scan &amp; Verify</h1>
      <p className="mt-2 text-graphite">
        Pick a child, scan them with the camera or upload photos, and see the results land on their profile.
      </p>

      {children === null && <p className="mt-8 text-graphite">Loading…</p>}

      {children !== null && !activeChild && (
        <div className="mt-8">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-graphite" aria-hidden="true" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search children by name"
                aria-label="Search children by name"
                className="w-full rounded-md border border-ink/20 bg-white py-2.5 pl-9 pr-3 text-sm text-ink focus-visible:border-pine"
              />
            </div>
            <Button onClick={() => setChildFormMode("new")}>
              <Plus size={16} aria-hidden="true" />
              Add new child
            </Button>
          </div>

          {children.length === 0 && (
            <div className="mt-8 rounded-xl2 border border-dashed border-ink/20 bg-white/40 px-6 py-14 text-center">
              <p className="text-graphite">No children added yet. Add one to start scanning.</p>
              <Button onClick={() => setChildFormMode("new")} className="mt-5">
                Add your first child
              </Button>
            </div>
          )}

          {children.length > 0 && filteredChildren.length === 0 && (
            <p className="mt-8 text-center text-graphite">No children match that search.</p>
          )}

          {filteredChildren.length > 0 && (
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {filteredChildren.map((child) => (
                <button
                  key={child.id}
                  onClick={() => setActiveChildId(child.id)}
                  className="flex items-center gap-3 rounded-xl2 border border-ink/10 bg-white/60 p-4 text-left shadow-card transition-shadow duration-300 hover:shadow-card-hover"
                >
                  {child.photoDataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={child.photoDataUrl} alt="" loading="lazy" className="h-12 w-12 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-pine/10 font-display text-lg font-semibold text-pine">
                      {child.fullName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <p className="font-display font-semibold text-ink">{child.fullName}</p>
                    <p className="text-sm text-graphite">
                      Age {child.age} · Clothing {child.clothingSize}
                      {child.shoeSize ? ` · Shoe ${child.shoeSize}` : ""}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {activeChild && (
        <div className="mt-8">
          <Card className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {activeChild.photoDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={activeChild.photoDataUrl} alt="" className="h-14 w-14 rounded-full object-cover" />
              ) : (
                <div className="flex h-14 w-14 items-center justify-center rounded-full bg-pine/10 font-display text-xl font-semibold text-pine">
                  {activeChild.fullName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="font-display text-lg font-semibold text-ink">{activeChild.fullName}</p>
                <p className="text-sm text-graphite">Age {activeChild.age}</p>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  <Badge tone="pine">Clothing {activeChild.clothingSize}</Badge>
                  {activeChild.shoeSize && <Badge tone="graphite">Shoe {activeChild.shoeSize}</Badge>}
                  <Badge tone="graphite">
                    {lastScan ? `Last scanned ${DATE_FORMAT.format(new Date(lastScan.capturedAt))}` : "Never scanned"}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button variant="secondary" onClick={() => setChildFormMode("edit")}>
                <Pencil size={14} aria-hidden="true" />
                Edit info
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setActiveChildId(null);
                  resetScanFlow();
                }}
              >
                <Repeat size={14} aria-hidden="true" />
                Switch child
              </Button>
            </div>
          </Card>

          <div className="mt-6">
            {!processingLocked && scanStage !== "error" && (
              <div
                role="tablist"
                aria-label="Scan method"
                className="mb-5 inline-flex rounded-lg border border-ink/15 bg-white/60 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={scanMode === "camera"}
                  onClick={() => switchMode("camera")}
                  className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                    scanMode === "camera" ? "bg-ink text-chalk" : "text-graphite hover:text-ink"
                  }`}
                >
                  <Camera size={15} aria-hidden="true" />
                  Scan with camera
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={scanMode === "upload"}
                  onClick={() => switchMode("upload")}
                  className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-sm font-medium transition-colors duration-200 ${
                    scanMode === "upload" ? "bg-ink text-chalk" : "text-graphite hover:text-ink"
                  }`}
                >
                  <ImageIcon size={15} aria-hidden="true" />
                  Upload photos
                </button>
              </div>
            )}

            {scanMode === "camera" && scanStage === "setup" && (
              <div className="rounded-xl2 border border-ink/15 bg-white/40 p-6 text-center">
                <p className="text-graphite">
                  Stand {activeChild.fullName} against a plain wall, phone or laptop camera at
                  chest height, about six feet back. Front and side photos, no tape measure.
                </p>
                <Button onClick={() => setScanStage("camera-front")} className="mt-5">
                  <ScanLine size={16} aria-hidden="true" />
                  Start scan
                </Button>
              </div>
            )}

            {scanMode === "upload" && scanStage === "setup" && (
              <div>
                <p className="text-graphite">
                  Upload up to three photos of {activeChild.fullName}: front and side are required,
                  a back photo is optional but improves accuracy.
                </p>
                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <PhotoUploadCard
                    pose="front"
                    label="Front view"
                    required
                    guidance="Standing upright, full body, arms relaxed, plain background preferred."
                    value={photos.front ?? undefined}
                    onChange={(dataUrl) => setPhotos((current) => ({ ...current, front: dataUrl }))}
                  />
                  <PhotoUploadCard
                    pose="side"
                    label="Side view"
                    required
                    guidance="Turn 90 degrees, full body, camera at waist or chest height."
                    value={photos.side ?? undefined}
                    onChange={(dataUrl) => setPhotos((current) => ({ ...current, side: dataUrl }))}
                  />
                  <PhotoUploadCard
                    pose="back"
                    label="Back view"
                    required={false}
                    guidance="Optional. Improves the accuracy of the estimate."
                    value={photos.back ?? undefined}
                    onChange={(dataUrl) => setPhotos((current) => ({ ...current, back: dataUrl }))}
                  />
                </div>
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <p className="font-mono text-xs text-graphite">
                    {[photos.front, photos.side, photos.back].filter(Boolean).length} of 3 photos added
                  </p>
                  <Button
                    onClick={() => {
                      if (photos.front && photos.side) {
                        runAnalysis({ front: photos.front, side: photos.side, back: photos.back ?? undefined });
                      }
                    }}
                    disabled={!canAnalyzeUpload}
                  >
                    <ScanLine size={16} aria-hidden="true" />
                    Analyze photos
                  </Button>
                  {!canAnalyzeUpload && (
                    <span className="text-xs text-graphite">Add the front and side photos to continue.</span>
                  )}
                </div>
              </div>
            )}

            {scanMode === "camera" && scanStage === "camera-front" && (
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">Facing the camera</h2>
                <p className="mt-1 text-graphite">Arms relaxed at the sides, feet together, looking straight ahead.</p>
                <div className="mt-4">
                  <CameraCapture
                    instructions={`Center ${activeChild.fullName} in the frame, then capture.`}
                    onConfirm={(dataUrl) => {
                      setPhotos((current) => ({ ...current, front: dataUrl }));
                      setScanStage("camera-side");
                    }}
                    onCancel={() => setScanStage("setup")}
                  />
                </div>
              </div>
            )}

            {scanMode === "camera" && scanStage === "camera-side" && (
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">From the side</h2>
                <p className="mt-1 text-graphite">Turn 90 degrees, same spot, same distance from the wall.</p>
                <div className="mt-4">
                  <CameraCapture
                    instructions={`Center ${activeChild.fullName} in the frame, then capture.`}
                    onConfirm={(dataUrl) => {
                      setPhotos((current) => ({ ...current, side: dataUrl }));
                      setScanStage("camera-back");
                    }}
                    onCancel={() => setScanStage("camera-front")}
                  />
                </div>
              </div>
            )}

            {scanMode === "camera" && scanStage === "camera-back" && (
              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-ink">From the back (optional)</h2>
                    <p className="mt-1 text-graphite">Adds a bit more accuracy to the estimate. You can skip this.</p>
                  </div>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      if (photos.front && photos.side) {
                        runAnalysis({ front: photos.front, side: photos.side });
                      }
                    }}
                  >
                    <SkipForward size={14} aria-hidden="true" />
                    Skip
                  </Button>
                </div>
                <div className="mt-4">
                  <CameraCapture
                    instructions={`Center ${activeChild.fullName} in the frame, then capture.`}
                    onConfirm={(dataUrl) => {
                      if (photos.front && photos.side) {
                        runAnalysis({ front: photos.front, side: photos.side, back: dataUrl });
                      }
                    }}
                    onCancel={() => setScanStage("camera-side")}
                  />
                </div>
              </div>
            )}

            {scanStage === "analyzing" && (
              <div className="flex flex-col items-center gap-3 rounded-xl2 border border-ink/15 bg-white/40 p-10 text-center">
                <Loader2 className="animate-spin text-pine" size={28} aria-hidden="true" />
                <p className="font-mono text-sm text-graphite">Reading the photos against SnapMeasure&apos;s model…</p>
              </div>
            )}

            {scanStage === "error" && (
              <div className="rounded-xl2 border border-berry/30 bg-berry/5 p-6">
                <p className="leading-relaxed text-ink">{errorMessage}</p>
                <Button
                  onClick={() => setScanStage(scanMode === "camera" ? "camera-front" : "setup")}
                  variant="secondary"
                  className="mt-6"
                >
                  Try again
                </Button>
              </div>
            )}

            {scanStage === "result" && result && (
              <div className="rounded-xl2 border border-pine/25 bg-pine/5 p-6">
                <div className="flex items-center gap-2 font-mono text-sm text-graphite">
                  <CheckCircle2 size={16} className="text-pine" aria-hidden="true" />
                  Scan saved to {activeChild.fullName}&apos;s profile
                </div>

                <div className="mt-4 flex gap-3">
                  {[photos.front, photos.side, photos.back].filter(Boolean).map((src, index) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={index}
                      src={src as string}
                      alt=""
                      className="h-16 w-16 rounded-md object-cover"
                    />
                  ))}
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-4 font-mono text-ink sm:grid-cols-4">
                  <div>
                    <dt className="text-xs text-graphite">Height</dt>
                    <dd className="text-lg font-semibold">{result.heightCm} cm</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Chest</dt>
                    <dd className="text-lg font-semibold">{result.chestCm} cm</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Waist</dt>
                    <dd className="text-lg font-semibold">{result.waistCm} cm</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-graphite">Inseam</dt>
                    <dd className="text-lg font-semibold">{result.inseamCm} cm</dd>
                  </div>
                </dl>
                <p className="mt-4 text-ink">
                  Estimated clothing size: <span className="font-mono font-semibold">{result.size}</span>
                  {" · "}Estimated shoe size:{" "}
                  <span className="font-mono font-semibold">{estimateShoeSizeForHeight(result.heightCm)}</span>
                </p>

                {sizeEstimate && (
                  <div
                    className={`mt-4 flex items-start gap-2.5 rounded-md border px-4 py-3 text-sm ${
                      sizeEstimate.mismatchWithEntered ? "border-marigold/40 bg-marigold/10 text-ink" : "border-pine/30 bg-pine/10 text-pine"
                    }`}
                  >
                    {sizeEstimate.mismatchWithEntered ? (
                      <ShieldAlert size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    ) : (
                      <ShieldCheck size={18} className="mt-0.5 flex-shrink-0" aria-hidden="true" />
                    )}
                    <div>
                      <p className="font-medium">
                        {sizeEstimate.mismatchWithEntered
                          ? `The photos lean toward size ${sizeEstimate.estimatedSize} instead of ${result.size}.`
                          : `The photos confirm size ${result.size}.`}
                      </p>
                      <p className="mt-0.5 text-xs opacity-80">
                        {Math.round(sizeEstimate.confidence * 100)}% confidence. This is an
                        AI-generated estimate, not a substitute for measuring.
                      </p>
                    </div>
                  </div>
                )}

                {activeChild.clothingSize !== result.size && (
                  <div className="mt-4 rounded-md border border-ink/15 bg-white/60 px-4 py-3 text-sm text-ink">
                    On file: size {activeChild.clothingSize}. This scan suggests {result.size}.
                    <Button onClick={acceptSuggestedSize} className="ml-3 px-3 py-1.5 text-xs">
                      Update profile to {result.size}
                    </Button>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap gap-3">
                  <Button variant="secondary" onClick={resetScanFlow}>
                    Scan again
                  </Button>
                  <Button variant="ghost" onClick={resetScanFlow}>
                    Done for now
                  </Button>
                </div>
              </div>
            )}
          </div>

          <div className="mt-10">
            <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <History size={17} aria-hidden="true" />
              Scan history
            </h2>
            {scans.length === 0 ? (
              <p className="mt-2 text-graphite">No scans yet for {activeChild.fullName}.</p>
            ) : (
              <ul className="mt-4 space-y-3">
                {scans.map((scan, index) => {
                  const previous = scans[index + 1];
                  const delta = previous ? Math.round((scan.heightCm - previous.heightCm) * 10) / 10 : null;
                  return (
                    <li key={scan.id} className="flex items-center gap-3 rounded-lg border border-ink/10 bg-white/60 p-3">
                      {scan.photoDataUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={scan.photoDataUrl} alt="" loading="lazy" className="h-14 w-14 rounded-md object-cover" />
                      ) : (
                        <div className="flex h-14 w-14 items-center justify-center rounded-md bg-ink/5 text-graphite">
                          <ScanLine size={18} aria-hidden="true" />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="font-mono text-sm text-ink">
                          {DATE_FORMAT.format(new Date(scan.capturedAt))} · {scan.heightCm} cm
                          {delta !== null && (
                            <span className={delta >= 0 ? "text-pine" : "text-berry"}>
                              {" "}
                              ({delta >= 0 ? "+" : ""}
                              {delta} cm)
                            </span>
                          )}
                        </p>
                        <p className="text-xs text-graphite">
                          Clothing {scan.size}
                          {scan.estimatedShoeSize ? ` · Shoe ${scan.estimatedShoeSize}` : ""}
                          {scan.source ? ` · via ${scan.source === "upload" ? "upload" : "camera"}` : ""}
                          {scan.notes ? ` · ${scan.notes}` : ""}
                        </p>
                      </div>
                      <button
                        onClick={() => removeScan(scan)}
                        aria-label={`Delete scan from ${DATE_FORMAT.format(new Date(scan.capturedAt))}`}
                        className="rounded p-1.5 text-graphite hover:bg-berry/10 hover:text-berry"
                      >
                        <Trash2 size={15} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}

      {childFormMode && (
        <ChildFormModal
          child={childFormMode === "edit" ? activeChild ?? undefined : undefined}
          onClose={() => setChildFormMode(null)}
          onSaved={handleChildSaved}
        />
      )}
    </div>
  );
}
