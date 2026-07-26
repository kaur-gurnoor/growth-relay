"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { loadScans, saveScan } from "@/lib/storage";
import { RawMeasurement } from "@/lib/snapmeasure";

type Step = "intro" | "front" | "side" | "analyzing" | "result" | "error";

export default function ScanPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("intro");
  const [errorMessage, setErrorMessage] = useState("");
  const [result, setResult] = useState<RawMeasurement | null>(null);
  const [capturedAt, setCapturedAt] = useState(() => new Date().toISOString().slice(0, 10));

  async function runAnalysis() {
    setStep("analyzing");
    try {
      const response = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          photos: { front: "captured-front", side: "captured-side" },
          history: loadScans(),
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMessage(data.message ?? "SnapMeasure could not read those photos.");
        setStep("error");
        return;
      }
      setResult(data as RawMeasurement);
      setStep("result");
    } catch {
      setErrorMessage("The connection to SnapMeasure dropped mid-scan. Check your connection and try again.");
      setStep("error");
    }
  }

  function handleSave() {
    if (!result) return;
    saveScan({
      id: crypto.randomUUID(),
      capturedAt: new Date(capturedAt).toISOString(),
      heightCm: result.heightCm,
      chestCm: result.chestCm,
      waistCm: result.waistCm,
      inseamCm: result.inseamCm,
      size: result.size,
    });
    router.push("/timeline");
  }

  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="font-display text-3xl font-semibold text-ink">Scan</h1>
      <p className="mt-2 text-graphite">
        Two photos, held steady, in even light. SnapMeasure does the rest.
      </p>

      {step === "intro" && (
        <div className="mt-8 rounded-lg border border-ink/15 bg-white/40 p-6">
          <p className="leading-relaxed text-ink">
            Stand your kid against a plain wall, phone at chest height, about six feet back.
            You will take one photo facing the camera and one from the side. No tape measure,
            no guessing at the tag.
          </p>
          <button
            onClick={() => setStep("front")}
            className="mt-6 rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
          >
            Begin
          </button>
        </div>
      )}

      {step === "front" && (
        <CaptureStep
          title="Facing the camera"
          instructions="Arms relaxed at the sides, feet together, looking straight ahead."
          onCaptured={() => setStep("side")}
        />
      )}

      {step === "side" && (
        <CaptureStep
          title="From the side"
          instructions="Turn 90 degrees, same spot, same distance from the wall."
          onCaptured={runAnalysis}
        />
      )}

      {step === "analyzing" && (
        <div className="mt-8 rounded-lg border border-ink/15 bg-white/40 p-6">
          <p className="font-mono text-sm text-graphite">Reading the photos against SnapMeasure&apos;s model…</p>
        </div>
      )}

      {step === "error" && (
        <div className="mt-8 rounded-lg border border-berry/30 bg-berry/5 p-6">
          <p className="leading-relaxed text-ink">{errorMessage}</p>
          <button
            onClick={() => setStep("front")}
            className="mt-6 rounded-md border border-ink/20 px-5 py-3 font-body text-sm font-semibold text-ink hover:bg-ink/5"
          >
            Retake photos
          </button>
        </div>
      )}

      {step === "result" && result && (
        <div className="mt-8 rounded-lg border border-pine/25 bg-pine/5 p-6">
          <p className="font-mono text-sm text-graphite">Measurements are in</p>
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
            Estimated size: <span className="font-mono font-semibold">{result.size}</span>
          </p>

          <label className="mt-6 block text-sm text-graphite" htmlFor="captured-at">
            Date this measurement is from
          </label>
          <input
            id="captured-at"
            type="date"
            value={capturedAt}
            onChange={(event) => setCapturedAt(event.target.value)}
            className="mt-1 rounded-md border border-ink/20 bg-white px-3 py-2 font-mono text-sm text-ink"
          />

          <div className="mt-6 flex gap-3">
            <button
              onClick={handleSave}
              className="rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
            >
              Save to the doorframe
            </button>
            <button
              onClick={() => setStep("front")}
              className="rounded-md border border-ink/20 px-5 py-3 font-body text-sm font-semibold text-ink hover:bg-ink/5"
            >
              Scan again
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CaptureStep({
  title,
  instructions,
  onCaptured,
}: {
  title: string;
  instructions: string;
  onCaptured: () => void;
}) {
  const [captured, setCaptured] = useState(false);

  return (
    <div className="mt-8 rounded-lg border border-ink/15 bg-white/40 p-6">
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      <p className="mt-2 text-graphite">{instructions}</p>
      <div className="mt-5 flex aspect-[3/4] w-full max-w-xs items-center justify-center rounded-lg border-2 border-dashed border-ink/25 bg-chalk">
        <span className="font-mono text-xs text-graphite">
          {captured ? "Photo captured" : "Viewfinder"}
        </span>
      </div>
      {!captured ? (
        <button
          onClick={() => setCaptured(true)}
          className="mt-5 rounded-md bg-ink px-5 py-3 font-body text-sm font-semibold text-chalk hover:brightness-110"
        >
          Capture
        </button>
      ) : (
        <button
          onClick={onCaptured}
          className="mt-5 rounded-md bg-marigold px-5 py-3 font-body text-sm font-semibold text-ink hover:brightness-95"
        >
          Use this photo
        </button>
      )}
    </div>
  );
}
